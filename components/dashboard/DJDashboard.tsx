'use client';

import { motion } from 'framer-motion';
import {
  Music, Radio, Clock, CheckCircle2, MessageSquare,
  Activity, FileText, ArrowRight, ChevronRight
} from 'lucide-react';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';

// DJ Dashboard — shown when role = 'DJ'

const TODAY_EVENT = {
  name: 'Smith-Johnson Wedding',
  date: 'October 15, 2026',
  venue: 'The Grand Estate, New York',
  callTime: '12:00 PM',
  startTime: '4:00 PM',
};

const NEXT_CUES = [
  { time: '3:30 PM', label: 'Sound Check Complete',  done: true  },
  { time: '4:00 PM', label: 'Processional Music',    done: false, live: true  },
  { time: '4:45 PM', label: 'Recessional Cue',       done: false, live: false },
  { time: '5:00 PM', label: 'Cocktail Hour Music',   done: false, live: false },
  { time: '6:30 PM', label: 'Grand Entrance Cue',    done: false, live: false },
  { time: '8:00 PM', label: 'First Dance Cue',       done: false, live: false },
];

const COORDINATOR_MSGS = [
  { from: 'Coordinator', text: 'Ceremony starting in 10 mins. Cue processional on my signal.', time: '3:52 PM' },
  { from: 'You',         text: 'Roger that. Standing by.', time: '3:53 PM' },
];

export default function DJDashboard() {
  const { activeEventId, addToast } = useAppStore();

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Event header */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="p-5 rounded-2xl border border-indigo-500/20 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 backdrop-blur-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-1">Today's Event</p>
          <h1 className="text-xl font-black text-white">{TODAY_EVENT.name}</h1>
          <p className="text-zinc-400 text-sm mt-0.5">{TODAY_EVENT.venue} · Call time {TODAY_EVENT.callTime}</p>
        </div>
        <div className="flex gap-3">
          <Link href="/dashboard/dj-booth"
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-indigo-500/20">
            <Music className="w-4 h-4" /> DJ Booth
          </Link>
          <Link href="/dashboard/events/1/timeline"
            className="flex items-center gap-2 px-4 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 rounded-xl font-bold text-sm transition-all">
            <Radio className="w-4 h-4" /> Live Timeline
          </Link>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cue Sheet */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="lg:col-span-2 p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-400" />
              My Cue Sheet
            </h2>
            <Link href="/dashboard/events/1/timeline"
              className="text-xs text-indigo-400 hover:text-indigo-300 font-bold flex items-center gap-1">
              Full Timeline <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="space-y-2">
            {NEXT_CUES.map((cue, i) => (
              <div key={i} className={`flex items-center justify-between p-3.5 rounded-xl border transition-all ${
                cue.live    ? 'border-green-500/30 bg-green-500/5' :
                cue.done    ? 'border-white/5 bg-black/20 opacity-40' :
                'border-white/10 bg-black/30'
              }`}>
                <div className="flex items-center gap-3">
                  {cue.done
                    ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    : cue.live
                    ? <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse shrink-0" />
                    : <div className="w-3 h-3 rounded-full border border-zinc-600 shrink-0" />}
                  <span className={`text-sm font-semibold ${
                    cue.done ? 'line-through text-zinc-500' :
                    cue.live ? 'text-green-300' : 'text-zinc-200'
                  }`}>{cue.label}</span>
                  {cue.live && (
                    <span className="text-[9px] font-black uppercase bg-green-500 text-black px-1.5 py-0.5 rounded-full animate-pulse">LIVE</span>
                  )}
                </div>
                <span className={`text-[10px] font-bold tabular-nums ${cue.live ? 'text-green-400' : 'text-zinc-500'}`}>{cue.time}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Coordinator Chat preview */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="space-y-4">
          <div className="p-5 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
            <h2 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
              <MessageSquare className="w-4 h-4 text-indigo-400" />
              Coordinator Chat
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse ml-auto" />
            </h2>
            <div className="space-y-3 mb-4">
              {COORDINATOR_MSGS.map((msg, i) => (
                <div key={i} className={`p-2.5 rounded-xl text-xs ${
                  msg.from === 'You'
                    ? 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-200 ml-4'
                    : 'bg-white/5 border border-white/10 text-zinc-300'
                }`}>
                  <p>{msg.text}</p>
                  <p className="text-[9px] text-zinc-600 mt-1">{msg.time} · {msg.from}</p>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input placeholder="Quick reply…"
                className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50" />
              <button
                onClick={() => addToast('Message sent.', 'info')}
                className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all">
                Send
              </button>
            </div>
          </div>

          <div className="p-5 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
            <h2 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
              <Activity className="w-4 h-4 text-indigo-400" />
              System Status
            </h2>
            <div className="space-y-2">
              {[
                { label: 'Serato DJ Pro',   ok: true },
                { label: 'AudioBox USB 96', ok: true },
                { label: 'Venue Wi-Fi',     ok: false },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">{item.label}</span>
                  <div className={`flex items-center gap-1 font-bold ${item.ok ? 'text-emerald-400' : 'text-amber-400'}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${item.ok ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`} />
                    {item.ok ? 'Connected' : 'Weak Signal'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
