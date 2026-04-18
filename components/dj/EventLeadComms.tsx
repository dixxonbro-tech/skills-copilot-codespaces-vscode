'use client';

import { MessageCircle, Check, AlertCircle, Coffee, Clock } from 'lucide-react';

export default function EventLeadComms() {
  return (
    <div className="w-96 flex flex-col h-full bg-[#0a0a0a]">
      <div className="p-6 border-b border-white/10 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center relative">
          <span className="text-emerald-400 font-bold text-sm">SJ</span>
          <div className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-[#0a0a0a] rounded-full" />
        </div>
        <div>
          <h3 className="font-bold text-white">Sarah Jenkins</h3>
          <p className="text-xs text-emerald-400">Event Lead • Online</p>
        </div>
      </div>

      {/* Quick Actions (Parsimony over typing) */}
      <div className="p-6 border-b border-white/10 space-y-4">
        <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Quick Acknowledgement</h4>
        <div className="grid grid-cols-2 gap-3">
          <button className="flex items-center gap-2 p-3 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl transition-colors">
            <Check className="w-4 h-4 text-emerald-400" />
            <span className="text-sm font-medium">Cue Ready</span>
          </button>
          <button className="flex items-center gap-2 p-3 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl transition-colors">
            <Clock className="w-4 h-4 text-amber-400" />
            <span className="text-sm font-medium">Need 5 Mins</span>
          </button>
          <button className="flex items-center gap-2 p-3 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl transition-colors">
            <AlertCircle className="w-4 h-4 text-red-400" />
            <span className="text-sm font-medium">Issue</span>
          </button>
          <button className="flex items-center gap-2 p-3 bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl transition-colors">
            <Coffee className="w-4 h-4 text-blue-400" />
            <span className="text-sm font-medium">Break Req.</span>
          </button>
        </div>
      </div>

      {/* Chat History */}
      <div className="flex-1 p-6 overflow-y-auto space-y-4">
        <div className="text-center text-xs text-zinc-600 mb-4">Connection established at 16:30</div>
        
        <div className="flex flex-col gap-1 items-start">
          <span className="text-xs text-zinc-500 ml-1">Sarah (Lead) • 17:55</span>
          <div className="px-4 py-3 bg-white/10 rounded-2xl rounded-tl-sm text-sm text-zinc-200 border border-white/5 max-w-[85%]">
            Guests are seated. Prepare for Grand Entrance.
          </div>
        </div>

        <div className="flex flex-col gap-1 items-end">
           <span className="text-xs text-zinc-500 mr-1">You • 17:56</span>
          <div className="px-4 py-3 bg-indigo-600 text-white rounded-2xl rounded-tr-sm text-sm max-w-[85%] flex items-center gap-2">
            <Check className="w-4 h-4" /> Cue Ready
          </div>
        </div>
      </div>

      {/* Custom Input */}
      <div className="p-4 border-t border-white/10 bg-black">
        <div className="relative">
          <input 
            type="text" 
            placeholder="Type message..." 
            className="w-full bg-white/5 border border-white/10 rounded-full pl-4 pr-12 py-3 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/50"
          />
          <button className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-indigo-600 hover:bg-indigo-500 rounded-full text-white transition-colors">
            <MessageCircle className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
