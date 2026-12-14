"use client";

import { motion, AnimatePresence, useAnimation } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import { Send, X, Minimize2, Maximize2, Trash2 } from "lucide-react";
import { LogoIcon } from "@/components/ui/LogoIcon";
import { useIQueChat } from "@/hooks/useQueoChat";

export function FloatingIcon() {
  const controls = useAnimation();
  const [windowSize, setWindowSize] = useState({ width: 0, height: 0 });
  const [isMounted, setIsMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { messages, input, setInput, send, loading, clear } = useIQueChat();

  const BUBBLE_SIZE = 52;
  const PADDING = 24;
  const BOTTOM_NAV_H = 80; // height of mobile bottom nav (64px + insets)

  useEffect(() => {
    let cancelled = false;
    const updateSize = () => setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setIsMounted(true);
      updateSize();
    });
    window.addEventListener("resize", updateSize);
    return () => {
      cancelled = true;
      window.removeEventListener("resize", updateSize);
    };
  }, []);

  useEffect(() => {
    if (windowSize.width > 0) {
      controls.set({
        x: windowSize.width - BUBBLE_SIZE - PADDING,
        // On mobile (< 1024px) lift above the bottom nav bar
        y: windowSize.width < 1024
          ? windowSize.height - BUBBLE_SIZE - PADDING - BOTTOM_NAV_H
          : windowSize.height - BUBBLE_SIZE - PADDING,
      });
    }
  }, [windowSize.width, windowSize.height, controls]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (isOpen) setTimeout(() => inputRef.current?.focus(), 300);
  }, [isOpen]);

  const handleDragEnd = (_: unknown, info: { point: { x: number; y: number } }) => {
    const { point } = info;
    const isLeft = point.x < windowSize.width / 2;
    const isTop = point.y < windowSize.height / 2;
    const bottomOffset = windowSize.width < 1024 ? BOTTOM_NAV_H : 0;
    controls.start({
      x: isLeft ? PADDING : windowSize.width - BUBBLE_SIZE - PADDING,
      y: isTop ? PADDING : windowSize.height - BUBBLE_SIZE - PADDING - bottomOffset,
      transition: { type: "spring", stiffness: 300, damping: 25 },
    });
  };

  if (!isMounted) return null;

  const isMobile = windowSize.width > 0 && windowSize.width < 640;
  const panelW = isExpanded ? 440 : 360;
  const panelH = isExpanded ? 560 : 420;
  const bottomOffset = windowSize.width < 1024 ? BOTTOM_NAV_H : 0;

  return (
    <>
      {/* Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 16 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            style={isMobile ? {
              // Full-screen on phones
              position: "fixed",
              inset: 0,
              bottom: bottomOffset,
              zIndex: 9998,
            } : {
              position: "fixed",
              bottom: BUBBLE_SIZE + PADDING + 12 + bottomOffset,
              right: PADDING,
              width: panelW,
              height: panelH,
              zIndex: 9998,
            }}
            className="flex flex-col rounded-none sm:rounded-2xl border-0 sm:border border-white/10 bg-zinc-950/95 backdrop-blur-xl shadow-2xl shadow-black/60 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-indigo-600/30 to-purple-600/20 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
                  <LogoIcon className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white leading-none">iQue</p>
                  <p className="text-[10px] text-indigo-300 mt-0.5 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-pulse" />
                    Always on
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={clear}
                  className="p-1.5 text-zinc-600 hover:text-zinc-300 hover:bg-white/5 rounded-lg transition-all"
                  title="Clear chat"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setIsExpanded(e => !e)}
                  className="p-1.5 text-zinc-600 hover:text-zinc-300 hover:bg-white/5 rounded-lg transition-all"
                  title={isExpanded ? "Shrink" : "Expand"}
                >
                  {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 text-zinc-600 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 scroll-smooth">
              {messages.map((msg) => (
                <div key={msg.id} className={`flex gap-2 ${msg.from === "user" ? "justify-end" : ""}`}>
                  {msg.from === "iQue" && (
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shrink-0 mt-0.5 shadow">
                      <LogoIcon className="w-3 h-3 text-white" />
                    </div>
                  )}
                  <div
                    className={`rounded-2xl px-3 py-2 text-xs leading-relaxed max-w-[80%] ${
                      msg.from === "user"
                        ? "bg-indigo-600 text-white rounded-br-sm"
                        : "bg-white/5 border border-white/10 text-zinc-200 rounded-bl-sm"
                    }`}
                  >
                    {msg.text}
                    {msg.streaming && (
                      <span className="inline-block w-1 h-3 bg-indigo-400 ml-0.5 animate-pulse rounded-sm" />
                    )}
                  </div>
                </div>
              ))}
              {loading && messages[messages.length - 1]?.from !== "iQue" && (
                <div className="flex gap-2">
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shrink-0 mt-0.5">
                    <LogoIcon className="w-3 h-3 text-white" />
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded-2xl rounded-bl-sm px-3 py-2 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Quick prompts */}
            <div className="px-3 pb-2 flex gap-1.5 flex-wrap shrink-0">
              {["Draft a client email", "What's my margin?", "Write a contract"].map(p => (
                <button
                  key={p}
                  onClick={() => send(p)}
                  disabled={loading}
                  className="text-[10px] px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 hover:bg-indigo-500/20 transition-all disabled:opacity-40"
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Input */}
            <div className="px-3 pb-3 shrink-0">
              <div className="flex gap-2 bg-white/5 border border-white/10 rounded-xl p-1.5 focus-within:border-indigo-500/40 transition-colors">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()}
                  placeholder="Ask iQue anything…"
                  disabled={loading}
                  className="flex-1 bg-transparent text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none px-1 disabled:opacity-50"
                />
                <button
                  onClick={() => send()}
                  disabled={loading || !input.trim()}
                  className="w-8 h-8 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 flex items-center justify-center transition-all"
                >
                  <Send className="w-3.5 h-3.5 text-white" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Bubble */}
      <motion.div
        drag
        dragMomentum={false}
        onDragEnd={handleDragEnd}
        animate={controls}
        style={{
          width: BUBBLE_SIZE,
          height: BUBBLE_SIZE,
          position: "fixed",
          top: 0,
          left: 0,
          zIndex: 9999,
          touchAction: "none",
        }}
        whileTap={{ scale: 0.92 }}
        className="cursor-grab active:cursor-grabbing"
      >
        <motion.button
          onClick={() => setIsOpen(o => !o)}
          whileHover={{ scale: 1.08 }}
          className="w-full h-full rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-700 shadow-xl shadow-indigo-500/40 flex items-center justify-center border border-white/20 relative overflow-hidden"
        >
          {/* Glow ring */}
          <motion.div
            className="absolute inset-0 rounded-2xl"
            animate={{ boxShadow: isOpen ? "0 0 0 3px rgba(99,102,241,0.4)" : "0 0 0 0px rgba(99,102,241,0)" }}
            transition={{ duration: 0.3 }}
          />
          <AnimatePresence mode="wait">
            {isOpen ? (
              <motion.div key="x" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.15 }}>
                <X className="w-5 h-5 text-white" />
              </motion.div>
            ) : (
              <motion.div key="logo" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.15 }}>
                <LogoIcon className="w-5 h-5 text-white" />
              </motion.div>
            )}
          </AnimatePresence>
          {/* Unread dot when closed */}
          {!isOpen && (
            <span className="absolute top-1 right-1 w-2 h-2 bg-emerald-400 rounded-full border border-zinc-900 shadow" />
          )}
        </motion.button>
      </motion.div>
    </>
  );
}
