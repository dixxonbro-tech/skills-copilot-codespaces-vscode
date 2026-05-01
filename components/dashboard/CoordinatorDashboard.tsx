'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion } from 'framer-motion';
import { CalendarDays, Users, CheckCircle2, Clock, Radio, Plus, AlertTriangle, UserPlus, Send, ArrowRight, MessageSquare, FileText } from 'lucide-react';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';

// Coordinator Dashboard — full event planning & coordination,
// no company settings, no Stripe payout authorization.

const MY_EVENTS = [
  { id: '1', name: 'Smith-Johnson Wedding',  date: 'Oct 15, 2026', status: 'In Progress', vendors: 4, tasksOpen: 3 },
  { id: '2', name: 'TechCorp Annual Summit',  date: 'Nov 02, 2026', status: 'Planning',    vendors: 6, tasksOpen: 8 },
  { id: '4', name: 'Davis Anniversary Gala',  date: 'Sep 05, 2026', status: 'Planning',    vendors: 2, tasksOpen: 5 },
];

const OPEN_TASKS = [
  { id: 1, label: 'Confirm floor plan layout with Grand Estate',   event: 'Smith-Johnson Wedding',  due: 'Today',       urgent: true  },
  { id: 2, label: 'Assign lead coordinator for TechCorp load-in',  event: 'TechCorp Summit',        due: 'Tomorrow',    urgent: true  },
  { id: 3, label: 'Send vendor arrival schedule to all parties',   event: 'Smith-Johnson Wedding',  due: 'Oct 10',      urgent: false },
  { id: 4, label: 'Review catering headcount with Elite NY',       event: 'Smith-Johnson Wedding',  due: 'Oct 11',      urgent: false },
  { id: 5, label: 'Book additional photo assistant for TechCorp',  event: 'TechCorp Summit',        due: 'Oct 14',      urgent: false },
];

const STAFF_PENDING = [
  { name: 'Jordan Lee',   role: 'Day-of Assistant', events: ['Smith-Johnson Wedding'], type: 'one-time' as const },
  { name: 'Mia Torres',   role: 'Floor Coordinator',events: ['TechCorp Summit', 'Davis Gala'], type: 'recurring' as const },
];

const VENDOR_ALERTS = [
  { vendor: 'Bloom Florals',    issue: 'Contract not yet signed',    event: 'Smith-Johnson Wedding', level: 'warning' as const },
  { vendor: 'Grand Estate AV',  issue: 'Setup time conflict flagged', event: 'TechCorp Summit',       level: 'error' as const },
];

