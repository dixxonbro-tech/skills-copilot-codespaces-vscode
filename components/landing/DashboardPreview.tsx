'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion, useInView } from 'framer-motion';
import { useRef, useState, useEffect } from 'react';
import { LayoutDashboard, Calendar, MapPin, Users, DollarSign, Settings, BarChart3, ClipboardList, MoreHorizontal, ChevronLeft, Search, Bell, LogOut } from 'lucide-react';

function AnimatedNumber({ target, prefix = '', suffix = '', duration = 1.4 }: {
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

function Sparkline({ data, color, h = 22, w = 80 }: { data: number[]; color: string; h?: number; w?: number }) {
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

function DonutChart({ segments }: { segments: { pct: number; color: string }[] }) {
  const r = 28, c = 2 * Math.PI * r;
  const circles = segments.reduce<{ dash: number; gap: number; offset: number; color: string }[]>((acc, s) => {
    const dash = (s.pct / 100) * c;
    const prevEnd = acc.length > 0 ? acc[acc.length - 1].offset + acc[acc.length - 1].dash : 0;
    acc.push({ dash, gap: c - dash, offset: prevEnd, color: s.color });
    return acc;
  }, []);
  return (
    <svg viewBox="0 0 80 80" className="w-full h-full">
      {circles.map((seg, i) => (
        <circle key={i} cx="40" cy="40" r={r} fill="none" stroke={seg.color} strokeWidth="8"
          strokeDasharray={`${seg.dash} ${seg.gap}`} strokeDashoffset={-seg.offset} strokeLinecap="round"
          style={{ transform: 'rotate(-90deg)', transformOrigin: '50% 50%' }} />
      ))}
    </svg>
  );
}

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

const metricCards = [
  { label: 'Total Events', value: 342, color: '#818cf8', data: [10, 25, 18, 35, 28, 42, 38, 52, 45, 60] },
  { label: 'Active Registrations', value: 18450, color: '#34d399', data: [200, 340, 280, 420, 380, 500, 460, 580, 520, 640] },
  { label: 'Revenue', value: 1200000, prefix: '+$', suffix: '', color: '#a78bfa', data: [40, 55, 48, 70, 62, 85, 78, 95, 88, 105] },
];

const events = [
  { name: 'Global Tech Summit 2024', date: 'Sep 15-17', regs: '5,200', status: 'ACTIVE', statusColor: 'bg-emerald-500', barColor: 'bg-emerald-400', barW: 'w-[85%]' },
  { name: 'Startup Pitch Night', date: 'Oct 01', regs: '150', status: 'PLANNING', statusColor: 'bg-indigo-500', barColor: 'bg-indigo-400', barW: 'w-[35%]' },
  { name: 'UX Design Workshop', date: 'Aug 10', regs: '450', status: 'COMPLETED', statusColor: 'bg-violet-500', barColor: 'bg-violet-400', barW: 'w-full' },
];

const taskCols = [
  { title: 'To Do', color: 'text-rose-400', border: 'border-rose-500/25', tasks: [{ t: 'Venues booked', p: 'High' }, { t: 'Speaker bios', p: 'Med' }] },
  { title: 'In Progress', color: 'text-amber-400', border: 'border-amber-500/25', tasks: [{ t: 'Sponsor outreach', p: 'High' }, { t: 'Website update', p: 'Med' }] },
  { title: 'Completed', color: 'text-emerald-400', border: 'border-emerald-500/25', tasks: [{ t: 'App development', p: 'High' }, { t: 'Schedule finalized', p: 'Low' }] },
];

export default function DashboardPreview() {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, amount: 0.15 });

  return (
    <div ref={containerRef} className="w-full select-none pointer-events-none" style={{ fontSize: '11px' }}>
      <motion.div
        initial={{ opacity: 0 }}
        animate={isInView ? { opacity: 1 } : {}}
        transition={{ duration: 0.5 }}
        className="flex bg-[#0b0b10] rounded-b-xl overflow-hidden"
      >
        {/* Sidebar */}
        <div className="hidden md:flex flex-col w-[136px] lg:w-[152px] border-r border-white/[0.06] bg-[#08080c] py-2.5 px-2 shrink-0">
          <div className="flex items-center gap-1.5 px-1.5 mb-3">
            <div className="w-5 h-5 rounded-md overflow-hidden bg-[#0d0d0f] ring-1 ring-indigo-500/50 flex items-center justify-center shrink-0">
              <LogoIcon className="w-full h-full object-cover" />
            </div>
            <span className="font-bold text-white text-[10px] tracking-tight">up<span className="underline decoration-1 underline-offset-2">Q</span>ue</span>
            <ChevronLeft className="w-3 h-3 text-white/20 ml-auto" />
          </div>

          <nav className="flex-1 space-y-0.5">
            {navItems.map((item) => (
              <div key={item.label}
                className={`flex items-center gap-2 px-2 py-1 rounded-lg ${
                  item.active
                    ? 'bg-indigo-500/20 text-indigo-300'
                    : 'text-white/40'
                }`}
              >
                <item.icon className="w-3 h-3 shrink-0" />
                <span className="text-[10px] font-medium truncate">{item.label}</span>
              </div>
            ))}
          </nav>

          <div className="mt-auto pt-2.5 border-t border-white/[0.06] px-1.5 space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-[7px] font-bold text-white">AR</div>
              <span className="text-[10px] font-medium text-white/60 truncate">Alex R.</span>
            </div>
            <div className="flex items-center gap-1.5 text-white/30 text-[9px]">
              <LogOut className="w-2.5 h-2.5" /><span>Logout</span>
            </div>
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Top bar */}
          <div className="flex items-center justify-between px-3 sm:px-4 py-2 border-b border-white/[0.06]">
            <div className="flex items-center gap-2">
              <div className="md:hidden w-4 h-4 rounded overflow-hidden bg-[#0d0d0f] ring-1 ring-indigo-500/50">
                <LogoIcon className="w-full h-full object-cover" />
              </div>
              <h2 className="text-[12px] sm:text-[13px] font-bold text-white">Welcome back, Alex!</h2>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.06]">
                <Search className="w-2.5 h-2.5 text-white/25" />
                <span className="text-[9px] text-white/25">Search</span>
              </div>
              <div className="relative">
                <Bell className="w-3 h-3 text-white/35" />
                <div className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-indigo-400" />
              </div>
            </div>
          </div>

          {/* Dashboard body */}
          <div className="flex-1 p-2.5 sm:p-3 lg:p-3.5 space-y-2.5 overflow-hidden text-left">
            {/* Metrics row */}
            <div className="grid grid-cols-3 lg:grid-cols-4 gap-2">
              {metricCards.map((m) => (
                <div key={m.label} className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-2">
                  <p className="text-[8px] text-white/40 truncate">{m.label}</p>
                  <p className="text-[12px] sm:text-[14px] font-bold text-white leading-tight">
                    {m.prefix || ''}<AnimatedNumber target={m.value} />{m.suffix || ''}
                  </p>
                  <div className="h-[18px] sm:h-[22px] mt-1">
                    <Sparkline data={m.data} color={m.color} h={22} w={80} />
                  </div>
                </div>
              ))}
              <div className="hidden lg:flex flex-col gap-1.5">
                <div className="flex-1 rounded-lg border border-white/[0.06] bg-white/[0.02] px-2 py-1.5 flex items-center justify-between">
                  <p className="text-[8px] text-white/40">Engagement</p>
                  <p className="text-[12px] font-bold text-emerald-400">68%</p>
                </div>
                <div className="flex-1 rounded-lg border border-white/[0.06] bg-white/[0.02] px-2 py-1.5 flex items-center justify-between">
                  <p className="text-[8px] text-white/40">Ticket Sales</p>
                  <p className="text-[12px] font-bold text-white"><AnimatedNumber target={8320} /></p>
                </div>
              </div>
            </div>

            {/* Middle row: Events + Financial */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="sm:col-span-2 grid grid-cols-3 gap-1.5 sm:gap-2">
                {events.map((ev) => (
                  <div key={ev.name} className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-2 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className={`text-[6.5px] sm:text-[7px] font-bold px-1.5 py-0.5 rounded-full text-white ${ev.statusColor}`}>{ev.status}</span>
                      </div>
                      <p className="text-[9px] sm:text-[10px] font-semibold text-white leading-tight line-clamp-2 mb-1">{ev.name}</p>
                      <p className="text-[7.5px] sm:text-[8px] text-white/35 mb-1.5">{ev.date} · {ev.regs}</p>
                    </div>
                    <div className="h-1 rounded-full bg-white/[0.06] overflow-hidden">
                      <div className={`h-full rounded-full ${ev.barColor} ${ev.barW}`} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-2">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-[9px] font-semibold text-white/70">Financial Summary</span>
                  <MoreHorizontal className="w-3 h-3 text-white/20" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[14px] font-bold text-white">$1,250,300</p>
                    <p className="text-[8px] text-white/40 mt-0.5">Net <span className="text-white font-semibold">$895K</span> · Pend <span className="text-white/70">$355K</span></p>
                  </div>
                  <div className="w-[42px] h-[42px] shrink-0">
                    <DonutChart segments={[
                      { pct: 45, color: '#a78bfa' },
                      { pct: 30, color: '#818cf8' },
                      { pct: 25, color: '#34d399' },
                    ]} />
                  </div>
                </div>
              </div>
            </div>

            {/* Task board — hidden on tiny phones to save vertical scroll, visible sm+ */}
            <div className="hidden sm:grid grid-cols-3 gap-2">
              {taskCols.map((col) => (
                <div key={col.title} className={`rounded-lg border ${col.border} bg-white/[0.015] p-1.5`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-[9px] font-bold ${col.color}`}>{col.title}</span>
                    <MoreHorizontal className="w-2.5 h-2.5 text-white/15" />
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {col.tasks.map((task) => (
                      <div key={task.t} className="p-1.5 rounded-md bg-white/[0.03] border border-white/[0.04]">
                        <p className="text-[8.5px] font-medium text-white/75 truncate">{task.t}</p>
                        <span className={`text-[7px] ${task.p === 'High' ? 'text-rose-400' : task.p === 'Med' ? 'text-amber-400' : 'text-emerald-400'}`}>
                          {task.p}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
