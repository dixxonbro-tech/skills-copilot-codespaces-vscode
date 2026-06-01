import { useState, useCallback, useRef } from 'react';

export interface ChatMessage {
  id: string;
  from: 'user' | 'zynn';
  text: string;
  streaming?: boolean;
}

const INITIAL_MESSAGE: ChatMessage = {
  id: 'init',
  from: 'zynn',
  text: "Hey! I'm Zynn 👋 I can help you draft contracts, analyze event financials, answer questions about your vendors or timeline, and automate communications. What do you need?",
};

export function useZynnChat(initialMessages?: ChatMessage[]) {
  const [messages, setMessages] = useState<ChatMessage[]>(
    initialMessages ?? [INITIAL_MESSAGE]
  );
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const send = useCallback(async (text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg || loading) return;

    // Abort any previous stream
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const userMsg: ChatMessage = { id: `u_${Date.now()}`, from: 'user', text: msg };
    const zynnId = `z_${Date.now()}`;
    const zynnMsg: ChatMessage = { id: zynnId, from: 'zynn', text: '', streaming: true };

    setMessages(prev => [...prev, userMsg, zynnMsg]);
    setInput('');
    setLoading(true);

    try {
      // Build history (exclude last streaming placeholder)
      const history = [...messages, userMsg].map(m => ({ from: m.from, text: m.text }));

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg, history }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) throw new Error('AI request failed');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const lines = decoder.decode(value, { stream: true }).split('\n');
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6);
          if (data === '[DONE]') break;
          try {
            const { text } = JSON.parse(data);
            accumulated += text;
            setMessages(prev =>
              prev.map(m => m.id === zynnId ? { ...m, text: accumulated } : m)
            );
          } catch {}
        }
      }

      // Mark streaming complete
      setMessages(prev =>
        prev.map(m => m.id === zynnId ? { ...m, streaming: false } : m)
      );
    } catch (err: any) {
      if (err.name === 'AbortError') return;
      setMessages(prev =>
        prev.map(m => m.id === zynnId
          ? { ...m, text: "Sorry, I couldn't reach the AI service right now. Please try again.", streaming: false }
          : m
        )
      );
    } finally {
      setLoading(false);
    }
  }, [input, loading, messages]);

  const clear = useCallback(() => {
    setMessages([INITIAL_MESSAGE]);
  }, []);

  return { messages, input, setInput, send, loading, clear };
}
