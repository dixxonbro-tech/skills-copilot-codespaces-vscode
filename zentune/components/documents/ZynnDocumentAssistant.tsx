'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X, Send, Bot, Loader2, History, Check, Shield } from 'lucide-react';

interface ZynnDocumentAssistantProps {
  onInsertClause: (clauseText: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export function ZynnDocumentAssistant({ onInsertClause, isOpen, onClose }: ZynnDocumentAssistantProps) {
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'history'>('chat');
  
  const [messages, setMessages] = useState<Array<{
    id: string;
    role: 'zynn' | 'user';
    content: string;
    action?: string;
    status?: 'pending' | 'approved' | 'rejected';
  }>>([
    { 
      id: 'msg-1',
      role: 'zynn', 
      content: 'Hi there! I can help you draft specific clauses or adjust the tone of this contract. What do you need?' 
    }
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsgId = `msg-${Date.now()}`;
    setMessages(prev => [...prev, { id: userMsgId, role: 'user', content: input }]);
    setInput('');
    setIsTyping(true);

    // Simulate AI thinking and response
    setTimeout(() => {
      const isCancellation = input.toLowerCase().includes('cancel') || input.toLowerCase().includes('refund');
      const zynnMsgId = `zynn-${Date.now()}`;
      
      if (isCancellation) {
        setMessages(prev => [...prev, {
          id: zynnMsgId,
          role: 'zynn',
          content: 'I drafted a strict 90-day cancellation clause. Please review and allow insertion:',
          action: 'Deposits are strictly non-refundable. Cancellations made more than 90 days prior to the event date will result in retention of the deposit. Cancellations within 90 days of the event require full payment of the remaining balance.',
          status: 'pending'
        }]);
      } else {
        setMessages(prev => [...prev, {
          id: zynnMsgId,
          role: 'zynn',
          content: 'Here is a tailored clause based on your request. Review before inserting:',
          action: 'The Coordinator shall provide 2 dedicated assistants on the day of the event for a maximum of 10 hours. Any additional hours will be billed at $150/hr.',
          status: 'pending'
        }]);
      }
      setIsTyping(false);
    }, 1500);
  };

  const handleReviewAction = (msgId: string, actionText: string, decision: 'approved' | 'rejected') => {
    setMessages(prev => prev.map(msg => 
      msg.id === msgId ? { ...msg, status: decision } : msg
    ));

    if (decision === 'approved') {
      onInsertClause(actionText);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="w-96 bg-[#0f0f0f] border-l border-white/10 flex flex-col h-full absolute right-0 top-0 z-50 shadow-[-20px_0_40px_rgba(0,0,0,0.5)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-white/10 bg-black/20">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="text-white font-medium text-sm">Zynn Assistant</h3>
                <p className="text-xs text-indigo-400 flex items-center gap-1">
                  <Shield className="w-3 h-3" /> Secure Review Mode
                </p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="p-2 text-zinc-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-white/10 shrink-0 px-4 pt-2 gap-4">
            <button 
              onClick={() => setActiveTab('chat')}
              className={`pb-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'chat' ? 'border-indigo-500 text-white' : 'border-transparent text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Active Draft
            </button>
            <button 
              onClick={() => setActiveTab('history')}
              className={`pb-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'history' ? 'border-indigo-500 text-white' : 'border-transparent text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Revision History
            </button>
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
            {activeTab === 'chat' ? (
              <div className="space-y-4">
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    {msg.role === 'zynn' && (
                      <div className="w-6 h-6 rounded-full bg-indigo-500/20 flex items-center justify-center shrink-0">
                        <Sparkles className="w-3 h-3 text-indigo-400" />
                      </div>
                    )}
                    <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                      msg.role === 'user' 
                        ? 'bg-indigo-600 text-white rounded-tr-none' 
                        : 'bg-white/5 text-zinc-200 border border-white/10 rounded-tl-none'
                    }`}>
                      <p className="leading-relaxed">{msg.content}</p>
                      
                      {/* Manual Review Pipeline for AI Actions */}
                      {msg.action && (
                        <div className="mt-4 p-3 bg-black/60 rounded-lg border border-white/10">
                          <p className="text-sm text-zinc-300 font-serif italic mb-3 pr-2 border-l-2 border-indigo-500 pl-3">"{msg.action}"</p>
                          
                          {msg.status === 'pending' && (
                            <div className="flex gap-2 mt-3 pt-3 border-t border-white/10">
                              <button
                                onClick={() => handleReviewAction(msg.id, msg.action!, 'approved')}
                                className="flex-1 py-1.5 flex items-center justify-center gap-1.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-medium rounded hover:bg-emerald-500/30 transition-colors"
                              >
                                <Check className="w-3 h-3" /> Allow & Insert
                              </button>
                              <button
                                onClick={() => handleReviewAction(msg.id, msg.action!, 'rejected')}
                                className="flex-1 py-1.5 flex items-center justify-center gap-1.5 bg-red-500/10 text-red-400 border border-red-500/20 text-xs font-medium rounded hover:bg-red-500/20 transition-colors"
                              >
                                <X className="w-3 h-3" /> Reject
                              </button>
                            </div>
                          )}

                          {msg.status === 'approved' && (
                            <div className="mt-2 text-xs text-emerald-400 flex items-center gap-1">
                              <Check className="w-3 h-3" /> Approved & Inserted
                            </div>
                          )}

                          {msg.status === 'rejected' && (
                            <div className="mt-2 text-xs text-red-400 flex items-center gap-1">
                              <X className="w-3 h-3" /> Rejected
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                
                {isTyping && (
                  <div className="flex gap-3">
                    <div className="w-6 h-6 rounded-full bg-indigo-500/20 flex items-center justify-center shrink-0">
                      <Loader2 className="w-3 h-3 text-indigo-400 animate-spin" />
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-2xl rounded-tl-none px-4 py-3">
                      <div className="flex gap-1">
                        <span className="w-1.5 h-1.5 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-1.5 h-1.5 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-1.5 h-1.5 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              // Revision History Tab
              <div className="space-y-4">
                <div className="p-3 bg-white/5 border border-white/10 rounded-lg opacity-60">
                  <div className="flex items-center gap-2 mb-2">
                    <History className="w-4 h-4 text-zinc-400" />
                    <span className="text-xs text-zinc-400 font-medium">Yesterday, 4:30 PM</span>
                  </div>
                  <p className="text-sm text-zinc-300 italic">"Client must provide final headcount 14 days prior. Coordinator not responsible for seating chart discrepancies..."</p>
                  <button className="mt-2 text-xs text-indigo-400 hover:text-indigo-300">Restore Draft</button>
                </div>
                <div className="p-3 bg-white/5 border border-white/10 rounded-lg opacity-60">
                  <div className="flex items-center gap-2 mb-2">
                    <History className="w-4 h-4 text-zinc-400" />
                    <span className="text-xs text-zinc-400 font-medium">Apr 15, 2:15 PM</span>
                  </div>
                  <p className="text-sm text-zinc-300 italic">"Payment schedules are non-negotiable. Missing a payment by 7 days will result in a 5% late fee..."</p>
                  <button className="mt-2 text-xs text-indigo-400 hover:text-indigo-300">Restore Draft</button>
                </div>
              </div>
            )}
          </div>

          {/* Input Area */}
          {activeTab === 'chat' && (
            <form onSubmit={handleSubmit} className="p-4 border-t border-white/10 bg-black/20 shrink-0">
              <div className="relative flex items-end bg-[#1a1a1a] border border-white/10 rounded-xl focus-within:border-indigo-500 transition-colors p-2">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmit(e);
                    }
                  }}
                  placeholder="Ask Zynn to draft a clause... (Shift+Enter for newline)"
                  className="w-full bg-transparent border-none text-sm text-white focus:outline-none resize-none min-h-[40px] max-h-[120px] custom-scrollbar py-1 px-2"
                  rows={2}
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isTyping}
                  className="w-8 h-8 shrink-0 flex items-center justify-center bg-indigo-600 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-indigo-500 transition-colors ml-2"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[10px] text-zinc-500 text-center mt-2">Zynn AI may produce inaccurate information about legal terms.</p>
            </form>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
