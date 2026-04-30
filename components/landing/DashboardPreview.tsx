'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion, useInView } from 'framer-motion';
import { useRef, useState, useEffect } from 'react';
import { LayoutDashboard, Calendar, MapPin, Users, DollarSign, Settings, BarChart3, ClipboardList, TrendingUp, MoreHorizontal, ChevronLeft, Search, Bell, LogOut } from 'lucide-react';

/* ── Animated counter ─────────────────────────────────────────────── */
function AnimatedNumber({ target, prefix = '', suffix = '', duration = 1.8 }: {
  target: number; prefix?: string; suffix?: string; duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let start = 0;
    const step = target / (duration * 60);
    const id = setInterval(() => {
      start += step;
      if (start >= target) { setVal(target); clearInterval(id); }
      else setVal(Math.floor(start));
    }, 1000 / 60);
    return () => clearInterval(id);
  }, [inView, target, duration]);

  return <span ref={ref}>{prefix}{val.toLocaleString()}{suffix}</span>;
}

/* ── Mini sparkline SVG ───────────────────────────────────────────── */
function Sparkline({ data, color, h = 32, w = 80 }: { data: number[]; color: string; h?: number; w?: number }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * (h - 4) - 2}`).join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full" preserveAspectRatio="none">
      <defs>
        <linearGradient id={`sg-${color}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polyline fill="none" stroke={color} strokeWidth="1.5" points={pts} strokeLinejoin="round" strokeLinecap="round" />
      <polygon fill={`url(#sg-${color})`} points={`0,${h} ${pts} ${w},${h}`} />
    </svg>
  );
}

/* ── Donut chart SVG ──────────────────────────────────────────────── */
function DonutChart({ segments }: { segments: { pct: number; color: string }[] }) {
  let offset = 0;
  const r = 28, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 80 80" className="w-full h-full">
      {segments.map((s, i) => {
        const dash = (s.pct / 100) * c;
        const gap = c - dash;
        const o = offset;
        offset += dash;
        return <circle key={i} cx="40" cy="40" r={r} fill="none" stroke={s.color} strokeWidth="8"
          strokeDasharray={`${dash} ${gap}`} strokeDashoffset={-o} strokeLinecap="round"
          style={{ transform: 'rotate(-90deg)', transformOrigin: '50% 50%' }} />;
      })}
    </svg>
  );
}

/* ── Sidebar nav items ────────────────────────────────────────────── */
const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', active: true },
  { icon: Calendar, label: 'Events' },
  { icon: MapPin, label: 'Venues' },
  { icon: Users, label: 'Attendees' },
  { icon: DollarSign, label: 'Finance' },
  { icon: BarChart3, label: 'Marketing' },
  { icon: ClipboardList, label: 'Tasks' },
  { icon: Settings, label: 'Settings' },
];

/* ── Metric cards data ────────────────────────────────────────────── */
const metricCards = [
  { label: 'Total Events', value: 342, color: '#818cf8', data: [10, 25, 18, 35, 28, 42, 38, 52, 45, 60] },
  { label: 'Active Registrations', value: 18450, color: '#34d399', data: [200, 340, 280, 420, 380, 500, 460, 580, 520, 640] },
  { label: 'Revenue', value: 1200000, prefix: '+$', suffix: '', color: '#a78bfa', data: [40, 55, 48, 70, 62, 85, 78, 95, 88, 105] },
];

/* ── Event cards data ─────────────────────────────────────────────── */
const events = [
  { name: 'Global Tech Summit 2024', date: 'Sep 15-17', regs: '5,200', status: 'ACTIVE', statusColor: 'bg-emerald-500', barColor: 'bg-emerald-400', barW: 'w-[85%]' },
  { name: 'Startup Pitch Night', date: 'Oct 01', regs: '150', status: 'PLANNING', statusColor: 'bg-blue-500', barColor: 'bg-blue-400', barW: 'w-[35%]' },
  { name: 'UX Design Workshop', date: 'Aug 10', regs: '450', status: 'COMPLETED', statusColor: 'bg-purple-500', barColor: 'bg-purple-400', barW: 'w-full' },
];

/* ── Task columns data ────────────────────────────────────────────── */
const taskCols = [
  { title: 'To Do', color: 'text-rose-400', border: 'border-rose-500/30', tasks: [{ t: 'Venues booked', p: 'High' }, { t: 'Speaker bios', p: 'Med' }] },
  { title: 'In Progress', color: 'text-amber-400', border: 'border-amber-500/30', tasks: [{ t: 'Sponsor outreach', p: 'High' }, { t: 'Website update', p: 'Med' }] },
  { title: 'Completed', color: 'text-emerald-400', border: 'border-emerald-500/30', tasks: [{ t: 'App development', p: 'High' }, { t: 'Schedule finalized', p: 'Low' }] },
];

