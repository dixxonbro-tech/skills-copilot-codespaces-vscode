import '@/lib/mongodb';
import { NextRequest } from 'next/server';
import { ApiError } from '@google/genai';
import { z } from 'zod';
import { resolveTenantContext } from '@/lib/tenant';
import {
  getIQueAtlasContext,
  isMongoConfigured,
  storeIQueAtlasMemory,
} from '@/lib/mongodb';
import {
  buildIQueSystemPrompt,
  fetchIQServiceContext,
  generateIQueEmbedding,
  getIQueReadiness,
  isGeminiConfigured,
  type IQueVoiceConfig,
} from '@/lib/ique-knowledge';
import {
  inferLifecyclePhase,
  isCommandCenterContext,
  roleVisibilityArrayForMode,
  visibilityRoleForCaller,
} from '@/lib/ique-orchestration';
import {
  ANTIGRAVITY_MANAGED_AGENT,
  createManagedAgentSSEStream,
  ensureAgencyManagedAgent,
  verifyTenantEnvironmentOwnership,
} from '@/lib/ique-managed-agent';

const managedAgentRequestSchema = z.object({
  message: z.string().min(1, 'Prompt message is required').max(4000),
  pathname: z.string().max(200).optional(),
  eventId: z.string().max(120).optional().nullable(),
  previousInteractionId: z.string().max(200).optional().nullable(),
  environmentId: z.string().max(200).optional().nullable(),
  useSavedAgent: z.boolean().optional().default(true),
  syncAgent: z.boolean().optional().default(false),
});

