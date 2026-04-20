'use client';

import { motion } from 'framer-motion';
import { Sparkles, MessageSquare, FileText, Send, Brush, CheckCircle2, Zap } from 'lucide-react';

export default function ZynnAIPage() {
  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          Zynn AI
        </h1>
        <p className="text-zinc-400 mt-2">The central core engine of Zyntune. Control your agency's automations, drafting, and intelligent communication.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Intelligent Auto-Communication */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-blue-500/20 transition-colors" />
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-white flex items-center gap-2">
              <Send className="w-5 h-5 text-blue-400" />
              Auto-Communication
            </h2>
            <div className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
              <span className="text-xs font-medium text-emerald-400">Active</span>
            </div>
          </div>
          <p className="text-zinc-400 text-sm mb-6">Handles routine touchpoints, guest list invitations, and RSVP tracking automatically based on your CRM workflows.</p>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-black/40 rounded-xl border border-white/5">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="text-sm font-medium text-zinc-300">Wedding RSVP Reminders</span>
              </div>
              <button className="text-xs text-indigo-400 font-medium">Edit Rules</button>
            </div>
            <div className="flex items-center justify-between p-3 bg-black/40 rounded-xl border border-white/5">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="text-sm font-medium text-zinc-300">Post-Event Thank You's</span>
              </div>
              <button className="text-xs text-indigo-400 font-medium">Edit Rules</button>
            </div>
            <button className="w-full py-2 flex items-center justify-center gap-2 text-sm font-medium text-zinc-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl transition-colors mt-2 border border-dashed border-white/20">
              <Plus className="w-4 h-4" /> Add Comm Rule
            </button>
          </div>
        </motion.div>

        {/* Generative Drafting */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-purple-500/20 transition-colors" />
          <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-4">
            <FileText className="w-5 h-5 text-purple-400" />
            Generative Drafting
          </h2>
          <p className="text-zinc-400 text-sm mb-6">Automatically creates structured documents, itemized invoices, and event contracts based on client parameters.</p>
          
          <div className="space-y-3">
            <button className="w-full flex items-center justify-between p-4 bg-purple-500/10 hover:bg-purple-500/20 rounded-xl border border-purple-500/20 transition-colors group/btn">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                  <FileText className="w-4 h-4 text-purple-300" />
                </div>
                <div className="text-left">
                  <span className="block text-sm font-semibold text-purple-100">Draft New Contract</span>
                  <span className="text-xs text-purple-300/70">From Client Parameters</span>
                </div>
              </div>
              <Zap className="w-4 h-4 text-purple-400 opacity-0 group-hover/btn:opacity-100 transition-opacity" />
            </button>
            <button className="w-full flex items-center justify-between p-4 bg-indigo-500/10 hover:bg-indigo-500/20 rounded-xl border border-indigo-500/20 transition-colors group/btn">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center">
                  <FileText className="w-4 h-4 text-indigo-300" />
                </div>
                <div className="text-left">
                  <span className="block text-sm font-semibold text-indigo-100">Generate Invoice</span>
                  <span className="text-xs text-indigo-300/70">Itemized Breakdown</span>
                </div>
              </div>
              <Zap className="w-4 h-4 text-indigo-400 opacity-0 group-hover/btn:opacity-100 transition-opacity" />
            </button>
          </div>
        </motion.div>

        {/* Active Event Q&A */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-amber-500/20 transition-colors" />
          <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-4">
            <MessageSquare className="w-5 h-5 text-amber-400" />
            Active Event Q&A
          </h2>
          <p className="text-zinc-400 text-sm mb-6">Serves as an interactive knowledge base for clients and staff, answering questions in real-time about schedules, vendors, and logistics.</p>
          
          <div className="bg-black/40 rounded-xl border border-white/5 p-4 flex flex-col h-40">
            <div className="flex-1 overflow-y-auto space-y-3">
              <div className="flex gap-2">
                <div className="w-6 h-6 rounded-full bg-amber-500/20 flex items-center justify-center flex-shrink-0">
                  <span className="text-[10px] text-amber-400 font-bold">C</span>
                </div>
                <div className="bg-white/5 rounded-r-lg rounded-bl-lg p-2 text-xs text-zinc-300">What time does the caterer arrive?</div>
              </div>
              <div className="flex gap-2 justify-end">
                <div className="bg-indigo-500/20 rounded-l-lg rounded-br-lg p-2 text-xs text-indigo-200">The caterer (Taste of Joy) is scheduled to arrive at 2:00 PM at the loading dock.</div>
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center flex-shrink-0 shadow-lg">
                  <Sparkles className="w-3 h-3 text-white" />
                </div>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <input type="text" placeholder="Ask Zynn about an event..." className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/50" />
              <button className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg transition-colors">
                <Send className="w-4 h-4 text-zinc-400" />
              </button>
            </div>
          </div>
        </motion.div>

        {/* Brand-Specific Content Creation */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-pink-500/10 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-pink-500/20 transition-colors" />
          <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-4">
            <Brush className="w-5 h-5 text-pink-400" />
            Brand-Specific Content
          </h2>
          <p className="text-zinc-400 text-sm mb-6">Generates marketing copy, emails, and custom assets that inherently align with your agency's specific tone and identity.</p>
          
          <div className="space-y-4">
            <div className="p-4 bg-black/40 rounded-xl border border-white/5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-white">Brand Voice Profile</span>
                <span className="text-xs px-2 py-1 bg-pink-500/20 text-pink-400 rounded-md">Tuned</span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                "Professional yet vibrant. Focus on creating memorable, high-energy experiences while maintaining elegant execution. Use inclusive, warm language."
              </p>
            </div>
            
            <button className="w-full py-3 bg-gradient-to-r from-pink-500/10 to-purple-500/10 hover:from-pink-500/20 hover:to-purple-500/20 text-white rounded-xl text-sm font-medium transition-colors border border-pink-500/20 flex items-center justify-center gap-2">
              <Brush className="w-4 h-4" /> Generate Marketing Copy
            </button>
          </div>
        </motion.div>

      </div>

      {/* Zynn Knowledge Base */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }} 
        animate={{ opacity: 1, y: 0 }} 
        transition={{ delay: 0.5 }} 
        className="p-8 border border-indigo-500/30 rounded-2xl bg-gradient-to-br from-indigo-500/5 to-purple-500/5 backdrop-blur-md relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -mr-32 -mt-32" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-3">
              <Bot className="w-6 h-6 text-indigo-400" />
              Zynn Knowledge Base
            </h2>
            <p className="text-zinc-400 mt-1">Upload and manage the intelligence that drives your agency's AI core.</p>
          </div>
          <button className="flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold transition-all shadow-lg shadow-indigo-500/20 active:scale-95">
            <Plus className="w-5 h-5" />
            Update Knowledge
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-4 bg-black/40 rounded-xl border border-white/5 space-y-3">
            <div className="flex items-center gap-3 text-indigo-300">
              <FileText className="w-4 h-4" />
              <span className="text-sm font-bold uppercase tracking-wider">Company Guidelines</span>
            </div>
            <p className="text-xs text-zinc-500">Standard operating procedures, brand tone, and mission statement.</p>
            <div className="text-xs font-medium text-zinc-300">3 Documents • Last updated 2 days ago</div>
          </div>

          <div className="p-4 bg-black/40 rounded-xl border border-white/5 space-y-3">
            <div className="flex items-center gap-3 text-purple-300">
              <MessageSquare className="w-4 h-4" />
              <span className="text-sm font-bold uppercase tracking-wider">FAQ Repository</span>
            </div>
            <p className="text-xs text-zinc-500">Common client questions, pricing logic, and service descriptions.</p>
            <div className="text-xs font-medium text-zinc-300">124 Q&A Pairs • Last updated 1 week ago</div>
          </div>

          <div className="p-4 bg-black/40 rounded-xl border border-white/5 space-y-3">
            <div className="flex items-center gap-3 text-amber-300">
              <Cloud className="w-4 h-4" />
              <span className="text-sm font-bold uppercase tracking-wider">External Context</span>
            </div>
            <p className="text-xs text-zinc-500">Linked websites, partner documentation, and industry resources.</p>
            <div className="text-xs font-medium text-zinc-300">2 Sources • Active Sync</div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function Plus(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </svg>
  );
}