/* ══════════════════════════════════════════════════════════════════ */
export default function DashboardPreview() {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, amount: 0.15 });

  return (
    <div ref={containerRef} className="w-full select-none pointer-events-none" style={{ fontSize: '11px' }}>
      <motion.div
        initial={{ opacity: 0 }}
        animate={isInView ? { opacity: 1 } : {}}
        transition={{ duration: 0.6 }}
        className="flex bg-[#0b0b10] rounded-b-xl overflow-hidden"
        style={{ minHeight: 420 }}
      >
        {/* ── Sidebar ───────────────────────────────────── */}
        <div className="hidden md:flex flex-col w-[140px] lg:w-[160px] border-r border-white/[0.06] bg-[#08080c] py-3 px-2 shrink-0">
          {/* Logo */}
          <div className="flex items-center gap-1.5 px-2 mb-4">
            <div className="w-5 h-5 rounded-md bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <LogoIcon className="w-2.5 h-2.5 text-white" />
            </div>
            <span className="font-bold text-white text-[10px] tracking-wide">ZYNTUNE</span>
            <ChevronLeft className="w-3 h-3 text-white/20 ml-auto" />
          </div>

          {/* Nav */}
          <nav className="flex-1 space-y-0.5">
            {navItems.map((item) => (
              <div key={item.label}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-lg transition-colors ${
                  item.active
                    ? 'bg-indigo-500/20 text-indigo-300'
                    : 'text-white/40 hover:text-white/60'
                }`}
              >
                <item.icon className="w-3 h-3 shrink-0" />
                <span className="text-[10px] font-medium truncate">{item.label}</span>
              </div>
            ))}
          </nav>

          {/* User */}
          <div className="mt-auto pt-3 border-t border-white/[0.06] px-2 space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-[7px] font-bold text-white">AR</div>
              <span className="text-[10px] font-medium text-white/60 truncate">Alex R.</span>
            </div>
            <div className="flex items-center gap-1.5 text-white/30 text-[9px]">
              <LogOut className="w-2.5 h-2.5" /><span>Logout</span>
            </div>
          </div>
        </div>

        {/* ── Main content ──────────────────────────────── */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Top bar */}
          <div className="flex items-center justify-between px-4 py-2 border-b border-white/[0.06]">
            <h2 className="text-[13px] font-bold text-white">Welcome back, Alex!</h2>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.06]">
                <Search className="w-2.5 h-2.5 text-white/20" />
                <span className="text-[9px] text-white/20">Search</span>
              </div>
              <div className="relative">
                <Bell className="w-3 h-3 text-white/30" />
                <div className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-rose-500" />
              </div>
            </div>
          </div>

          {/* Dashboard body */}
          <div className="flex-1 p-3 lg:p-4 space-y-3 overflow-hidden">
            {/* Section title */}
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-white/70">Analytics Overview</span>
            </div>

            {/* ── Metrics row ─────────────────── */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
              {metricCards.map((m, i) => (
                <motion.div key={m.label}
                  initial={{ opacity: 0, y: 10 }} animate={isInView ? { opacity: 1, y: 0 } : {}}
                  transition={{ delay: 0.3 + i * 0.1, duration: 0.5 }}
                  className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-2"
                >
                  <p className="text-[8px] text-white/40 mb-0.5">{m.label}</p>
                  <p className="text-[14px] font-bold text-white leading-tight">
                    {m.prefix || ''}<AnimatedNumber target={m.value} />{m.suffix || ''}
                  </p>
                  <div className="h-[24px] mt-1">
                    <Sparkline data={m.data} color={m.color} h={24} w={80} />
                  </div>
                </motion.div>
              ))}
              {/* Engagement + Ticket block */}
              <motion.div
                initial={{ opacity: 0, y: 10 }} animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ delay: 0.6, duration: 0.5 }}
                className="hidden lg:flex flex-col gap-1"
              >
                <div className="flex-1 rounded-lg border border-white/[0.06] bg-white/[0.02] p-2">
                  <p className="text-[8px] text-white/40">Engagement</p>
                  <p className="text-[14px] font-bold text-emerald-400">68%</p>
                </div>
                <div className="flex-1 rounded-lg border border-white/[0.06] bg-white/[0.02] p-2">
                  <p className="text-[8px] text-white/40">Ticket Sales</p>
                  <p className="text-[14px] font-bold text-white"><AnimatedNumber target={8320} /></p>
                </div>
              </motion.div>
            </div>

            {/* ── Middle row: Events + Financial ── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
              {/* Event cards */}
              <div className="lg:col-span-2 space-y-1.5">
                <span className="text-[10px] font-semibold text-white/60">Event Cards</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {events.map((ev, i) => (
                    <motion.div key={ev.name}
                      initial={{ opacity: 0, scale: 0.95 }} animate={isInView ? { opacity: 1, scale: 1 } : {}}
                      transition={{ delay: 0.5 + i * 0.1, duration: 0.4 }}
                      className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-2"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[8px] text-white/40">Status</span>
                        <span className={`text-[7px] font-bold px-1.5 py-0.5 rounded-full text-white ${ev.statusColor}`}>{ev.status}</span>
                      </div>
                      <p className="text-[10px] font-semibold text-white leading-tight mb-1">{ev.name}</p>
                      <div className="flex items-center gap-2 text-[8px] text-white/30 mb-1.5">
                        <span>📅 {ev.date}</span>
                        <span>{ev.regs} Reg</span>
                      </div>
                      <div className="h-1 rounded-full bg-white/[0.06] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }} animate={isInView ? { width: '100%' } : {}}
                          transition={{ delay: 0.8 + i * 0.1, duration: 0.8 }}
                          className={`h-full rounded-full ${ev.barColor} ${ev.barW}`}
                        />
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Financial summary */}
              <motion.div
                initial={{ opacity: 0, x: 10 }} animate={isInView ? { opacity: 1, x: 0 } : {}}
                transition={{ delay: 0.7, duration: 0.5 }}
                className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-2"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-semibold text-white/70">Financial Summary</span>
                  <MoreHorizontal className="w-3 h-3 text-white/20" />
                </div>
                <p className="text-[8px] text-white/40">Revenue Overview</p>
                <p className="text-[16px] font-bold text-white mb-0.5">$1,250,300</p>
                <div className="flex gap-3">
                  <div className="flex-1">
                    <p className="text-[7px] text-white/30">Net revenue</p>
                    <p className="text-[11px] font-bold text-white">$895K</p>
                    <p className="text-[7px] text-white/30 mt-1">Pending</p>
                    <p className="text-[11px] font-bold text-white">$355K</p>
                  </div>
                  <div className="w-[50px] h-[50px]">
                    <DonutChart segments={[
                      { pct: 45, color: '#a78bfa' },
                      { pct: 30, color: '#818cf8' },
                      { pct: 25, color: '#34d399' },
                    ]} />
                  </div>
                </div>
                <div className="flex gap-2 mt-1.5 text-[7px] text-white/40">
                  <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-purple-400" />Sponsorship</span>
                  <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />Tickets</span>
                  <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />Add-ons</span>
                </div>
              </motion.div>
            </div>

            {/* ── Task board ─────────────────────── */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-semibold text-white/60">Task Board</span>
              <div className="grid grid-cols-3 gap-2">
                {taskCols.map((col, ci) => (
                  <motion.div key={col.title}
                    initial={{ opacity: 0, y: 8 }} animate={isInView ? { opacity: 1, y: 0 } : {}}
                    transition={{ delay: 0.9 + ci * 0.1, duration: 0.4 }}
                    className={`rounded-lg border ${col.border} bg-white/[0.015] p-1.5`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className={`text-[9px] font-bold ${col.color}`}>{col.title}</span>
                      <MoreHorizontal className="w-2.5 h-2.5 text-white/15" />
                    </div>
                    {col.tasks.map((task) => (
                      <div key={task.t} className="mb-1 last:mb-0 p-1.5 rounded-md bg-white/[0.03] border border-white/[0.04]">
                        <p className="text-[9px] font-medium text-white/70">{task.t}</p>
                        <div className="flex items-center gap-2 mt-0.5 text-[7px] text-white/30">
                          <span className={task.p === 'High' ? 'text-rose-400' : task.p === 'Med' ? 'text-amber-400' : 'text-emerald-400'}>
                            {task.p}
                          </span>
                          <span>Assignee</span>
                          <span>Deadline</span>
                        </div>
                      </div>
                    ))}
                  </motion.div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </motion.div>
    </div>
  );
}
