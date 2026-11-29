'use client';

import {
  CalendarDays, Clock, Radio, AlertTriangle,
  UserPlus, Zap, LayoutDashboard,
} from 'lucide-react';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';

const MY_EVENTS = [
  { id: '1', name: 'Smith-Johnson Wedding',  date: 'Oct 15, 2026', daysOut: 151, status: 'In Progress', vendors: 4, tasksOpen: 3, progress: 65 },
  { id: '2', name: 'TechCorp Annual Summit', date: 'Nov 02, 2026', daysOut: 169, status: 'Planning',    vendors: 6, tasksOpen: 8, progress: 35 },
  { id: '4', name: 'Davis Anniversary Gala', date: 'Sep 05, 2026', daysOut: 111, status: 'Planning',    vendors: 2, tasksOpen: 5, progress: 15 },
];

const STATUS_STYLE: Record<string, string> = {
  'In Progress': 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  'Planning':    'text-blue-400 bg-blue-500/10 border-blue-500/20',
  'Confirmed':   'text-violet-400 bg-violet-500/10 border-violet-500/20',
  'Day-Of':      'text-rose-400 bg-rose-500/10 border-rose-500/20 animate-pulse',
};

const URGENT_TASKS = [
  { id: 1, label: 'Confirm floor plan layout with Grand Estate',  eventId: '1', event: 'Smith-Johnson Wedding', due: 'Today',    urgent: true  },
  { id: 2, label: 'Assign lead coordinator for TechCorp load-in', eventId: '2', event: 'TechCorp Summit',       due: 'Tomorrow', urgent: true  },
  { id: 3, label: 'Send vendor arrival schedule to all parties',  eventId: '1', event: 'Smith-Johnson Wedding', due: 'Oct 10',   urgent: false },
  { id: 4, label: 'Review catering headcount with Elite NY',      eventId: '1', event: 'Smith-Johnson Wedding', due: 'Oct 11',   urgent: false },
];

const VENDOR_ALERTS = [
  { vendor: 'Bloom Florals',   issue: 'Contract not yet signed',     eventId: '1', event: 'Smith-Johnson Wedding', level: 'warning' as const },
  { vendor: 'Grand Estate AV', issue: 'Setup time conflict flagged', eventId: '2', event: 'TechCorp Summit',       level: 'error'   as const },
];

export default function CoordinatorDashboard() {
  const { addToast, openTaskModal } = useAppStore();

  return (
    <div className="w-full space-y-3">
      {/* Compact Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-base sm:text-lg font-black text-white leading-tight">Coordinator Command Hub</h1>
          <p className="text-xs text-zinc-400">
            <span className="text-white font-bold">{MY_EVENTS.length} active events</span> ·{' '}
            <span className="text-amber-400 font-bold">{URGENT_TASKS.filter(t => t.urgent).length} urgent tasks</span> today
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => addToast('Staff assignment panel opened.', 'info')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 rounded-xl text-xs font-bold transition-all"
          >
            <UserPlus className="w-3.5 h-3.5" /> Add Staff
          </button>
          <Link
            href="/dashboard/events"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all"
          >
            <CalendarDays className="w-3.5 h-3.5" /> All Events
          </Link>
        </div>
      </div>

      {/* Compact 2-Column Alerts Strip */}
      {VENDOR_ALERTS.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {VENDOR_ALERTS.map((alert, i) => (
            <div
              key={i}
              className={`flex items-center justify-between px-3.5 py-2 rounded-xl border ${
                alert.level === 'error' ? 'bg-red-500/5 border-red-500/20' : 'bg-amber-500/5 border-amber-500/20'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <AlertTriangle className={`w-3.5 h-3.5 shrink-0 ${alert.level === 'error' ? 'text-red-400' : 'text-amber-400'}`} />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">
                    {alert.vendor} — <span className="font-normal text-zinc-300">{alert.issue}</span>
                  </p>
                  <Link href={`/dashboard/events/${alert.eventId}/vendors`} className="text-[10px] text-zinc-500 hover:text-indigo-400">
                    {alert.event} · View vendors →
                  </Link>
                </div>
              </div>
              <button
                onClick={() => addToast(`Action taken on ${alert.vendor}.`, 'success')}
                className="px-2.5 py-1 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 rounded-lg text-[10px] font-bold shrink-0"
              >
                Resolve
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Main Landscape Grid — fits one desktop screen */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-start">
        {/* Events Grid (2/3 width) */}
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {MY_EVENTS.map((ev) => (
            <div
              key={ev.id}
              className="p-3.5 border border-white/10 rounded-2xl bg-[#0b0b10] hover:border-indigo-500/30 transition-all flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${STATUS_STYLE[ev.status] ?? STATUS_STYLE['Planning']}`}>
                    {ev.status}
                  </span>
                  <span className="text-[10px] text-zinc-500">{ev.daysOut}d</span>
                </div>
                <h3 className="text-xs font-bold text-white leading-snug mb-1">{ev.name}</h3>
                <p className="text-[10px] text-zinc-500 mb-2">{ev.date}</p>
                <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden mb-2">
                  <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full" style={{ width: `${ev.progress}%` }} />
                </div>
                <div className="flex items-center justify-between text-[10px] text-zinc-400">
                  <span>{ev.vendors} vendors</span>
                  <span>{ev.tasksOpen} open tasks</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 pt-2 border-t border-white/5">
                <Link
                  href={`/dashboard/events/${ev.id}`}
                  className="flex-1 py-1.5 px-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10.5px] font-bold flex items-center justify-center gap-1"
                >
                  <LayoutDashboard className="w-3 h-3" /> Open
                </Link>
                <Link
                  href={`/dashboard/events/${ev.id}/timeline`}
                  className="py-1.5 px-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 rounded-lg text-[10.5px] font-bold flex items-center gap-1"
                >
                  <Radio className="w-3 h-3" /> Live
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Right Column: Tasks + Quick Jump + iQue Assist */}
        <div className="space-y-2.5">
          <div className="p-3.5 border border-white/10 rounded-2xl bg-[#0b0b10]">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xs font-bold text-white flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-indigo-400" /> Priority Tasks
              </h2>
              <div className="flex items-center gap-2">
                <button onClick={() => openTaskModal()} className="text-[10px] font-bold text-indigo-400">+ Add</button>
                <Link href="/dashboard/tasks" className="text-[10px] font-bold text-zinc-500 hover:text-white">All →</Link>
              </div>
            </div>
            <div className="space-y-1.5">
              {URGENT_TASKS.map(task => (
                <Link
                  key={task.id}
                  href={`/dashboard/events/${task.eventId}/tasks`}
                  className={`block px-2.5 py-1.5 rounded-lg border text-xs ${
                    task.urgent ? 'border-amber-500/25 bg-amber-500/5 text-amber-100' : 'border-white/5 bg-white/[0.02] text-zinc-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium truncate">{task.label}</span>
                    <span className={`text-[9.5px] font-bold shrink-0 ${task.urgent ? 'text-amber-400' : 'text-zinc-500'}`}>{task.due}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="p-3 border border-indigo-500/20 rounded-2xl bg-indigo-500/5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-1.5">
                <Zap className="w-3 h-3" /> iQue Assist
              </p>
              <p className="text-[11px] text-zinc-300 truncate mt-0.5">
                2 vendor gaps detected — backup AV ready: Lumina Pro
              </p>
            </div>
            <button
              onClick={() => addToast('iQue drafted outreach email to Lumina Pro Audio.', 'success')}
              className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold shrink-0"
            >
              Draft Outreach
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
