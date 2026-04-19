'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X, Send, Bot, Loader2, History, Check, Shield, Info } from 'lucide-react';

export type ZynnMessage = {
  id: string;
  role: 'zynn' | 'user';
  content: string;
  action?: {
    type: 'insert_clause' | 'update_invoice' | 'suggest_split';
    text: string;
    data?: any;
  };
  status?: 'pending' | 'approved' | 'rejected';
};

interface ZynnSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  context: 'documents' | 'financials' | 'general';
  contextData?: any;
  onActionApply: (action: ZynnMessage['action']) => void;
  initialMessage?: string;
}

export function ZynnSidebar({ 
  isOpen, 
  onClose, 
  context, 
  contextData, 
  onActionApply,
  initialMessage 
}: ZynnSidebarProps) {
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'history'>('chat');
  
  const [messages, setMessages] = useState<ZynnMessage[]>([]);

  useEffect(() => {
    if (messages.length === 0) {
      const welcomeMsg = initialMessage || (
        context === 'documents' ? "I can help you draft specific clauses or adjust the tone of this contract. What do you need?" :
        context === 'financials' ? "I'm looking at your vendor splits. Need help adjusting margins or generating specific line items?" :
        "Hi! I'm Zynn. How can I help you today?"
      );
      
      setMessages([{ 
        id: 'msg-1',
        role: 'zynn', 
        content: welcomeMsg
      }]);
    }
  }, [context, initialMessage]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsgId = `msg-${Date.now()}`;
    setMessages(prev => [...prev, { id: userMsgId, role: 'user', content: input }]);
    const currentInput = input;
    setInput('');
    setIsTyping(true);

    // Simulate AI response based on context
    setTimeout(() => {
      const zynnMsgId = `zynn-${Date.now()}`;
      let response: ZynnMessage;

      if (context === 'financials') {
        if (currentInput.toLowerCase().includes('margin')) {
          response = {
            id: zynnMsgId,
            role: 'zynn',
            content: 'I noticed your Catering cost is quite high. Reducing it by 5% would increase your margin to 18%. Should I apply this adjustment?',
            action: {
              type: 'suggest_split',
              text: 'Reduce Catering by 5%',
              data: { vendorId: 2, reduction: 0.05 }
            },
            status: 'pending'
          };
        } else {
          response = {
            id: zynnMsgId,
            role: 'zynn',
            content: "I've reviewed the invoice items. I can add a standard 'Service Fee' of 10% if you'd like to boost the final total. Would you like me to draft that line item?",
            action: {
              type: 'update_invoice',
              text: 'Add 10% Service Fee',
              data: { fee: 0.1 }
            },
            status: 'pending'
          };
        }
      } else {
        // Default document behavior
        response = {
          id: zynnMsgId,
          role: 'zynn',
          content: 'I have drafted a clause for you based on your request. Please review:',
          action: {
            type: 'insert_clause',
            text: 'Force Majeure: Neither party shall be liable for failure to perform due to unforeseen circumstances beyond their control...'
          },
          status: 'pending'
        };
      }

      setMessages(prev => [...prev, response]);
      setIsTyping(false);
    }, 1500);
  };

  const handleReviewAction = (msgId: string, action: ZynnMessage['action'], decision: 'approved' | 'rejected') => {
    setMessages(prev => prev.map(msg => 
      msg.id === msgId ? { ...msg, status: decision } : msg
    ));

    if (decision === 'approved' && action) {
      onActionApply(action);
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
          className="w-96 bg-[#0f0f0f] border-l border-white/10 flex flex-col h-full fixed right-0 top-16 z-50 shadow-[-20px_0_40px_rgba(0,0,0,0.5)]"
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
                  <Shield className="w-3 h-3" /> Secure {context.charAt(0).toUpperCase() + context.slice(1)} Mode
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

          {/* Context Info */}
          {contextData && (
            <div className="px-4 py-2 bg-indigo-500/5 border-b border-white/5 flex items-center gap-2">
              <Info className="w-3 h-3 text-indigo-400" />
              <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-bold">Context: {contextData.name || 'Active Session'}</span>
            </div>
          )}

          {/* Tabs */}
          <div className="flex border-b border-white/10 shrink-0 px-4 pt-2 gap-4">
            <button 
              onClick={() => setActiveTab('chat')}
              className={`pb-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'chat' ? 'border-indigo-500 text-white' : 'border-transparent text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Active Session
            </button>
            <button 
              onClick={() => setActiveTab('history')}
              className={`pb-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'history' ? 'border-indigo-500 text-white' : 'border-transparent text-zinc-500 hover:text-zinc-300'
              }`}
            >
              History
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
                      
                      {msg.action && (
                        <div className="mt-4 p-3 bg-black/60 rounded-lg border border-white/10">
                          <p className="text-xs text-zinc-400 uppercase font-bold mb-2 tracking-tighter">Proposed Change</p>
                          <p className="text-sm text-zinc-200 italic mb-3 pr-2 border-l-2 border-indigo-500 pl-3">"{msg.action.text}"</p>
                          
                          {msg.status === 'pending' && (
                            <div className="flex gap-2 mt-3 pt-3 border-t border-white/10">
                              <button
                                onClick={() => handleReviewAction(msg.id, msg.action, 'approved')}
                                className="flex-1 py-1.5 flex items-center justify-center gap-1.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-medium rounded hover:bg-emerald-500/30 transition-colors"
                              >
                                <Check className="w-3 h-3" /> Approve
                              </button>
                              <button
                                onClick={() => handleReviewAction(msg.id, msg.action, 'rejected')}
                                className="flex-1 py-1.5 flex items-center justify-center gap-1.5 bg-red-500/10 text-red-400 border border-red-500/20 text-xs font-medium rounded hover:bg-red-500/20 transition-colors"
                              >
                                <X className="w-3 h-3" /> Reject
                              </button>
                            </div>
                          )}

                          {msg.status === 'approved' && (
                            <div className="mt-2 text-xs text-emerald-400 flex items-center gap-1">
                              <Check className="w-3 h-3" /> Applied to {context}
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
              <div className="space-y-4">
                <div className="p-3 bg-white/5 border border-white/10 rounded-lg opacity-60">
                  <div className="flex items-center gap-2 mb-2">
                    <History className="w-4 h-4 text-zinc-400" />
                    <span className="text-xs text-zinc-400 font-medium">Recently Applied</span>
                  </div>
                  <p className="text-sm text-zinc-300 italic">"Adjusted margin by 2.5% across all vendors..."</p>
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
                  placeholder="Tell Zynn what to change..."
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
              <p className="text-[10px] text-zinc-500 text-center mt-2">Zynn AI provides automated assistance for logistics and finance.</p>
            </form>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
