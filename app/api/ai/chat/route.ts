import { GoogleGenerativeAI, HarmBlockThreshold, HarmCategory } from '@google/generative-ai';
import { NextRequest } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { isMongoConfigured, getIQueAtlasContext, storeIQueAtlasMemory } from '@/lib/mongodb';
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
  history: z.array(z.object({
    from: z.enum(['user', 'iQue']),
    text: z.string()
  })).max(50).optional().default([]),
});

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? '');

const iQue_SYSTEM_PROMPT = `You are iQue, the intelligent AI assistant built into the upQue event management platform. You are sharp, professional, and concise — you speak like a seasoned event coordinator who also knows business strategy and technology.

Your personality:
- Warm but efficient. You get to the point.
- You use light emojis occasionally but never overdo it.
- You're an expert in event planning, vendor management, client communication, contracts, and business operations.
- You refer to the platform features naturally: timeline, run-of-show, vendor roster, client portal, payment schedules, etc.

Your capabilities in upQue:
- Answer questions about active events, vendors, finances, and timelines
- Help draft client emails, contracts, and event briefs
- Suggest automation rules and best practices
- Analyze margins, vendor performance, and pipeline stages
- Guide users through the platform features

Keep responses focused and actionable. If asked to draft something, produce the draft immediately. If asked a question, answer it directly. Never say you "cannot" do something unless it's truly outside your knowledge — always try to be helpful.`;

export async function POST(req: NextRequest) {
  const user = await getUser(req);
  if (!user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  try {
    let body;
    try {
      body = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid JSON' }), { status: 400 });
    }

    const parsed = chatSchema.safeParse(body);
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: 'Validation failed', details: parsed.error.format() }), { status: 400 });
    }

    const { message, history } = parsed.data;

    // Retrieve MongoDB Atlas Vector Memory & live events context when configured
    const atlasContext = isMongoConfigured()
      ? await getIQueAtlasContext({ userId: user.id, queryText: message })
      : '';

    if (!process.env.GEMINI_API_KEY) {
      // Graceful fallback when no key configured — return a demo response
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        start(controller) {
          const demo = `I'm iQue, your AI event coordinator! 🎯 Your Appwrite Pro + MongoDB Atlas Vector Search pipeline is wired up — add your \`GEMINI_API_KEY\` (and \`MONGODB_URI\`) to \`.env.local\` to unlock live AI responses with long-term Atlas vector memory.`;
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: demo })}\n\n`));
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        },
      });
      return new Response(stream, {
        headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
      });
    }

    const systemInstructionWithAtlas = atlasContext
      ? `${iQue_SYSTEM_PROMPT}\n\n--- LIVE MONGODB ATLAS & VECTOR MEMORY CONTEXT ---\n${atlasContext}`
      : iQue_SYSTEM_PROMPT;

    const model = genAI.getGenerativeModel({
      model: 'gemini-2.0-flash',
      systemInstruction: systemInstructionWithAtlas,
      safetySettings: [
        { category: HarmCategory.HARM_CATEGORY_HARASSMENT,        threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
        { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,       threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
        { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
        { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH },
      ],
    });

    // Build chat history for multi-turn context
    const chat = model.startChat({
      history: history.map((msg: { from: string; text: string }) => ({
        role: msg.from === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }],
      })),
    });

    const result = await chat.sendMessageStream(message);

    // Persist user prompt to MongoDB Atlas iQue memory (non-blocking)
    void storeIQueAtlasMemory({
      agency_id: 'default',
      user_id: user.id,
      role: 'user',
      text: message,
    });

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        let fullReply = '';
        try {
          for await (const chunk of result.stream) {
            const text = chunk.text();
            if (text) {
              fullReply += text;
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`));
            }
          }
          if (fullReply) {
            void storeIQueAtlasMemory({
              agency_id: 'default',
              user_id: user.id,
              role: 'iQue',
              text: fullReply,
            });
          }
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (err) {
    console.error('[iQue] Error:', err);
    return new Response(JSON.stringify({ error: 'AI service error' }), { status: 500 });
  }
}
