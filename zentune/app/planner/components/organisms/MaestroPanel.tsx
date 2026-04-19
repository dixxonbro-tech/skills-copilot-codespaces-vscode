import { motion, AnimatePresence } from "framer-motion";
import { useState, useRef, useEffect } from "react";
import { Send, Mic, Sparkles, TrendingUp, FileText, DollarSign, Clock, X } from "lucide-react";

interface Message {
  id: string;
  type: "user" | "ai";
  content: string;
  timestamp: Date;
  structuredData?: {
    title?: string;
    items?: string[];
    metrics?: { label: string; value: string; trend?: "up" | "down" }[];
  };
}

interface MaestroPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MaestroPanel({ isOpen, onClose }: MaestroPanelProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      type: "user",
      content: "Analyze the Miller timeline for gaps",
      timestamp: new Date(Date.now() - 120000)
    },
    {
      id: "2",
      type: "ai",
      content: "I've identified 3 critical gaps in the Miller Wedding timeline that need attention:",
      timestamp: new Date(Date.now() - 60000),
      structuredData: {
        title: "Timeline Gap Analysis",
        items: [
          "No transition buffer between ceremony and cocktail hour (recommend 15min)",
          "Vendor meal service not scheduled during reception setup",
          "Photography golden hour window conflicts with dinner service"
        ],
        metrics: [
          { label: "Risk Level", value: "Medium", trend: "up" },
          { label: "Estimated Fix Time", value: "12 min" },
          { label: "Budget Impact", value: "$0" }
        ]
      }
    }
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isListening, setIsListening] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    if (!inputValue.trim()) return;

    const newMessage: Message = {
      id: Date.now().toString(),
      type: "user",
      content: inputValue,
      timestamp: new Date()
    };

    setMessages([...messages, newMessage]);
    setInputValue("");

    // Simulate AI response
    setTimeout(() => {
      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        type: "ai",
        content: "I'm processing your request. Let me analyze the data and prepare a comprehensive response for you.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, aiResponse]);
    }, 1000);
  };

  const handleQuickAction = (action: string) => {
    setInputValue(action);
    inputRef.current?.focus();
  };

  const quickActions = [
    { label: "Draft Contract", icon: FileText, prompt: "Draft a new vendor contract" },
    { label: "Review Unpaid Invoices", icon: DollarSign, prompt: "Show me all unpaid invoices" },
    { label: "Suggest Timeline Fixes", icon: Clock, prompt: "Analyze timeline and suggest optimizations" }
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
          />

          {/* Panel */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 w-full sm:w-[480px] bg-[#1E1E1E] shadow-2xl z-50 flex flex-col"
          >
            {/* Header */}
            <div className="border-b border-white/10 px-6 py-5">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-3">
                  <Sparkles className="w-6 h-6 text-[var(--emerald)]" />
                  <h2
                    className="text-2xl text-white font-semibold"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    Zyntune AI
                  </h2>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-white/5 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-white/60" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                {/* Pulsing Status Dot */}
                <motion.div
                  animate={{
                    scale: [1, 1.2, 1],
                    opacity: [1, 0.8, 1]
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  className="w-2 h-2 rounded-full bg-[var(--emerald)]"
                />
                <span className="text-sm text-[var(--emerald)]">Ready</span>
              </div>
            </div>

            {/* Chat History */}
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6 custom-scrollbar">
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${message.type === "user" ? "justify-end" : "justify-start"}`}
                >
                  {message.type === "user" ? (
                    <div className="bg-[var(--emerald)]/10 border border-[var(--emerald)]/20 rounded-2xl rounded-br-sm px-4 py-3 max-w-[85%]">
                      <p className="text-sm text-white">{message.content}</p>
                      <span className="text-xs text-white/40 mt-1 block">
                        {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ) : (
                    <div className="max-w-[85%] space-y-3">
                      <div className="bg-white/5 border border-white/10 rounded-2xl rounded-bl-sm px-4 py-3">
                        <p className="text-sm text-white/90">{message.content}</p>
                        <span className="text-xs text-white/40 mt-1 block">
                          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      {/* Structured Response Card */}
                      {message.structuredData && (
                        <motion.div
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.2 }}
                          className="bg-[var(--background)] border border-[var(--emerald)]/20 rounded-xl p-4"
                        >
                          <div className="flex items-center gap-2 mb-3">
                            <TrendingUp className="w-4 h-4 text-[var(--emerald)]" />
                            <h4 className="text-sm font-medium text-white">
                              {message.structuredData.title}
                            </h4>
                          </div>

                          {/* Gap Items */}
                          {message.structuredData.items && (
                            <ul className="space-y-2 mb-4">
                              {message.structuredData.items.map((item, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <div className="w-1.5 h-1.5 rounded-full bg-[var(--emerald)] mt-1.5 flex-shrink-0" />
                                  <span className="text-xs text-white/70 leading-relaxed">{item}</span>
                                </li>
                              ))}
                            </ul>
                          )}

                          {/* Metrics Grid */}
                          {message.structuredData.metrics && (
                            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-white/10">
                              {message.structuredData.metrics.map((metric, idx) => (
                                <div key={idx}>
                                  <p className="text-xs text-white/40 mb-1">{metric.label}</p>
                                  <p className="text-sm font-medium text-white">{metric.value}</p>
                                </div>
                              ))}
                            </div>
                          )}
                        </motion.div>
                      )}
                    </div>
                  )}
                </motion.div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Actions */}
            <div className="border-t border-white/10 px-6 py-4">
              <p className="text-xs text-white/40 mb-3 uppercase tracking-wider">Quick Commands</p>
              <div className="flex flex-wrap gap-2">
                {quickActions.map((action) => (
                  <button
                    key={action.label}
                    onClick={() => handleQuickAction(action.prompt)}
                    className="group flex items-center gap-2 px-3 py-2 bg-transparent border-2 border-[var(--emerald)]/30 rounded-full text-sm text-[var(--emerald)] hover:bg-[var(--emerald)]/10 hover:border-[var(--emerald)] transition-all"
                  >
                    <action.icon className="w-3.5 h-3.5" />
                    <span>{action.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Input Area */}
            <div className="border-t border-white/10 px-6 py-4 bg-[#121212]">
              <div className="relative">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSend()}
                  placeholder="Ask Zyntune AI anything..."
                  className="w-full bg-[#1E1E1E] border border-white/10 rounded-xl pl-4 pr-24 py-3.5 text-white placeholder:text-white/30 text-sm focus:outline-none focus:border-[var(--emerald)]/50 focus:ring-2 focus:ring-[var(--emerald)]/20 transition-all shadow-inner"
                  style={{
                    boxShadow: "inset 0 2px 4px rgba(0,0,0,0.2)"
                  }}
                />

                {/* Action Buttons */}
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  <motion.button
                    onClick={() => setIsListening(!isListening)}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className={`p-2 rounded-lg transition-colors ${
                      isListening
                        ? "bg-[var(--emerald)] text-white"
                        : "hover:bg-white/5 text-[var(--emerald)]"
                    }`}
                  >
                    <Mic className="w-4 h-4" />
                  </motion.button>

                  <motion.button
                    onClick={handleSend}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    disabled={!inputValue.trim()}
                    className={`p-2 rounded-lg transition-colors ${
                      inputValue.trim()
                        ? "bg-[var(--emerald)] text-white hover:bg-[var(--emerald)]/80"
                        : "bg-white/5 text-white/30 cursor-not-allowed"
                    }`}
                  >
                    <Send className="w-4 h-4" />
                  </motion.button>
                </div>
              </div>

              <p className="text-xs text-white/30 mt-2 text-center">
                Zyntune AI can analyze timelines, draft contracts, manage invoices, and more
              </p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