export default function CoordinatorDashboard() {
  const { addToast, openTaskModal } = useAppStore();

  return (
    <div className="max-w-6xl mx-auto space-y-8">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-white">Coordinator Hub</h1>
          <p className="text-zinc-400 mt-1">Full event planning & vendor coordination. {MY_EVENTS.length} active events.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => addToast('Staff assignment panel opened.', 'info')}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 rounded-xl text-sm font-bold transition-all"
          >
            <UserPlus className="w-4 h-4" /> Add Staff
          </button>
          <Link href="/dashboard/events"
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20">
            <CalendarDays className="w-4 h-4" /> All Events
          </Link>
        </div>
      </div>

      {/* Vendor Alerts */}
      {VENDOR_ALERTS.length > 0 && (
        <div className="space-y-2">
          {VENDOR_ALERTS.map((alert, i) => (
            <motion.div key={i}
              initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}
              className={`flex items-center justify-between p-4 rounded-xl border ${
                alert.level === 'error'
                  ? 'bg-red-500/5 border-red-500/20'
                  : 'bg-amber-500/5 border-amber-500/20'
              }`}>
              <div className="flex items-center gap-3">
                <AlertTriangle className={`w-4 h-4 shrink-0 ${alert.level === 'error' ? 'text-red-400' : 'text-amber-400'}`} />
                <div>
                  <p className="text-sm font-bold text-white">{alert.vendor} — <span className="font-normal text-zinc-300">{alert.issue}</span></p>
                  <p className="text-[10px] text-zinc-500">{alert.event}</p>
                </div>
              </div>
              <button
                onClick={() => addToast(`Action taken on ${alert.vendor}.`, 'success')}
                className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 rounded-lg text-[10px] font-bold transition-all whitespace-nowrap">
                Resolve
              </button>
            </motion.div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Event Cards */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-sm font-bold text-zinc-400 uppercase tracking-widest">Your Events</h2>
          {MY_EVENTS.map((ev, i) => (
            <motion.div key={ev.id}
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.07 }}
              className="p-5 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm hover:border-indigo-500/30 transition-all group"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-white group-hover:text-indigo-300 transition-colors">{ev.name}</h3>
                  <p className="text-xs text-zinc-500 mt-0.5">{ev.date}</p>
                </div>
                <span className={`text-[10px] font-black uppercase px-2 py-1 rounded-lg border ${
                  ev.status === 'In Progress'
                    ? 'bg-green-500/10 border-green-500/20 text-green-400'
                    : 'bg-blue-500/10 border-blue-500/20 text-blue-400'
                }`}>{ev.status}</span>
              </div>

              <div className="flex items-center gap-4 mb-4 text-xs text-zinc-500">
                <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {ev.vendors} vendors</span>
                <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-amber-400" /> {ev.tasksOpen} open tasks</span>
              </div>

              <div className="flex gap-2">
                <Link href={`/dashboard/events/${ev.id}`}
                  className="flex-1 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 rounded-lg text-xs font-bold text-center transition-all">
                  Manage Event
                </Link>
                <Link href={`/dashboard/events/${ev.id}/timeline`}
                  className="flex items-center gap-1.5 px-3 py-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 rounded-lg text-xs font-bold transition-all">
                  <Radio className="w-3 h-3" /> Timeline
                </Link>
                <button
                  onClick={() => addToast('Vendor assignment panel opened.', 'info')}
                  className="flex items-center gap-1.5 px-3 py-2 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 text-purple-400 rounded-lg text-xs font-bold transition-all">
                  <UserPlus className="w-3 h-3" /> Assign
                </button>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Right Column */}
        <div className="space-y-5">

          {/* Open Tasks */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            className="p-5 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-400" /> Open Tasks
              </h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openTaskModal()}
                  className="flex items-center gap-1 text-[10px] font-bold text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  <Plus className="w-3 h-3" /> Add
                </button>
                <Link href="/dashboard/tasks" className="text-[10px] font-bold text-zinc-500 hover:text-zinc-400">View all</Link>
              </div>
            </div>
            <div className="space-y-2">
              {OPEN_TASKS.slice(0, 4).map(task => (
                <div key={task.id} className={`p-3 rounded-xl border transition-all ${
                  task.urgent ? 'border-amber-500/20 bg-amber-500/5' : 'border-white/5 bg-black/20'
                }`}>
                  <p className={`text-xs font-semibold ${task.urgent ? 'text-amber-200' : 'text-zinc-300'}`}>{task.label}</p>
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-[9px] text-zinc-600 truncate max-w-[140px]">{task.event}</p>
                    <span className={`text-[9px] font-bold ${task.urgent ? 'text-amber-400' : 'text-zinc-500'}`}>{task.due}</span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Event Staff Panel */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="p-5 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-400" /> Event Staff
              </h2>
              <button
                onClick={() => addToast('Add staff worker panel opened.', 'info')}
                className="flex items-center gap-1 text-[10px] font-bold text-purple-400 hover:text-purple-300 transition-colors">
                <Plus className="w-3 h-3" /> Add
              </button>
            </div>
            <div className="space-y-2">
              {STAFF_PENDING.map((s, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-black/30 border border-white/5 rounded-xl">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-xs font-black text-purple-300">
                      {s.name[0]}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">{s.name}</p>
                      <p className="text-[9px] text-zinc-500">{s.role}</p>
                    </div>
                  </div>
                  <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md border ${
                    s.type === 'recurring'
                      ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
                      : 'bg-zinc-500/10 border-zinc-500/20 text-zinc-400'
                  }`}>{s.type === 'recurring' ? 'Multi-use' : 'One-time'}</span>
                </div>
              ))}
            </div>
            <button
              onClick={() => addToast('Staff assignment modal opened.', 'info')}
              className="w-full mt-3 py-2 border border-dashed border-white/15 text-zinc-500 hover:text-zinc-300 hover:border-white/25 rounded-xl text-[10px] font-bold transition-all flex items-center justify-center gap-1">
              <UserPlus className="w-3 h-3" /> Add One-time or Recurring Staff
            </button>
          </motion.div>

          {/* Zynn Quick Assist */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
            className="p-5 border border-indigo-500/20 rounded-2xl bg-indigo-500/5 backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-3">
              <LogoIcon className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-bold text-indigo-300 uppercase tracking-widest">Zynn Assist</span>
            </div>
            <p className="text-[11px] text-zinc-400 mb-3">
              2 vendor gaps detected for Smith-Johnson. Zynn recommends reaching out to <span className="text-indigo-300 font-bold">Lumina Pro Audio</span> as backup AV.
            </p>
            <button
              onClick={() => addToast('Zynn drafted outreach email to Lumina Pro Audio.', 'success')}
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-black uppercase tracking-tight transition-all">
              Draft Vendor Outreach
            </button>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
