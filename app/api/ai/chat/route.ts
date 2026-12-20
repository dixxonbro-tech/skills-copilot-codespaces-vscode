import '@/lib/mongodb';
import { NextRequest } from 'next/server';
import { ApiError } from '@google/genai';
import { getSupabaseAdmin } from '@/lib/supabase';
import {
  isMongoConfigured,
  getMongoCollection,
  getIQueAtlasContext,
  resolveIQueTenant,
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
  IQUE_CHAT_MODES,
  detectEscalations,
  inferLifecyclePhase,
  isCommandCenterContext,
  resolveChatMode,
  roleVisibilityArrayForMode,
  visibilityRoleForCaller,
} from '@/lib/ique-orchestration';
import { getToolDeclarationsForRole } from '@/lib/ique-tools';
import { createIQueSSEStream } from '@/lib/ique-stream';
import { isDemoHost } from '@/lib/demo-data';
import { generateIQueDemoResponse } from '@/lib/ique-demo';
import { z } from 'zod';

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

async function getUser(req: Request) {
  const token = getToken(req);
  // Dev bypass strictly gated on non-production + env flag; bare dev token never works in production.
  if (
    process.env.NODE_ENV !== 'production' &&
    process.env.NEXT_PUBLIC_DEV_BYPASS === 'true' &&
    (!token || token === 'dev-bypass-token')
  ) {
    return {
      id: 'dev-user-00000000-0000-0000-0000-000000000000',
      email: 'planner-dev@upque.app',
    };
  }
  const admin = getSupabaseAdmin();
  const { data: { user }, error } = await admin.auth.getUser(token);
  if (error || !user) return null;
  return user;
}

const chatSchema = z.object({
  message: z.string().min(1, 'Message required').max(2000),
  history: z
    .array(
      z.object({
        from: z.enum(['user', 'iQue', 'iQ']),
        text: z.string(),
      })
    )
    .max(50)
    .optional()
    .default([]),
  pathname: z.string().max(200).optional(),
  eventId: z.string().max(120).optional().nullable(),
  // `role` from POST body is ignored for permissions; verified server-side only.
  role: z.string().max(40).optional(),
  mode: z.enum(['prospect', 'lead', 'client', 'vendor', 'staff', 'planner', 'demo']).optional(),
  plannerApproved: z.boolean().optional(),
  previousInteractionId: z.string().max(200).optional().nullable(),
});

async function loadAgencyVoiceConfig(userId: string): Promise<IQueVoiceConfig | null> {
  if (!isMongoConfigured()) return null;
  try {
    const col = await getMongoCollection('agency_settings');
    const doc = await col.findOne({ owner_id: userId });
    if (doc && typeof doc.voice_config === 'object' && doc.voice_config !== null) {
      return doc.voice_config as IQueVoiceConfig;
    }
  } catch {
    // non-blocking
  }
  return null;
}

