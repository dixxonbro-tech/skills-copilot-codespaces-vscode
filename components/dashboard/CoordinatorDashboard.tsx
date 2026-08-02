'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion } from 'framer-motion';
import {
  CalendarDays, Users, CheckCircle2, Clock, Radio, Plus, AlertTriangle,
  UserPlus, ArrowRight, MessageSquare, Zap, LayoutDashboard,
} from 'lucide-react';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';

// Coordinator Dashboard — full event planning & coordination view.
// No company-level settings, no Stripe payout authorization.

const MY_EVENTS = [
  { id: '1', name: 'Smith-Johnson Wedding',  date: 'Oct 15, 2026', daysOut: 151, status: 'In Progress', vendors: 4, tasksOpen: 3, progress: 65 },
  { id: '2', name: 'TechCorp Annual Summit',  date: 'Nov 02, 2026', daysOut: 169, status: 'Planning',    vendors: 6, tasksOpen: 8, progress: 35 },
  { id: '4', name: 'Davis Anniversary Gala',  date: 'Sep 05, 2026', daysOut: 111, status: 'Planning',    vendors: 2, tasksOpen: 5, progress: 15 },
];

const STATUS_STYLE: Record<string, string> = {
  'In Progress': 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  'Planning':    'text-blue-400 bg-blue-500/10 border-blue-500/20',
  'Confirmed':   'text-violet-400 bg-violet-500/10 border-violet-500/20',
  'Day-Of':      'text-rose-400 bg-rose-500/10 border-rose-500/20 animate-pulse',
};

const URGENT_TASKS = [
  { id: 1, label: 'Confirm floor plan layout with Grand Estate',  eventId: '1', event: 'Smith-Johnson Wedding', due: 'Today',   urgent: true  },
  { id: 2, label: 'Assign lead coordinator for TechCorp load-in', eventId: '2', event: 'TechCorp Summit',       due: 'Tomorrow', urgent: true  },
  { id: 3, label: 'Send vendor arrival schedule to all parties',  eventId: '1', event: 'Smith-Johnson Wedding', due: 'Oct 10',  urgent: false },
  { id: 4, label: 'Review catering headcount with Elite NY',      eventId: '1', event: 'Smith-Johnson Wedding', due: 'Oct 11',  urgent: false },
];

const VENDOR_ALERTS = [
  { vendor: 'Bloom Florals',   issue: 'Contract not yet signed',    eventId: '1', event: 'Smith-Johnson Wedding', level: 'warning' as const },
  { vendor: 'Grand Estate AV', issue: 'Setup time conflict flagged', eventId: '2', event: 'TechCorp Summit',      level: 'error'   as const },
];

