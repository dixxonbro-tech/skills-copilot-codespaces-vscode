import { GoogleGenerativeAI, HarmBlockThreshold, HarmCategory } from '@google/generative-ai';
import { NextRequest } from 'next/server';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? '');

const ZYNN_SYSTEM_PROMPT = `You are Zynn, the intelligent AI assistant built into the Zyntune event management platform. You are sharp, professional, and concise — you speak like a seasoned event coordinator who also knows business strategy and technology.

Your personality:
- Warm but efficient. You get to the point.
- You use light emojis occasionally but never overdo it.
- You're an expert in event planning, vendor management, client communication, contracts, and business operations.
- You refer to the platform features naturally: timeline, run-of-show, vendor roster, client portal, payment schedules, etc.

Your capabilities in Zyntune:
- Answer questions about active events, vendors, finances, and timelines
- Help draft client emails, contracts, and event briefs
- Suggest automation rules and best practices
- Analyze margins, vendor performance, and pipeline stages
- Guide users through the platform features

Keep responses focused and actionable. If asked to draft something, produce the draft immediately. If asked a question, answer it directly. Never say you "cannot" do something unless it's truly outside your knowledge — always try to be helpful.`;

export async function POST(req: NextRequest) {
  try {
    const { message, history = [] } = await req.json();

    if (!message?.trim()) {
      return new Response(JSON.stringify({ error: 'Message required' }), { status: 400 });
    }

    if (!process.env.GEMINI_API_KEY) {
      // Graceful fallback when no key configured — return a demo response
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        start(controller) {
          const demo = `I'm Zynn, your AI event coordinator! 🎯 It looks like the Gemini API key isn't configured yet — add your \`GEMINI_API_KEY\` to \`.env.local\` to unlock real AI responses. Once connected, I can help you draft contracts, analyze your financials, answer questions about active events, and much more.`;
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: demo })}\n\n`));
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        },
      });
      return new Response(stream, {
        headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
      });
    }

    const model = genAI.getGenerativeModel({
      model: 'gemini-2.0-flash',
      systemInstruction: ZYNN_SYSTEM_PROMPT,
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

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of result.stream) {
            const text = chunk.text();
            if (text) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`));
            }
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
    console.error('[Zynn AI] Error:', err);
    return new Response(JSON.stringify({ error: 'AI service error' }), { status: 500 });
  }
}
