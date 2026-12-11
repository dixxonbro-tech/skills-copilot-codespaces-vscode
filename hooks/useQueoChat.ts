import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';

export interface ChatMessage {
  id: string;
  from: 'user' | 'iQue';
  text: string;
  streaming?: boolean;
}

const INITIAL_MESSAGE: ChatMessage = {
  id: 'init',
  from: 'iQue',
  text: "Hey! I'm iQue 👋 I can help you draft contracts, analyze event financials, answer questions about your vendors or timeline, and automate communications. What do you need?",
};

export function useIQueChat(initialMessages?: ChatMessage[]) {
  const [messages, setMessages] = useState<ChatMessage[]>(
    initialMessages ?? [INITIAL_MESSAGE]
  );
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const interactionIdRef = useRef<string | null>(null);

  const send = useCallback(async (text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg || loading) return;

    // Abort any previous stream
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const userMsg: ChatMessage = { id: `u_${Date.now()}`, from: 'user', text: msg };
    const iQueId = `z_${Date.now()}`;
    const iQueMsg: ChatMessage = { id: iQueId, from: 'iQue', text: '', streaming: true };

    setMessages(prev => [...prev, userMsg, iQueMsg]);
    setInput('');
    setLoading(true);

    try {
      const history = [...messages, userMsg].map(m => ({ from: m.from, text: m.text }));
      const { data: { session } } = await supabase.auth.getSession();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      }

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: msg,
          history,
          pathname: typeof window !== 'undefined' ? window.location.pathname : undefined,
          previousInteractionId: interactionIdRef.current,
        }),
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
            const parsedChunk = JSON.parse(data) as { text?: string; interactionId?: string };
            if (parsedChunk.interactionId) {
              interactionIdRef.current = parsedChunk.interactionId;
            }
            if (parsedChunk.text) {
              accumulated += parsedChunk.text;
              setMessages(prev =>
                prev.map(m => m.id === iQueId ? { ...m, text: accumulated } : m)
              );
            }
          } catch {}
        }
      }

      // Mark streaming complete
      setMessages(prev =>
        prev.map(m => m.id === iQueId ? { ...m, streaming: false } : m)
      );
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setMessages(prev =>
        prev.map(m => m.id === iQueId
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