export default function CoordinatorDashboard() {
  const { addToast, openTaskModal } = useAppStore();

  return (
    <div className="max-w-6xl mx-auto space-y-8">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Coordinator Hub</p>
          <h1 className="text-3xl font-black tracking-tight text-white">Good morning 👋</h1>
          <p className="text-zinc-400 mt-1 text-sm">
            You have <span className="text-white font-bold">{MY_EVENTS.length} active events</span> and{' '}
            <span className="text-amber-400 font-bold">{URGENT_TASKS.filter(t => t.urgent).length} urgent tasks</span> today.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => addToast('Staff assignment panel opened.', 'info')}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 rounded-xl text-sm font-bold transition-all"
          >
            <UserPlus className="w-4 h-4" /> Add Staff
          </button>
          <Link
            href="/dashboard/events"
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20"
          >
            <CalendarDays className="w-4 h-4" /> All Events
          </Link>
        </div>
      </div>

      {/* Vendor alerts */}
      {VENDOR_ALERTS.length > 0 && (
        <div className="space-y-2">
          {VENDOR_ALERTS.map((alert, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}
              className={`flex items-center justify-between p-4 rounded-xl border ${
                alert.level === 'error' ? 'bg-red-500/5 border-red-500/20' : 'bg-amber-500/5 border-amber-500/20'
              }`}
            >
              <div className="flex items-center gap-3">
                <AlertTriangle className={`w-4 h-4 shrink-0 ${alert.level === 'error' ? 'text-red-400' : 'text-amber-400'}`} />
                <div>
                  <p className="text-sm font-bold text-white">
                    {alert.vendor} — <span className="font-normal text-zinc-300">{alert.issue}</span>
                  </p>
                  <Link
                    href={`/dashboard/events/${alert.eventId}/vendors`}
                    className="text-[10px] text-zinc-500 hover:text-indigo-400 transition-colors"
                  >
                    {alert.event} · View vendors →
                  </Link>
                </div>
              </div>
              <button
                onClick={() => addToast(`Action taken on ${alert.vendor}.`, 'success')}
                className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 rounded-lg text-[10px] font-bold transition-all whitespace-nowrap"
              >
                Resolve
              </button>
            </motion.div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Event list — primary column */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-[11px] font-black text-zinc-500 uppercase tracking-widest">Your Events</h2>

          {MY_EVENTS.map((ev, i) => (
            <motion.div
              key={ev.id}
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.07 }}
              className="p-5 border border-white/10 rounded-2xl bg-white/[0.03] backdrop-blur-sm hover:border-indigo-500/20 transition-all group"
            >
              {/* Event header */}
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-white group-hover:text-indigo-300 transition-colors">{ev.name}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] text-zinc-500">{ev.date}</span>
                    <span className="text-zinc-700">·</span>
                    <span className="text-[10px] text-zinc-500">{ev.daysOut} days out</span>
                  </div>
                </div>
                <span className={`text-[9px] font-black uppercase px-2 py-1 rounded-lg border ${STATUS_STYLE[ev.status] ?? STATUS_STYLE['Planning']}`}>
                  {ev.status}
                </span>
              </div>

              {/* Progress bar */}
              <div className="mb-4">
                <div className="flex justify-between text-[9px] text-zinc-600 mb-1">
                  <span>Progress</span><span>{ev.progress}%</span>
                </div>
                <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }} animate={{ width: `${ev.progress}%` }} transition={{ duration: 0.8, delay: 0.1 + i * 0.05 }}
                    className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
                  />
                </div>
              </div>

              {/* Stats */}
              <div className="flex items-center gap-4 mb-4 text-xs text-zinc-500">
                <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {ev.vendors} vendors</span>
                <span className="flex items-center gap-1"><CheckCircle2 className={`w-3 h-3 ${ev.tasksOpen > 0 ? 'text-amber-400' : 'text-emerald-400'}`} /> {ev.tasksOpen} open tasks</span>
              </div>

              {/* CTAs */}
              <div className="flex gap-2">
                <Link
                  href={`/dashboard/events/${ev.id}`}
                  className="flex items-center justify-between flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-indigo-500/15 group/cta"
                >
                  <div className="flex items-center gap-2">
                    <LayoutDashboard className="w-3.5 h-3.5" /> Open Workspace
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 group-hover/cta:translate-x-0.5 transition-transform" />
                </Link>
                <Link
                  href={`/dashboard/events/${ev.id}/timeline`}
                  className="flex items-center gap-1.5 px-3 py-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 rounded-xl text-xs font-bold transition-all"
                >
                  <Radio className="w-3 h-3" /> Live
                </Link>
                <Link
                  href={`/dashboard/events/${ev.id}/tasks`}
                  className="flex items-center gap-1.5 px-3 py-2 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 text-amber-400 rounded-xl text-xs font-bold transition-all"
                >
                  <CheckCircle2 className="w-3 h-3" /> Tasks
                </Link>
              </div>
            </motion.div>
          ))}

          {/* Add event nudge */}
          <Link
            href="/dashboard/events"
            className="flex items-center justify-center gap-2 w-full py-3 border border-dashed border-white/15 text-zinc-500 hover:text-zinc-300 hover:border-white/25 rounded-2xl text-[11px] font-bold transition-all"
          >
            <Plus className="w-3.5 h-3.5" /> View all events or create new
          </Link>
        </div>

        {/* Right column */}
        <div className="space-y-5">

          {/* Urgent tasks */}
          <motion.div
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            className="p-5 border border-white/10 rounded-2xl bg-white/[0.03] backdrop-blur-sm"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-400" /> Tasks
              </h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openTaskModal()}
                  className="flex items-center gap-1 text-[10px] font-bold text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  <Plus className="w-3 h-3" /> Add
                </button>
                <Link href="/dashboard/tasks" className="text-[10px] font-bold text-zinc-500 hover:text-zinc-400">
                  View all
                </Link>
              </div>
            </div>
            <div className="space-y-2">
              {URGENT_TASKS.slice(0, 4).map(task => (
                <Link
                  key={task.id}
                  href={`/dashboard/events/${task.eventId}/tasks`}
                  className={`block p-3 rounded-xl border transition-all group/task ${
                    task.urgent ? 'border-amber-500/20 bg-amber-500/5 hover:border-amber-500/40' : 'border-white/5 bg-black/20 hover:border-white/10'
                  }`}
                >
                  <p className={`text-xs font-semibold leading-snug ${task.urgent ? 'text-amber-100' : 'text-zinc-300'}`}>
                    {task.label}
                  </p>
                  <div className="flex items-center justify-between mt-1.5">
                    <p className="text-[9px] text-zinc-600 truncate max-w-[120px]">{task.event}</p>
                    <span className={`text-[9px] font-bold ${task.urgent ? 'text-amber-400' : 'text-zinc-500'}`}>{task.due}</span>
                  </div>
                </Link>
              ))}
            </div>
          </motion.div>

          {/* Quick workspace jumps */}
          <motion.div
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="p-5 border border-white/10 rounded-2xl bg-white/[0.03] backdrop-blur-sm"
          >
            <h2 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
              <Zap className="w-4 h-4 text-yellow-400" /> Quick Jump
            </h2>
            <div className="space-y-1.5">
              {[
                { label: 'Smith-Johnson · Timeline', href: '/dashboard/events/1/timeline', color: 'text-rose-400',   dot: 'bg-rose-500' },
                { label: 'Smith-Johnson · Run of Show', href: '/dashboard/events/1/run-of-show', color: 'text-orange-400', dot: 'bg-orange-500' },
                { label: 'TechCorp · Floor Plan',    href: '/dashboard/events/2/floor-plan', color: 'text-purple-400', dot: 'bg-purple-500' },
                { label: 'TechCorp · Collab',        href: '/dashboard/events/2/collab',     color: 'text-violet-400', dot: 'bg-violet-500' },
              ].map(({ label, href, color, dot }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center justify-between p-2.5 rounded-xl hover:bg-white/5 border border-transparent hover:border-white/10 transition-all group/jump"
                >
                  <div className="flex items-center gap-2.5">
                    <div className={`w-1.5 h-1.5 rounded-full ${dot} shrink-0`} />
                    <span className="text-xs text-zinc-400 group-hover/jump:text-white transition-colors">{label}</span>
                  </div>
                  <ArrowRight className={`w-3 h-3 ${color} opacity-0 group-hover/jump:opacity-100 transition-all group-hover/jump:translate-x-0.5`} />
                </Link>
              ))}
            </div>
          </motion.div>

          {/* iQue quick assist */}
          <motion.div
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
            className="p-5 border border-indigo-500/20 rounded-2xl bg-indigo-500/5"
          >
            <div className="flex items-center gap-2 mb-3">
              <LogoIcon className="w-4 h-4 text-indigo-400" />
              <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">iQue Assist</span>
            </div>
            <p className="text-[11px] text-zinc-400 mb-3 leading-relaxed">
              2 vendor gaps detected for Smith-Johnson. iQue recommends reaching out to{' '}
              <span className="text-indigo-300 font-bold">Lumina Pro Audio</span> as backup AV.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => addToast('iQue drafted outreach email to Lumina Pro Audio.', 'success')}
                className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-black uppercase tracking-tight transition-all"
              >
                Draft Outreach
              </button>
              <Link
                href="/dashboard/events/1/vendors"
                className="flex items-center gap-1 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 hover:text-white rounded-lg text-[10px] font-bold transition-all"
              >
                <MessageSquare className="w-3 h-3" /> View
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