export async function POST(req: NextRequest) {
  const user = await getUser(req);
  if (!user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid JSON' }), { status: 400 });
    }

    const parsed = chatSchema.safeParse(body);
    if (!parsed.success) {
      return new Response(
        JSON.stringify({ error: 'Validation failed', details: parsed.error.format() }),
        { status: 400 }
      );
    }

    const { message, history, pathname, eventId, previousInteractionId, mode: requestedMode, plannerApproved } =
      parsed.data;

    const fwdHost = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
    const requestHost = fwdHost || req.headers.get('host') || '';
    const forceDemoMode = requestedMode === 'demo' || isDemoHost(requestHost);

    // Resolve tenant, verified UserRole, and StaffPermission strictly server-side
    const tenant = await resolveIQueTenant({ id: user.id, email: user.email }, eventId);
    const mode = resolveChatMode({
      userRole: tenant.userRole,
      profileRole: tenant.profileRole,
      isTenantOwner: tenant.isOwner,
      requestedMode,
      forceDemoMode,
    });

    // When running in Demo Mode, keep iQ strictly limited to explaining paid capabilities
    // with zero live tool execution and zero tenant Atlas retrieval.
    if (mode === 'demo') {
      const encoder = new TextEncoder();
      const demoText = generateIQueDemoResponse({
        message,
        role: tenant.userRole,
        engineMode: 'chat',
        pathname,
      });
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ meta: { mode: 'demo', verifiedRole: tenant.userRole } })}\n\n`
            )
          );
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: demoText })}\n\n`));
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        },
      });
      return new Response(stream, {
        headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
      });
    }

    const readiness = getIQueReadiness();

    if (!isGeminiConfigured()) {
      const encoder = new TextEncoder();
      const activeDbNote = readiness.mongoConfigured
        ? 'MongoDB Atlas is connected'
        : 'MongoDB Atlas is in dev mock mode';
      const activeAuthNote = readiness.appwriteConfigured
        ? 'and Appwrite Pro is connected'
        : 'and Appwrite Pro is pending setup';

      const stream = new ReadableStream({
        start(controller) {
          const demo = `I'm iQ, your AI Event Expert for upQue! ${activeDbNote} ${activeAuthNote}, and your event playbooks are loaded.\n\nTo activate live **${readiness.model}** responses & **${readiness.embeddingModel}** vector memory, configure \`GEMINI_API_KEY\` in \`.env.local\` (and Vercel Env Vars).`;
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: demo })}\n\n`));
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        },
      });
      return new Response(stream, {
        headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
      });
    }

    const queryEmbedding = await generateIQueEmbedding(message);

    const callerRole = visibilityRoleForCaller(mode, tenant.userRole);
    const [atlasRes, iqRes, fallbackVoice] = await Promise.all([
      isMongoConfigured()
        ? getIQueAtlasContext({
            userId: user.id,
            userEmail: user.email,
            agencyId: tenant.agencyId,
            ownerId: tenant.ownerId,
            mode,
            callerRole,
            staffPermission: tenant.staffPermission,
            eventId,
            queryText: message,
            queryEmbedding,
            limit: 6,
          })
        : Promise.resolve({ context: '', activeStages: [] }),
      mode === 'planner'
        ? fetchIQServiceContext(message, {
            iqCompanyId: tenant.iqCompanyId,
            iqApiKeyRef: tenant.iqApiKeyRef,
          })
        : Promise.resolve(null),
      tenant.voiceConfig ? Promise.resolve(null) : loadAgencyVoiceConfig(tenant.ownerId),
    ]);

    const voiceConfig = (tenant.voiceConfig as IQueVoiceConfig | null) ?? fallbackVoice;
    const phase = inferLifecyclePhase(pathname, message, atlasRes.activeStages);
    const commandCenter = isCommandCenterContext(pathname, atlasRes.activeStages);
    const escalations = detectEscalations(message);
    const tools = getToolDeclarationsForRole(mode, tenant.staffPermission);

    if (escalations.length > 0 && isMongoConfigured()) {
      void Promise.all([
        getMongoCollection('activity_log').then((col) =>
          col.insertOne({
            id: crypto.randomUUID(),
            agency_id: tenant.agencyId,
            user_id: user.id,
            type: 'ique_escalation',
            categories: escalations,
            mode,
            phase,
            excerpt: message.slice(0, 500),
            status: 'open',
            created_at: new Date().toISOString(),
          })
        ),
        getMongoCollection('support_tickets').then((col) =>
          col.insertOne({
            id: crypto.randomUUID(),
            agency_id: tenant.agencyId,
            owner_id: tenant.ownerId,
            user_id: user.id,
            subject: `iQ Auto-Escalation: ${escalations.join(', ')}`,
            category: escalations.includes('billing_dispute') ? 'billing' : 'general',
            priority: escalations.includes('safety_emergency') ? 'urgent' : 'high',
            status: 'open',
            description: message.slice(0, 1000),
            created_at: new Date().toISOString(),
          })
        ),
      ]).catch(() => {});
    }

    const systemInstruction = buildIQueSystemPrompt({
      agencyId: tenant.agencyId,
      userRole: tenant.userRole,
      staffPermission: tenant.staffPermission,
      pathname,
      voiceConfig,
      atlasContext: atlasRes.context,
      iqContext: iqRes?.company_context,
      mode,
      phase,
      activeStages: atlasRes.activeStages,
      commandCenter,
      escalations,
      knowledgePack: tenant.knowledgePack,
      allowedToolNames: tools.map((t) => t.name),
    });

    const priorHistory = history.slice(-10, -1);
    const formattedInput =
      !previousInteractionId && priorHistory.length > 0
        ? `Previous conversation:\n${priorHistory
            .map((m) => `${m.from === 'user' ? IQUE_CHAT_MODES[mode].label : 'iQ'}: ${m.text}`)
            .join('\n')}\n\nCurrent request:\n${message}`
        : message;

    const visibility = roleVisibilityArrayForMode(mode);

    void storeIQueAtlasMemory({
      agency_id: tenant.agencyId,
      user_id: user.id,
      event_id: eventId ?? null,
      role: 'user',
      role_visibility: visibility,
      ...(phase ? { topic: `phase_${phase}` } : {}),
      text: message,
      ...(queryEmbedding ? { embedding: queryEmbedding } : {}),
    });

    const chatEnvId = `env_iq_${tenant.agencyId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'ws'}_${Date.now().toString(36)}`;
    const sseStream = createIQueSSEStream({
      initialInput: formattedInput,
      systemInstruction,
      previousInteractionId,
      tools,
      toolCtx: {
        agencyId: tenant.agencyId,
        ownerId: tenant.ownerId,
        userId: user.id,
        userEmail: user.email,
        userRole: tenant.userRole,
        staffPermission: tenant.staffPermission,
        mode,
        knowledgePack: tenant.knowledgePack,
        plannerApproved: mode === 'planner' && Boolean(plannerApproved),
        environmentId: chatEnvId,
        agencyName: voiceConfig?.agencyName || 'upQue Agency',
      },
      meta: {
        mode,
        verifiedRole: tenant.userRole,
        staffPermission: tenant.staffPermission,
        phase,
        commandCenter,
      },
      escalations,
      onComplete: (fullReply) => {
        if (!fullReply) return;
        void generateIQueEmbedding(fullReply).then((replyEmbedding) =>
          storeIQueAtlasMemory({
            agency_id: tenant.agencyId,
            user_id: user.id,
            event_id: eventId ?? null,
            role: 'iQue',
            role_visibility: visibility,
            ...(phase ? { topic: `phase_${phase}` } : {}),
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
    const errMsg = err instanceof Error ? err.message : String(err);
    const errStatus =
      err instanceof ApiError
        ? err.status
        : ((err as { status?: number; code?: number })?.status ?? (err as { code?: number })?.code);
    if (
      errStatus === 402 ||
      errStatus === 429 ||
      errMsg.includes('402') ||
      errMsg.includes('429') ||
      errMsg.includes('RESOURCE_EXHAUSTED') ||
      errMsg.includes('credits')
    ) {
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        start(controller) {
          const notice =
            'Your Gemini API key is authenticated with **upQue**, however Google AI Studio returned **402 Prepayment Credits Depleted** (`RESOURCE_EXHAUSTED`). Top up or switch keys at **https://ai.studio/projects**.';
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: notice })}\n\n`));
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        },
      });
      return new Response(stream, {
        headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
      });
    }

    console.error('[iQ] Error:', err);
    return new Response(JSON.stringify({ error: 'AI service error' }), { status: 500 });
  }
}
