'use client';

import {
  Music, Radio, Clock, CheckCircle2, MessageSquare,
  Activity, ArrowRight,
} from 'lucide-react';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';

const TODAY_EVENT = {
  name: 'Smith-Johnson Wedding',
  date: 'October 15, 2026',
  venue: 'The Grand Estate, New York',
  callTime: '12:00 PM',
  startTime: '4:00 PM',
};

const NEXT_CUES = [
  { time: '3:30 PM', label: 'Sound Check Complete', done: true  },
  { time: '4:00 PM', label: 'Processional Music',   done: false, live: true  },
  { time: '4:45 PM', label: 'Recessional Cue',      done: false, live: false },
  { time: '5:00 PM', label: 'Cocktail Hour Music',  done: false, live: false },
  { time: '6:30 PM', label: 'Grand Entrance Cue',   done: false, live: false },
  { time: '8:00 PM', label: 'First Dance Cue',      done: false, live: false },
];

const COORDINATOR_MSGS = [
  { from: 'Coordinator', text: 'Ceremony starting in 10 mins. Cue processional on my signal.', time: '3:52 PM' },
  { from: 'You',         text: 'Roger that. Standing by.', time: '3:53 PM' },
];

export default function DJDashboard() {
  const { addToast } = useAppStore();

  return (
    <div className="w-full space-y-3">
      {/* Compact Event Header */}
      <div className="px-4 py-3 rounded-2xl border border-indigo-500/25 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[9.5px] font-black text-indigo-400 uppercase tracking-widest">Today&apos;s Live Assignment</p>
          <h1 className="text-base sm:text-lg font-black text-white leading-tight">{TODAY_EVENT.name}</h1>
          <p className="text-zinc-400 text-xs">{TODAY_EVENT.venue} · Call {TODAY_EVENT.callTime}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/dashboard/dj-booth"
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-xs transition-all"
          >
            <Music className="w-3.5 h-3.5" /> DJ Booth
          </Link>
          <Link
            href="/dashboard/events/1/timeline"
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 rounded-xl font-bold text-xs transition-all"
          >
            <Radio className="w-3.5 h-3.5" /> Live Timeline
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-start">
        {/* Cue Sheet Table (2/3 width) */}
        <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
            <h2 className="text-xs font-bold text-white flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-indigo-400" /> Live Cue Sheet
            </h2>
            <Link href="/dashboard/events/1/timeline" className="text-[11px] text-indigo-400 hover:text-indigo-300 font-bold flex items-center gap-1">
              Full Timeline <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="divide-y divide-white/5">
            {NEXT_CUES.map((cue, i) => (
              <div
                key={i}
                className={`flex items-center justify-between px-4 py-2 ${
                  cue.live ? 'bg-emerald-500/8' : cue.done ? 'opacity-45' : ''
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {cue.done ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : cue.live ? (
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  ) : (
                    <div className="w-2.5 h-2.5 rounded-full border border-zinc-600 shrink-0" />
                  )}
                  <span className={`text-xs font-semibold ${cue.done ? 'line-through text-zinc-500' : cue.live ? 'text-emerald-300' : 'text-zinc-200'}`}>
                    {cue.label}
                  </span>
                  {cue.live && (
                    <span className="text-[8.5px] font-black uppercase bg-emerald-500 text-black px-1.5 py-0.5 rounded-full">
                      LIVE
                    </span>
                  )}
                </div>
                <span className={`text-[11px] font-mono font-bold ${cue.live ? 'text-emerald-400' : 'text-zinc-500'}`}>{cue.time}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Coordinator Comms & Hardware Status */}
        <div className="space-y-3">
          <div className="p-3.5 border border-white/10 rounded-2xl bg-[#0b0b10]">
            <h2 className="text-xs font-bold text-white flex items-center gap-1.5 mb-2.5">
              <MessageSquare className="w-3.5 h-3.5 text-indigo-400" /> Coordinator Comms
              <span className="w-2 h-2 rounded-full bg-emerald-500 ml-auto" />
            </h2>
            <div className="space-y-1.5 mb-2.5">
              {COORDINATOR_MSGS.map((msg, i) => (
                <div
                  key={i}
                  className={`p-2 rounded-xl text-[11px] ${
                    msg.from === 'You'
                      ? 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-200 ml-4'
                      : 'bg-white/5 border border-white/10 text-zinc-300'
                  }`}
                >
                  <p>{msg.text}</p>
                  <p className="text-[9px] text-zinc-500 mt-0.5">{msg.time} · {msg.from}</p>
                </div>
              ))}
            </div>
            <div className="flex gap-1.5">
              <input
                placeholder="Quick reply…"
                className="flex-1 bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none"
              />
              <button
                onClick={() => addToast('Message sent.', 'info')}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold"
              >
                Send
              </button>
            </div>
          </div>

          <div className="p-3.5 border border-white/10 rounded-2xl bg-[#0b0b10]">
            <h2 className="text-xs font-bold text-white flex items-center gap-1.5 mb-2">
              <Activity className="w-3.5 h-3.5 text-indigo-400" /> Audio Rig Status
            </h2>
            <div className="space-y-1.5">
              {[
                { label: 'Serato DJ Pro Bridge', ok: true },
                { label: 'AudioBox USB 96 Master', ok: true },
                { label: 'Venue Wi-Fi (Offline Buffer)', ok: false },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">{item.label}</span>
                  <span className={`font-bold ${item.ok ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {item.ok ? 'Connected' : 'Cached'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
