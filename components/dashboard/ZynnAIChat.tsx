'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, X, Send, Sparkles, Plus, FileText } from 'lucide-react';
import { LogoIcon } from '@/components/ui/LogoIcon';
import { useAppStore } from '@/lib/store';

export default function ZynnAIChat() {
  const { openTaskModal } = useAppStore();
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-[0_0_20px_rgba(99,102,241,0.4)] hover:shadow-[0_0_30px_rgba(99,102,241,0.6)] transition-all z-50 hover:scale-105"
      >
        <LogoIcon className="w-7 h-7" />
      </button>

      {/* Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-24 right-6 w-[380px] h-[600px] bg-[#0a0a0a] border border-indigo-500/30 rounded-2xl shadow-2xl z-50 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="h-16 border-b border-white/10 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 flex items-center justify-between px-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                  <LogoIcon className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Zynn AI</h3>
                  <p className="text-[10px] text-zinc-400 font-medium">Your All-Inclusive Event Assistant</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Chat Body */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4">
              <div className="flex gap-3">
                <div className="w-8 h-8 shrink-0 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mt-1">
                  <LogoIcon className="w-4 h-4 text-white" />
                </div>
                <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl rounded-tl-sm p-3 text-sm text-zinc-200">
                  <p>Hello Alex! 👋 I'm Zynn, your intelligent event management assistant.</p>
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
                    <button className="px-3 py-1.5 bg-purple-500/20 border border-purple-500/30 rounded-lg text-[10px] font-bold text-purple-300 hover:bg-purple-500/30 transition-all flex items-center gap-1.5">
                      <FileText className="w-3 h-3" /> Draft Contract
                    </button>
                  </div>
                  <p className="mt-4">What can we accomplish today?</p>
                </div>
              </div>
            </div>

            {/* Input Area */}
            <div className="p-4 border-t border-white/10 bg-black/20">
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Ask Zynn anything..."
                  className="w-full bg-white/5 border border-white/10 rounded-full pl-4 pr-12 py-3 text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500/50 focus:bg-white/10 transition-all"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && message.trim()) {
                      setMessage('');
                    }
                  }}
                />
                <button
                  className={`absolute right-2 w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                    message.trim() ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30' : 'bg-white/5 text-zinc-500'
                  }`}
                  onClick={() => {
                    if (message.trim()) {
                      setMessage('');
                    }
                  }}
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
              <p className="text-center text-[10px] text-zinc-500 mt-2 font-medium">
                Zynn AI can make mistakes. Consider verifying important details.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
