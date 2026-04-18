'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Sparkles } from 'lucide-react';

interface Message {
  id: string;
  sender: 'zynn' | 'user';
  text: string;
}

interface ZynnChatProps {
  onComplete: (companyData: any) => void;
}

export default function ZynnChat({ onComplete }: ZynnChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [step, setStep] = useState(0);
  const [companyData, setCompanyData] = useState({ name: '', type: '' });
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Initial Zynn Greeting
  useEffect(() => {
    setTimeout(() => {
      setMessages([
        {
          id: '1',
          sender: 'zynn',
          text: "Hi there! I'm Zynn, your AI Event Assistant. I'm here to set up your Zyntune workspace. What's the name of your event company?",
        },
      ]);
    }, 1000);
  }, []);

  const handleSend = () => {
    if (!input.trim()) return;

    const userMsg: Message = { id: Date.now().toString(), sender: 'user', text: input };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');

    // Simulate Zynn's response based on step
    setTimeout(() => {
      let zynnResponse = '';
      if (step === 0) {
        setCompanyData((prev) => ({ ...prev, name: userMsg.text }));
        zynnResponse = `Nice to meet you, ${userMsg.text}! What types of events do you primarily plan? (e.g., Weddings, Corporate, Concerts)`;
        setStep(1);
      } else if (step === 1) {
        setCompanyData((prev) => ({ ...prev, type: userMsg.text }));
        zynnResponse = "Excellent. I've configured our Elegance engine for those event types. I'll also set up your document templates and financial dashboards. Are you ready to select a plan?";
        setStep(2);
      } else if (step === 2) {
        if (userMsg.text.toLowerCase().includes('yes') || userMsg.text.toLowerCase().includes('ready') || userMsg.text.toLowerCase().includes('sure')) {
            zynnResponse = "Fantastic. Let's look at the options.";
            setTimeout(() => {
              onComplete(companyData);
            }, 1500);
        } else {
            zynnResponse = "No rush. Just say 'ready' when you'd like to proceed.";
        }
      }

      setMessages((prev) => [
        ...prev,
        { id: (Date.now() + 1).toString(), sender: 'zynn', text: zynnResponse },
      ]);
    }, 1000);
  };

  return (
    <div className="flex flex-col h-[600px] max-w-2xl w-full mx-auto bg-black/40 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-md shadow-2xl">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b border-white/10 bg-white/5">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
        <div>
          <h2 className="font-semibold text-zinc-100">Zynn AI</h2>
          <p className="text-xs text-indigo-400 font-medium">Online & Ready</p>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.3 }}
              className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-5 py-3 ${
                  msg.sender === 'user'
                    ? 'bg-indigo-600 text-white rounded-tr-sm'
                    : 'bg-white/10 text-zinc-200 border border-white/5 rounded-tl-sm'
                }`}
              >
                {msg.text}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-black/20 border-t border-white/10">
        <div className="relative flex items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Type your response..."
            className="w-full bg-white/5 border border-white/10 rounded-full px-6 py-4 text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 pr-14 transition-all"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim()}
            className="absolute right-2 p-2 rounded-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:hover:bg-indigo-600 transition-colors text-white"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