function canUseManagedWorkspace(role: string, isOwner: boolean, staffPermission: string): boolean {
  if (isOwner || role === 'Mastermind') return true;
  return role === 'Coordinator' && staffPermission === 'event_editor';
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = managedAgentRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: 'Validation failed', details: parsed.error.format() },
      { status: 400 }
    );
  }

  const {
    message,
    pathname,
    eventId,
    previousInteractionId,
    environmentId,
    useSavedAgent,
    syncAgent,
  } = parsed.data;

  const tenantCtx = await resolveTenantContext(req, eventId);
  if (!tenantCtx) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!canUseManagedWorkspace(tenantCtx.role, tenantCtx.isOwner, tenantCtx.staffPermission)) {
    return Response.json(
      { error: 'Forbidden: Managed workspace mode requires Mastermind or Coordinator access' },
      { status: 403 }
    );
  }

  if (environmentId && environmentId !== 'remote') {
    const ownsEnv = await verifyTenantEnvironmentOwnership(environmentId, tenantCtx.agencyId);
    if (!ownsEnv) {
      return Response.json(
        { error: 'Forbidden: Environment does not belong to this agency' },
        { status: 403 }
      );
    }
  }

  if (!isGeminiConfigured()) {
    const encoder = new TextEncoder();
    const readiness = getIQueReadiness();
    const stream = new ReadableStream({
      start(controller) {
        const notice = `Workspace Mode uses **${ANTIGRAVITY_MANAGED_AGENT}** with a remote Linux sandbox (${
          readiness.mongoConfigured ? 'Atlas connected' : 'dev mode'
        }). Configure \`GEMINI_API_KEY\` to run live managed agent tasks and export PDFs/CSVs.`;
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: notice })}\n\n`));
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      },
    });
    return new Response(stream, {
      headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
    });
  }

  try {
    const queryEmbedding = await generateIQueEmbedding(message);
    const callerRole = visibilityRoleForCaller('planner', tenantCtx.role);

    const [atlasRes, iqRes] = await Promise.all([
      isMongoConfigured()
        ? getIQueAtlasContext({
            userId: tenantCtx.userId,
            userEmail: tenantCtx.userEmail,
            agencyId: tenantCtx.agencyId,
            ownerId: tenantCtx.ownerId,
            mode: 'planner',
            callerRole,
            staffPermission: tenantCtx.staffPermission,
            eventId,
            queryText: message,
            queryEmbedding,
            limit: 8,
          })
        : Promise.resolve({ context: '', activeStages: [] }),
      fetchIQServiceContext(message, {
        iqCompanyId: tenantCtx.tenant.iqCompanyId,
        iqApiKeyRef: tenantCtx.tenant.iqApiKeyRef,
      }),
    ]);

    const voiceConfig = (tenantCtx.tenant.voiceConfig as IQueVoiceConfig | null) ?? null;
    const phase = inferLifecyclePhase(pathname, message, atlasRes.activeStages);
    const commandCenter = isCommandCenterContext(pathname, atlasRes.activeStages);

    const baseSystemInstruction = buildIQueSystemPrompt({
      agencyId: tenantCtx.agencyId,
      userRole: tenantCtx.role,
      staffPermission: tenantCtx.staffPermission,
      pathname,
      voiceConfig,
      atlasContext: atlasRes.context,
      iqContext: iqRes?.company_context,
      mode: 'planner',
      phase,
      activeStages: atlasRes.activeStages,
      commandCenter,
      knowledgePack: tenantCtx.tenant.knowledgePack,
      allowedToolNames: [],
    });

    const systemInstruction = `${baseSystemInstruction}

--- SANDBOX WORKSPACE MODE (${ANTIGRAVITY_MANAGED_AGENT}) ---
- You are running in a remote Linux sandbox to produce real deliverables (PDF Run of Show sheets, CSV budget/fee matrices, PNG charts, or formatted briefs).
- Save all generated artifacts inside \`workspace/\` with clear filenames and list exact saved filenames in your summary.`;

    const agencyName = voiceConfig?.agencyName?.trim() || 'upQue Productions';
    const agentSelection = useSavedAgent
      ? await ensureAgencyManagedAgent({
          agencyId: tenantCtx.agencyId,
          ownerId: tenantCtx.ownerId,
          agencyName,
          knowledgePack: tenantCtx.tenant.knowledgePack,
          role: tenantCtx.role,
          systemInstruction,
          forceSync: syncAgent,
        })
      : { agentId: ANTIGRAVITY_MANAGED_AGENT, isCustomSaved: false };

    const visibility = roleVisibilityArrayForMode('planner');
    void storeIQueAtlasMemory({
      agency_id: tenantCtx.agencyId,
      user_id: tenantCtx.userId,
      event_id: eventId ?? null,
      role: 'user',
      role_visibility: visibility,
      topic: 'managed_workspace',
      text: message,
      ...(queryEmbedding ? { embedding: queryEmbedding } : {}),
    });

    const sseStream = createManagedAgentSSEStream({
      agentId: agentSelection.agentId,
      isCustomSavedAgent: agentSelection.isCustomSaved,
      input: message,
      systemInstruction,
      previousInteractionId,
      environmentId,
      agencyId: tenantCtx.agencyId,
      ownerId: tenantCtx.ownerId,
      userId: tenantCtx.userId,
      eventId,
      meta: {
        mode: 'planner',
        verifiedRole: tenantCtx.role,
        phase,
        commandCenter,
        savedAgent: agentSelection.isCustomSaved,
      },
      onComplete: ({ fullReply }) => {
        if (!fullReply) return;
        void generateIQueEmbedding(fullReply).then((replyEmbedding) =>
          storeIQueAtlasMemory({
            agency_id: tenantCtx.agencyId,
            user_id: tenantCtx.userId,
            event_id: eventId ?? null,
            role: 'iQue',
            role_visibility: visibility,
            topic: 'managed_workspace',
            text: fullReply,
            ...(replyEmbedding ? { embedding: replyEmbedding } : {}),
          })
        );
      },
    });

    return new Response(sseStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  } catch (err) {
    const errStatus =
      err instanceof ApiError
        ? err.status
        : ((err as { status?: number; code?: number })?.status ?? (err as { code?: number })?.code);
    if (errStatus === 402 || errStatus === 429) {
      return Response.json(
        { error: 'Gemini API quota or credit limit reached (402/429).' },
        { status: errStatus }
      );
    }
    console.error('[iQ Managed Agent] Error:', err);
    return Response.json({ error: 'Managed agent service error' }, { status: 500 });
  }
}
