import '@/lib/mongodb';
import { NextResponse } from 'next/server';
import { getMongoDb, isMongoConfigured, getIQueAtlasContext } from '@/lib/mongodb';
import {
  buildIQueSystemPrompt,
  getIQueModelName,
  isGeminiConfigured,
  type IQueVoiceConfig,
} from '@/lib/ique-knowledge';
import {
  detectEscalations,
  type TenantKnowledgePack,
} from '@/lib/ique-orchestration';
import { getToolDeclarationsForRole } from '@/lib/ique-tools';
import { createIQueSSEStream } from '@/lib/ique-stream';
import { z } from 'zod';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const widgetChatSchema = z.object({
  agency_id: z.string().min(1).max(120),
  message: z.string().min(1).max(1500),
  history: z
    .array(z.object({ from: z.enum(['user', 'iQ', 'iQue']), text: z.string() }))
    .max(30)
    .optional()
    .default([]),
  previousInteractionId: z.string().max(200).optional().nullable(),
});

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

/**
 * POST /api/widget/chat
 *
 * Public / unauthenticated 24/7 Prospect intake chat for embedded agency booking widgets.
 * Locked strictly to `prospect` mode (`min_budget`, `service_regions`, availability checks,
 * and `upsert_booking_lead` tool hook into `booking_leads` + `events`).
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400, headers: CORS });
  }

  const parsed = widgetChatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.format() },
      { status: 400, headers: CORS }
    );
  }

  const { agency_id, message, history, previousInteractionId } = parsed.data;

  let ownerId = agency_id;
  let voiceConfig: IQueVoiceConfig | null = null;
  let knowledgePack: TenantKnowledgePack | null = null;

  if (isMongoConfigured()) {
    try {
      const db = await getMongoDb();
      const agency = await db.collection('agencies').findOne({ id: agency_id });
      if (!agency) {
        return NextResponse.json({ error: 'Agency not found' }, { status: 404, headers: CORS });
      }
      ownerId = String(agency.owner_id ?? agency_id);
      const settings = await db.collection('agency_settings').findOne({
        $or: [{ owner_id: ownerId }, { agency_id }],
      });
      if (settings?.voice_config && typeof settings.voice_config === 'object') {
        voiceConfig = settings.voice_config as IQueVoiceConfig;
      }
      const basePack: TenantKnowledgePack =
        settings?.knowledge_pack && typeof settings.knowledge_pack === 'object'
          ? { ...(settings.knowledge_pack as TenantKnowledgePack) }
          : {};
      if (typeof settings?.min_budget === 'number') basePack.min_budget = settings.min_budget;
      if (Array.isArray(settings?.service_regions)) basePack.service_regions = settings.service_regions as string[];
      if (typeof settings?.reply_sla === 'string') basePack.reply_sla = settings.reply_sla;
      knowledgePack = basePack;
    } catch {
      return NextResponse.json({ error: 'Failed to load agency profile' }, { status: 500, headers: CORS });
    }
  }

  if (!isGeminiConfigured()) {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        const text = `Hi! I'm iQ for ${voiceConfig?.agencyName || 'this planning studio'}. Tell me your event type, preferred date, and estimated guest count and I'll check availability right away (Model: ${getIQueModelName()}).`;
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`));
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      },
    });
    return new Response(stream, {
      headers: { ...CORS, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
    });
  }

  const atlasRes = isMongoConfigured()
    ? await getIQueAtlasContext({
        userId: 'widget-prospect',
        agencyId: agency_id,
        ownerId,
        mode: 'prospect',
        callerRole: 'Prospect',
        staffPermission: 'view_only',
        queryText: message,
        limit: 4,
      })
    : { context: '', activeStages: [] };

  const tools = getToolDeclarationsForRole('prospect', 'view_only');
  const escalations = detectEscalations(message);
  const systemInstruction = buildIQueSystemPrompt({
    agencyId: agency_id,
    userRole: 'Prospect',
    staffPermission: 'view_only',
    pathname: '/widget',
    voiceConfig,
    atlasContext: atlasRes.context,
    mode: 'prospect',
    phase: 1,
    commandCenter: false,
    escalations,
    knowledgePack,
    allowedToolNames: tools.map((t) => t.name),
  });

  const priorHistory = history.slice(-10, -1);
  const formattedInput =
    !previousInteractionId && priorHistory.length > 0
      ? `Previous conversation:\n${priorHistory
          .map((m) => `${m.from === 'user' ? 'Prospect' : 'iQ'}: ${m.text}`)
          .join('\n')}\n\nCurrent inquiry:\n${message}`
      : message;

  const sseStream = createIQueSSEStream({
    initialInput: formattedInput,
    systemInstruction,
    previousInteractionId,
    tools,
    toolCtx: {
      agencyId: agency_id,
      ownerId,
      userId: 'widget-prospect',
      userRole: 'Prospect',
      staffPermission: 'view_only',
      mode: 'prospect',
      knowledgePack,
      plannerApproved: false,
    },
    meta: { mode: 'prospect', phase: 1 },
    escalations,
  });

  return new Response(sseStream, {
    headers: {
      ...CORS,
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
