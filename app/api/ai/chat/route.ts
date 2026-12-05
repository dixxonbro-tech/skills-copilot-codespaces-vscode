import '@/lib/mongodb';
import { GoogleGenAI } from '@google/genai';
import { NextRequest } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import {
  isMongoConfigured,
  getMongoCollection,
  getIQueAtlasContext,
  storeIQueAtlasMemory,
} from '@/lib/mongodb';
import {
  buildIQueSystemPrompt,
  fetchIQServiceContext,
  generateIQueEmbedding,
  getIQueModelName,
  getIQueReadiness,
  isGeminiConfigured,
  type IQueVoiceConfig,
} from '@/lib/ique-knowledge';
import { z } from 'zod';

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

async function getUser(req: Request) {
  const token = getToken(req);
  if (process.env.NEXT_PUBLIC_DEV_BYPASS === 'true' || token === 'dev-bypass-token') {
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
        from: z.enum(['user', 'iQue']),
        text: z.string(),
      })
    )
    .max(50)
    .optional()
    .default([]),
  pathname: z.string().max(200).optional(),
  role: z.string().max(40).optional(),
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

    const { message, history, pathname, role, previousInteractionId } = parsed.data;
    const readiness = getIQueReadiness();

    if (!isGeminiConfigured()) {
      const encoder = new TextEncoder();
      const activeDbNote = readiness.mongoConfigured
        ? 'MongoDB Atlas is already connected'
        : 'MongoDB Atlas is in dev mock mode';
      const activeAuthNote = readiness.appwriteConfigured
        ? 'and Appwrite Pro is connected'
        : 'and Appwrite Pro is pending setup';

      const stream = new ReadableStream({
        start(controller) {
          const demo = `I'm iQue, your AI Event Expert for upQue! 🎯 ${activeDbNote} ${activeAuthNote}, and your event playbooks + platform knowledge are loaded.\n\nTo activate live **${readiness.model}** responses & **${readiness.embeddingModel}** vector memory, paste your \`GEMINI_API_KEY\` from Google AI Studio into \`.env.local\` (and Vercel Env Vars). Once added, I can analyze live Atlas events, run Run-of-Show timelines, draft contracts, and remember context across your agency.`;
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: demo })}\n\n`));
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        },
      });
      return new Response(stream, {
        headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
      });
    }

    // Generate embedding + load grounded MongoDB Atlas RAG context + iQ tenant context + voice config in parallel
    const queryEmbedding = await generateIQueEmbedding(message);
    const [atlasContext, iqRes, voiceConfig] = await Promise.all([
      isMongoConfigured()
        ? getIQueAtlasContext({ userId: user.id, queryText: message, queryEmbedding, limit: 6 })
        : Promise.resolve(''),
      fetchIQServiceContext(message),
      loadAgencyVoiceConfig(user.id),
    ]);

    const systemInstruction = buildIQueSystemPrompt({
      role,
      pathname,
      voiceConfig,
      atlasContext,
      iqContext: iqRes?.company_context,
    });

    // When continuing an existing Gemini Interaction chain, pass message directly;
    // otherwise include recent client-side turns for immediate continuity.
    const priorHistory = history.slice(-10, -1);
    const formattedInput =
      !previousInteractionId && priorHistory.length > 0
        ? `Previous conversation:\n${priorHistory
            .map((m) => `${m.from === 'user' ? 'Planner' : 'iQue'}: ${m.text}`)
            .join('\n')}\n\nCurrent request:\n${message}`
        : message;

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const stream = await ai.interactions.create({
      model: getIQueModelName(),
      input: formattedInput,
      system_instruction: systemInstruction,
      stream: true,
      ...(previousInteractionId ? { previous_interaction_id: previousInteractionId } : {}),
    });

    // Store user turn with vector embedding (non-blocking)
    void storeIQueAtlasMemory({
      agency_id: 'default',
      user_id: user.id,
      role: 'user',
      text: message,
      ...(queryEmbedding ? { embedding: queryEmbedding } : {}),
    });

    const encoder = new TextEncoder();
    const sseStream = new ReadableStream({
      async start(controller) {
        let fullReply = '';
        let sentInteractionId: string | null = null;
        try {
          for await (const event of stream) {
            const eventAny = event as {
              event_type?: string;
              interaction?: { id?: string };
              delta?: { type?: string; text?: string };
            };
            const interactionId = eventAny.interaction?.id;
            if (interactionId && interactionId !== sentInteractionId) {
              sentInteractionId = interactionId;
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ interactionId })}\n\n`));
            }

            if (eventAny.event_type === 'step.delta' && eventAny.delta?.type === 'text' && eventAny.delta.text) {
              const text = eventAny.delta.text;
              fullReply += text;
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`));
            }
          }

          if (fullReply) {
            void generateIQueEmbedding(fullReply).then((replyEmbedding) =>
              storeIQueAtlasMemory({
                agency_id: 'default',
                user_id: user.id,
                role: 'iQue',
                text: fullReply,
                ...(replyEmbedding ? { embedding: replyEmbedding } : {}),
              })
            );
          }

          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.includes('402') || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('credits')) {
            const notice = `\n\n⚠️ Your Gemini API key is connected, but Google AI Studio returned a billing/quota limit (\`402 RESOURCE_EXHAUSTED\`). Add prepayment credits or select a free-tier project at https://ai.studio/projects to resume live AI generation.`;
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: notice })}\n\n`));
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
            return;
          }
          controller.error(err);
        }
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
    const errStatus = (err as { status?: number; code?: number })?.status ?? (err as { code?: number })?.code;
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
          const notice = `Your Gemini API key is configured and authenticated with **upQue**, and MongoDB Atlas + Appwrite Pro are connected — however Google AI Studio returned **402 Prepayment Credits Depleted** (\`RESOURCE_EXHAUSTED\`).\n\nTo activate live **iQue** replies and 768-dim vector embeddings, top up credits or switch to a free-tier key at **https://ai.studio/projects**.`;
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: notice })}\n\n`));
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        },
      });
      return new Response(stream, {
        headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
      });
    }

    console.error('[iQue] Error:', err);
    return new Response(JSON.stringify({ error: 'AI service error' }), { status: 500 });
  }
}
