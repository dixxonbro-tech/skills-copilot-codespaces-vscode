'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Sparkles, Plus, FileText, Loader2 } from 'lucide-react';
import { LogoIcon } from '@/components/ui/LogoIcon';
import { useAppStore } from '@/lib/store';

interface ChatMessage {
  id: string;
  from: 'user' | 'iQue';
  text: string;
  streaming?: boolean;
}

export default function IQueChat() {
  const { openTaskModal } = useAppStore();
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom whenever messages change
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input when panel opens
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
      // Build history array from existing messages (exclude the brand-new streaming one)
      const history = messages.map(m => ({ from: m.from, text: m.text }));

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history }),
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
            const { text: delta } = JSON.parse(payload) as { text: string };
            accumulated += delta;
            setMessages(prev =>
              prev.map(m => m.id === iQueId ? { ...m, text: accumulated, streaming: true } : m)
            );
          } catch {
            // ignore parse errors on partial chunks
          }
        }
      }

      // Mark streaming complete
      setMessages(prev =>
        prev.map(m => m.id === iQueId ? { ...m, streaming: false } : m)
      );
    } catch (err) {
      setError('iQue is unavailable right now. Please try again.');
      setMessages(prev => prev.filter(m => m.id !== iQueId));
    } finally {
      setLoading(false);
    }
  }, [message, messages, loading]);

  const hasMessages = messages.length > 0;

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-16 right-4 lg:bottom-6 lg:right-6 w-14 h-14 rounded-full overflow-hidden bg-[#0d0d0f] ring-2 ring-indigo-500/60 flex items-center justify-center text-white shadow-[0_0_20px_rgba(99,102,241,0.4)] hover:shadow-[0_0_30px_rgba(99,102,241,0.6)] transition-all z-50 hover:scale-105"
        aria-label="Open iQue"
      >
        <LogoIcon className="w-full h-full object-cover" />
      </button>

      {/* Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-32 right-4 lg:bottom-24 lg:right-6 w-[min(420px,calc(100vw-2rem))] h-[min(600px,calc(100dvh-10rem))] bg-[#0a0a0a] border border-indigo-500/30 rounded-2xl shadow-2xl z-50 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="h-16 border-b border-white/10 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 flex items-center justify-between px-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full overflow-hidden ring-1 ring-indigo-500/40 bg-[#0d0d0f] flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
                  <LogoIcon className="w-full h-full object-cover" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">iQue</h3>
                  <p className="text-[10px] text-zinc-400 font-medium">Your All-Inclusive Event Assistant</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors"
                aria-label="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Chat Body */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4">
              {/* Welcome message when no messages yet */}
              {!hasMessages && (
                <div className="flex gap-3">
                  <div className="w-8 h-8 shrink-0 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mt-1">
                    <LogoIcon className="w-4 h-4 text-white" />
                  </div>
                  <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl rounded-tl-sm p-3 text-sm text-zinc-200">
                    <p>Hello! 👋 I'm iQue, your intelligent event management assistant.</p>
                    <p className="mt-2">I can help you with:</p>
                    <ul className="mt-2 space-y-1 text-xs text-zinc-400">
                      <li className="flex items-center gap-2"><Sparkles className="w-3 h-3 text-indigo-400" /> Generating ROS schedules</li>
                      <li className="flex items-center gap-2"><Sparkles className="w-3 h-3 text-indigo-400" /> Drafting client contracts</li>
                      <li className="flex items-center gap-2"><Sparkles className="w-3 h-3 text-indigo-400" /> Managing vendor budgets</li>
                      <li className="flex items-center gap-2"><Sparkles className="w-3 h-3 text-indigo-400" /> Automating task assignment</li>
                    </ul>
                    <p className="mt-3 font-bold text-zinc-300">Quick Actions:</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        onClick={() => openTaskModal(null, 'Todo')}
                        className="px-3 py-1.5 bg-indigo-500/20 border border-indigo-500/30 rounded-lg text-[10px] font-bold text-indigo-300 hover:bg-indigo-500/30 transition-all flex items-center gap-1.5"
                      >
                        <Plus className="w-3 h-3" /> Create Task
                      </button>
                      <button
                        onClick={() => setMessage('Draft a professional event coordination contract template.')}
                        className="px-3 py-1.5 bg-purple-500/20 border border-purple-500/30 rounded-lg text-[10px] font-bold text-purple-300 hover:bg-purple-500/30 transition-all flex items-center gap-1.5"
                      >
                        <FileText className="w-3 h-3" /> Draft Contract
                      </button>
                    </div>
                    <p className="mt-4">What can we accomplish today?</p>
                  </div>
                </div>
              )}

              {/* Chat history */}
              {messages.map(msg => (
                <div key={msg.id} className={`flex gap-3 ${msg.from === 'user' ? 'justify-end' : ''}`}>
                  {msg.from === 'iQue' && (
                    <div className="w-8 h-8 shrink-0 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mt-1">
                      <LogoIcon className="w-4 h-4 text-white" />
                    </div>
                  )}
                  <div className={`rounded-2xl p-3 text-sm max-w-[80%] leading-relaxed whitespace-pre-wrap ${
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

              {/* Error state */}
              {error && (
                <p className="text-center text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl p-2">{error}</p>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 border-t border-white/10 bg-black/20">
              <div className="relative flex items-center">
                <input
                  ref={inputRef}
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Ask iQue anything…"
                  disabled={loading}
                  className="w-full bg-white/5 border border-white/10 rounded-full pl-4 pr-12 py-3 text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500/50 focus:bg-white/10 transition-all disabled:opacity-60"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && message.trim()) {
                      sendMessage();
                    }
                  }}
                />
                <button
                  className={`absolute right-2 w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                    message.trim() && !loading ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30' : 'bg-white/5 text-zinc-500'
                  }`}
                  onClick={sendMessage}
                  disabled={!message.trim() || loading}
                  aria-label="Send message"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-center text-[10px] text-zinc-500 mt-2 font-medium">
                iQue can make mistakes. Consider verifying important details.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
