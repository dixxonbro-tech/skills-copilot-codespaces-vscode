'use client';

import { motion } from 'framer-motion';
import {
  Clock, Radio, Calendar, CheckCircle2, ArrowRight, Sparkles,
  Music, Camera, UtensilsCrossed, MessageSquare, HelpCircle,
  Users, Globe
} from 'lucide-react';
import Link from 'next/link';

// Client Portal Dashboard — shown when role = 'Client'
// Stripped of financials, vendor management, analytics.
// Focused on: their event, timeline view, music preferences, Q&A with Zynn.

const MY_EVENT = {
  name: 'Smith-Johnson Wedding',
  date: 'October 15, 2026',
  venue: 'The Grand Estate, New York',
  coordinator: 'Alex Rivera',
  daysUntil: 177,
};

const MY_TIMELINE = [
  { time: '12:00 PM', label: 'Vendor Load-In', done: false, active: false },
  { time: '3:30 PM',  label: 'Ceremony Begins', done: false, active: false },
  { time: '5:00 PM',  label: 'Cocktail Hour',   done: false, active: false },
  { time: '6:30 PM',  label: 'Grand Entrance',  done: false, active: false },
  { time: '8:00 PM',  label: 'First Dance',     done: false, active: false },
  { time: '11:00 PM', label: 'Grand Exit',      done: false, active: false },
];

const MY_TASKS = [
  { label: 'Confirm final guest count', due: 'Due Sep 30', done: false },
  { label: 'Submit song requests',      due: 'Due Oct 01', done: true  },
  { label: 'Final dress fitting',       due: 'Due Oct 08', done: false },
  { label: 'Review day-of timeline',    due: 'Due Oct 10', done: false },
];

export default function ClientDashboard() {
  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Welcome banner */}
      <motion.div
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="p-6 rounded-2xl border border-indigo-500/20 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 backdrop-blur-sm relative overflow-hidden"
      >
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-1">Your Event</p>
            <h1 className="text-2xl font-black text-white">{MY_EVENT.name}</h1>
            <p className="text-zinc-400 mt-1 text-sm">{MY_EVENT.date} · {MY_EVENT.venue}</p>
          </div>
          <div className="shrink-0 text-center px-6 py-4 bg-black/30 rounded-2xl border border-white/10">
            <p className="text-4xl font-black text-indigo-400 tabular-nums">{MY_EVENT.daysUntil}</p>
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">Days Away</p>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* My Tasks */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="lg:col-span-2 p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
          <h2 className="text-lg font-bold text-white mb-5 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            Your Planning Tasks
          </h2>
          <div className="space-y-3">
            {MY_TASKS.map((t, i) => (
              <div key={i} className={`flex items-center justify-between p-3.5 rounded-xl border transition-all ${
                t.done ? 'border-white/5 bg-black/20 opacity-50' : 'border-white/10 bg-black/30 hover:border-indigo-500/30'
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                    t.done ? 'bg-emerald-500/20 border-emerald-500/50' : 'border-zinc-600'
                  }`}>
                    {t.done && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                  </div>
                  <span className={`text-sm font-medium ${t.done ? 'line-through text-zinc-500' : 'text-zinc-200'}`}>
                    {t.label}
                  </span>
                </div>
                <span className="text-[10px] font-bold text-zinc-500">{t.due}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Quick Links */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="space-y-4">
          <Link href="/dashboard/events/1/timeline"
            className="flex items-center justify-between p-4 border border-rose-500/20 bg-rose-500/5 rounded-2xl hover:bg-rose-500/10 transition-all group">
            <div className="flex items-center gap-3">
              <Radio className="w-5 h-5 text-rose-400" />
              <div>
                <p className="text-sm font-bold text-white">Day-of Timeline</p>
                <p className="text-[10px] text-zinc-500">View live schedule</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-rose-400 transition-colors" />
          </Link>

          <Link href="/dashboard/events/1/portal"
            className="flex items-center justify-between p-4 border border-emerald-500/20 bg-emerald-500/5 rounded-2xl hover:bg-emerald-500/10 transition-all group">
            <div className="flex items-center gap-3">
              <Globe className="w-5 h-5 text-emerald-400" />
              <div>
                <p className="text-sm font-bold text-white">My Event Portal</p>
                <p className="text-[10px] text-zinc-500">Mood board, billing &amp; diary</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-emerald-400 transition-colors" />
          </Link>

          <Link href="/dashboard/events/1/collab"
            className="flex items-center justify-between p-4 border border-purple-500/20 bg-purple-500/5 rounded-2xl hover:bg-purple-500/10 transition-all group">
            <div className="flex items-center gap-3">
              <Users className="w-5 h-5 text-purple-400" />
              <div>
                <p className="text-sm font-bold text-white">Manage My Event</p>
                <p className="text-[10px] text-zinc-500">Collaboration station</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-purple-400 transition-colors" />
          </Link>

          <Link href="/dashboard/documents"
            className="flex items-center justify-between p-4 border border-white/10 bg-white/5 rounded-2xl hover:bg-white/10 transition-all group">
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-indigo-400" />
              <div>
                <p className="text-sm font-bold text-white">My Documents</p>
                <p className="text-[10px] text-zinc-500">Contract &amp; invoice</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-indigo-400 transition-colors" />
          </Link>

          <Link href="/dashboard/support"
            className="flex items-center justify-between p-4 border border-white/10 bg-white/5 rounded-2xl hover:bg-white/10 transition-all group">
            <div className="flex items-center gap-3">
              <HelpCircle className="w-5 h-5 text-zinc-400" />
              <div>
                <p className="text-sm font-bold text-white">Support</p>
                <p className="text-[10px] text-zinc-500">Help &amp; live chat</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-white transition-colors" />
          </Link>

          <div className="p-4 border border-indigo-500/20 bg-indigo-500/5 rounded-2xl">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <p className="text-xs font-bold text-indigo-300">Ask Zynn</p>
            </div>
            <p className="text-[11px] text-zinc-400 mb-3">Got a question about your event? Zynn knows your schedule, vendors, and timeline.</p>
            <input
              type="text"
              placeholder="What time does the DJ start?"
              className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50"
            />
          </div>
        </motion.div>
      </div>

      {/* Simplified Timeline Preview */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-indigo-400" />
            Your Day-of Schedule (Preview)
          </h2>
          <Link href="/dashboard/events/1/timeline"
            className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
            Full Timeline <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {MY_TIMELINE.map((item, i) => (
            <div key={i} className="flex items-center gap-3 p-3 bg-black/30 rounded-xl border border-white/5">
              <div className="w-2 h-2 rounded-full bg-indigo-500/60 shrink-0" />
              <div>
                <p className="text-[10px] font-bold text-indigo-400 tabular-nums">{item.time}</p>
                <p className="text-xs font-semibold text-zinc-300">{item.label}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
