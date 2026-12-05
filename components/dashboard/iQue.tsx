'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Sparkles, Plus, FileText, Loader2 } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { LogoIcon } from '@/components/ui/LogoIcon';
import { useAppStore } from '@/lib/store';
import { useViewportMode } from '@/components/layout/ViewportModeProvider';
import { supabase } from '@/lib/supabase';

interface ChatMessage {
  id: string;
  from: 'user' | 'iQue';
  text: string;
  streaming?: boolean;
}

export default function IQue() {
  const { openTaskModal, role } = useAppStore();
  const pathname = usePathname();
  const { taskbarHidden } = useViewportMode();
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const interactionIdRef = useRef<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  const sendMessage = useCallback(async () => {
    const text = message.trim();
    if (!text || loading) return;

    setMessage('');
    setError(null);

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, from: 'user', text };
    const iQueId = `z-${Date.now()}`;
    const iQueMsg: ChatMessage = { id: iQueId, from: 'iQue', text: '', streaming: true };

    setMessages(prev => [...prev, userMsg, iQueMsg]);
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
          message: text,
          history,
          pathname,
          role,
          previousInteractionId: interactionIdRef.current,
        }),
      });

      if (!res.ok || !res.body) {
        throw new Error(`Server error ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const payload = line.slice(6).trim();
          if (payload === '[DONE]') break;

          try {
            const parsedChunk = JSON.parse(payload) as { text?: string; interactionId?: string };
            if (parsedChunk.interactionId) {
              interactionIdRef.current = parsedChunk.interactionId;
            }
            if (parsedChunk.text) {
              accumulated += parsedChunk.text;
              setMessages(prev =>
                prev.map(m => m.id === iQueId ? { ...m, text: accumulated, streaming: true } : m)
              );
            }
          } catch {
            // ignore parse errors on partial chunks
          }
        }
      }

      setMessages(prev =>
        prev.map(m => m.id === iQueId ? { ...m, streaming: false } : m)
      );
    } catch {
      setError('iQue is unavailable right now. Please try again.');
      setMessages(prev => prev.filter(m => m.id !== iQueId));
    } finally {
      setLoading(false);
    }
  }, [message, messages, loading, pathname, role]);

  const hasMessages = messages.length > 0;

  return (
    <>
      {/* Floating iQue Launcher */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed ${taskbarHidden ? 'bottom-4' : 'bottom-14 lg:bottom-5'} right-4 lg:right-5 w-11 h-11 rounded-full overflow-hidden bg-[#0d0d0f] ring-2 ring-indigo-500/60 flex items-center justify-center text-white shadow-[0_0_20px_rgba(99,102,241,0.4)] hover:shadow-[0_0_30px_rgba(99,102,241,0.6)] transition-all z-50 hover:scale-105`}
        aria-label="Open iQue"
      >
        <LogoIcon className="w-full h-full object-cover" />
      </button>

      {/* iQue Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className={`fixed ${taskbarHidden ? 'bottom-18' : 'bottom-28 lg:bottom-18'} right-4 lg:right-5 w-[min(380px,calc(100vw-2rem))] h-[min(500px,calc(100dvh-7rem))] bg-[#0a0a0a] border border-indigo-500/30 rounded-2xl shadow-2xl z-50 flex flex-col overflow-hidden`}
          >
            {/* Header */}
            <div className="h-13 border-b border-white/10 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 flex items-center justify-between px-3.5 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full overflow-hidden ring-1 ring-indigo-500/40 bg-[#0d0d0f] flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
                  <LogoIcon className="w-full h-full object-cover" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-white">iQue</h3>
                  <p className="text-[10px] text-zinc-400 font-medium">Your AI Event Expert</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="w-7 h-7 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors"
                aria-label="Close iQue"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Chat Body */}
            <div className="flex-1 p-3.5 overflow-y-auto space-y-3">
              {!hasMessages && (
                <div className="flex gap-2.5">
                  <div className="w-7 h-7 shrink-0 rounded-full overflow-hidden ring-1 ring-indigo-500/40 bg-[#0d0d0f] flex items-center justify-center mt-0.5">
                    <LogoIcon className="w-full h-full object-cover" />
                  </div>
                  <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl rounded-tl-sm p-3 text-xs text-zinc-200">
                    <p>Hello! 👋 I&apos;m <strong>iQue</strong>, your AI event expert.</p>
                    <ul className="mt-2 space-y-1 text-[11px] text-zinc-400">
                      <li className="flex items-center gap-1.5"><Sparkles className="w-3 h-3 text-indigo-400" /> Generating ROS schedules</li>
                      <li className="flex items-center gap-1.5"><Sparkles className="w-3 h-3 text-indigo-400" /> Drafting client contracts</li>
                      <li className="flex items-center gap-1.5"><Sparkles className="w-3 h-3 text-indigo-400" /> Managing vendor budgets</li>
                      <li className="flex items-center gap-1.5"><Sparkles className="w-3 h-3 text-indigo-400" /> Automating task assignment</li>
                    </ul>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      <button
                        onClick={() => openTaskModal(null, 'Todo')}
                        className="px-2.5 py-1 bg-indigo-500/20 border border-indigo-500/30 rounded-lg text-[10px] font-bold text-indigo-300 hover:bg-indigo-500/30 transition-all flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> Create Task
                      </button>
                      <button
                        onClick={() => setMessage('Draft a professional event coordination contract template.')}
                        className="px-2.5 py-1 bg-purple-500/20 border border-purple-500/30 rounded-lg text-[10px] font-bold text-purple-300 hover:bg-purple-500/30 transition-all flex items-center gap-1"
                      >
                        <FileText className="w-3 h-3" /> Draft Contract
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {messages.map(msg => (
                <div key={msg.id} className={`flex gap-2.5 ${msg.from === 'user' ? 'justify-end' : ''}`}>
                  {msg.from === 'iQue' && (
                    <div className="w-7 h-7 shrink-0 rounded-full overflow-hidden ring-1 ring-indigo-500/40 bg-[#0d0d0f] flex items-center justify-center mt-0.5">
                      <LogoIcon className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className={`rounded-2xl p-2.5 text-xs max-w-[82%] leading-relaxed whitespace-pre-wrap ${
                    msg.from === 'user'
                      ? 'bg-indigo-500/20 border border-indigo-500/30 text-indigo-200 rounded-tr-sm'
                      : 'bg-indigo-500/10 border border-indigo-500/20 text-zinc-200 rounded-tl-sm'
                  }`}>
                    {msg.text || (msg.streaming && (
                      <span className="inline-flex items-center gap-1 text-zinc-400">
                        <Loader2 className="w-3 h-3 animate-spin" /> Thinking…
                      </span>
                    ))}
                    {msg.streaming && msg.text && (
                      <span className="inline-block w-1.5 h-3 bg-indigo-400 ml-0.5 animate-pulse rounded-sm" />
                    )}
                  </div>
                </div>
              ))}

              {error && (
                <p className="text-center text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl p-2">{error}</p>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-3 border-t border-white/10 bg-black/20">
              <div className="relative flex items-center">
                <input
                  ref={inputRef}
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Ask iQue anything…"
                  disabled={loading}
                  className="w-full bg-white/5 border border-white/10 rounded-full pl-3.5 pr-10 py-2 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500/50 focus:bg-white/10 transition-all disabled:opacity-60"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && message.trim()) {
                      sendMessage();
                    }
                  }}
                />
                <button
                  className={`absolute right-1.5 w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                    message.trim() && !loading ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30' : 'bg-white/5 text-zinc-500'
                  }`}
                  onClick={sendMessage}
                  disabled={!message.trim() || loading}
                  aria-label="Send message"
                >
                  {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                </button>
              </div>
              <p className="text-center text-[9.5px] text-zinc-500 mt-1.5 font-medium">
                iQue AI Event Expert · Verify critical production details.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
