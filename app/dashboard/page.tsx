'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion, useInView } from 'framer-motion';
import { Calendar, DollarSign, Users, CheckCircle2, ArrowRight, Loader2, Plus } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useAppStore } from '@/lib/store';
import { useRouter } from 'next/navigation';
import NewEventModal from '@/components/events/NewEventModal';
import ClientDashboard from '@/components/dashboard/ClientDashboard';
import VendorDashboard from '@/components/dashboard/VendorDashboard';
import DJDashboard from '@/components/dashboard/DJDashboard';
import CoordinatorDashboard from '@/components/dashboard/CoordinatorDashboard';
import PlannerWidget from '@/components/dashboard/PlannerWidget';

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
        <linearGradient id={`sg-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polyline fill="none" stroke={color} strokeWidth="1.5" points={pts} strokeLinejoin="round" strokeLinecap="round" />
      <polygon fill={`url(#sg-${color.replace('#', '')})`} points={`0,${h} ${pts} ${w},${h}`} />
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

const metrics = [
  { label: 'Upcoming Events',  value: 12,      change: '+2 this week',      icon: Calendar,    color: '#60a5fa', bg: 'bg-blue-400/10',    data: [2, 4, 3, 5, 4, 6, 8, 10, 9, 12] },
  { label: 'Total Revenue YTD',value: 124500,  change: '+14% vs last year', icon: DollarSign,  color: '#34d399', bg: 'bg-emerald-400/10', data: [80, 90, 85, 95, 92, 105, 100, 115, 110, 124] },
  { label: 'Active Vendors',   value: 48,      change: '3 pending approval',icon: Users,       color: '#c084fc', bg: 'bg-purple-400/10',  data: [30, 32, 34, 33, 38, 40, 42, 45, 44, 48] },
];

const generatedTasks = [
  { id: 1, title: 'Finalize catering menu for Smith Wedding',    due: 'Today',    status: 'Pending'   },
  { id: 2, title: 'Send invoice to TechCorp for Annual Retreat', due: 'Tomorrow', status: 'Pending'   },
  { id: 3, title: 'Confirm AV setup with Vendor #42',            due: 'In 2 days',status: 'Completed' },
];

// ── Mastermind overview (full platform view) ──────────────────────────────────
function MastermindDashboard() {
  const { setActiveEventId, addToast } = useAppStore();
  const router = useRouter();
  const [isInitializing, setIsInitializing] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const handleInitializeEvent = async () => {
    setIsInitializing(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    setActiveEventId('event_robinson_jones_2026');
    addToast('Robinson-Jones Wedding initialized successfully!', 'success');
    setIsInitializing(false);
    setHasInitialized(true);
    setTimeout(() => router.push('/dashboard/events/event_robinson_jones_2026'), 2000);
  };

  return (
    <>
      <NewEventModal open={modalOpen} onClose={() => setModalOpen(false)} />

      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">Dashboard Overview</h1>
            <p className="text-zinc-400 mt-1">Here is what's happening with your events today.</p>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20"
          >
            <Plus className="w-4 h-4" /> New Event
          </button>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {metrics.map((metric, i) => (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
              className="p-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-zinc-400">{metric.label}</p>
                  <p className="mt-2 text-3xl font-semibold text-white">
                    {metric.label === 'Total Revenue YTD' && '$'}
                    <AnimatedNumber target={metric.value} />
                  </p>
                </div>
                <div className={`p-3 rounded-xl ${metric.bg}`}>
                  <metric.icon className="w-5 h-5" style={{ color: metric.color }} />
                </div>
              </div>
              <div className="h-[40px] mt-4 mb-2">
                <Sparkline data={metric.data} color={metric.color} h={40} w={200} />
              </div>
              <p className="mt-2 text-xs font-medium text-zinc-500">{metric.change}</p>
            </motion.div>
          ))}
        </div>

        {/* Planner Widget */}
        <PlannerWidget />

        {/* Main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="col-span-1 lg:col-span-2 space-y-8">

            {/* Zynn Tasks */}
            <div className="p-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center">
                    <LogoIcon className="w-4 h-4 text-indigo-400" />
                  </div>
                  <h2 className="text-lg font-semibold text-white">Zynn Generated Tasks</h2>
                </div>
                <button className="text-sm text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1">
                  View all <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-4">
                {generatedTasks.map((task) => (
                  <div key={task.id} className="group flex items-center justify-between p-4 rounded-xl border border-white/5 bg-black/20 hover:bg-white/5 transition-colors cursor-pointer">
                    <div className="flex items-center gap-4">
                      <button className={`w-5 h-5 rounded-full border flex items-center justify-center ${task.status === 'Completed' ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400' : 'border-zinc-600 group-hover:border-indigo-400'}`}>
                        {task.status === 'Completed' && <CheckCircle2 className="w-3 h-3" />}
                      </button>
                      <div>
                        <p className={`font-medium ${task.status === 'Completed' ? 'text-zinc-500 line-through' : 'text-zinc-200'}`}>
                          {task.title}
                        </p>
                        <p className="text-xs text-zinc-500 mt-1">Due {task.due}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Leads */}
            <div className="p-6 rounded-2xl border border-purple-500/20 bg-purple-500/5 backdrop-blur-sm">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                    <Users className="w-4 h-4 text-purple-400" />
                  </div>
                  <h2 className="text-lg font-semibold text-white">Leads & Inquiries</h2>
                </div>
                <div className="px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-[10px] font-bold text-purple-400 uppercase tracking-widest">
                  3 New Inquiries
                </div>
              </div>
              <div className="p-4 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition-all group">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold">RJ</div>
                    <div>
                      <h3 className="text-sm font-semibold text-white">Robinson-Jones Wedding</h3>
                      <p className="text-xs text-zinc-500">Inquiry received 2 hours ago</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-white">$4,500.00</p>
                    <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Est. Value</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 mt-4">
                  <button
                    onClick={handleInitializeEvent}
                    disabled={isInitializing || hasInitialized}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-lg ${
                      hasInitialized ? 'bg-emerald-500 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-500/20'
                    } disabled:opacity-70`}
                  >
                    {isInitializing ? <><Loader2 className="w-3 h-3 animate-spin" />Initializing...</>
                      : hasInitialized ? <><CheckCircle2 className="w-3 h-3" />Event Active</>
                      : 'Initialize Event'}
                  </button>
                  <button
                    onClick={() => setModalOpen(true)}
                    className="flex-1 py-2 bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10 rounded-lg text-xs font-bold transition-colors"
                  >
                    Create New Event
                  </button>
                </div>
                <div className="mt-4 pt-4 border-t border-white/5 flex items-start gap-2">
                  <LogoIcon className="w-3 h-3 text-purple-400 mt-0.5" />
                  <p className="text-[10px] text-zinc-400">
                    <span className="text-purple-400 font-bold">Zynn Intelligence:</span> Customer has viewed the quote 3 times. High likelihood of conversion if initialized today.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="col-span-1">
            <div className="p-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm h-full">
              <h2 className="text-lg font-semibold text-white mb-6">Recent Activity</h2>
              <div className="relative pl-4 space-y-6 before:absolute before:inset-y-0 before:left-[11px] before:w-[2px] before:bg-white/10">
                <div className="relative">
                  <div className="absolute -left-6 w-3 h-3 rounded-full bg-emerald-500 ring-4 ring-[#0a0a0a]" />
                  <p className="text-sm font-medium text-white">Invoice #1024 Paid</p>
                  <p className="text-xs text-zinc-500 mt-1">10 mins ago</p>
                </div>
                <div className="relative">
                  <div className="absolute -left-6 w-3 h-3 rounded-full bg-blue-500 ring-4 ring-[#0a0a0a]" />
                  <p className="text-sm font-medium text-white">New Vendor Proposal</p>
                  <p className="text-xs text-zinc-500 mt-1">2 hours ago</p>
                </div>
                <div className="relative">
                  <div className="absolute -left-6 w-3 h-3 rounded-full bg-purple-500 ring-4 ring-[#0a0a0a]" />
                  <p className="text-sm font-medium text-white">Client Portal Accessed</p>
                  <p className="text-xs text-zinc-500 mt-1">5 hours ago</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Root export — renders per-role ────────────────────────────────────────────
export default function DashboardOverview() {
  const { role } = useAppStore();

  if (role === 'Client')      return <ClientDashboard />;
  if (role === 'Vendor')      return <VendorDashboard />;
  if (role === 'DJ')          return <DJDashboard />;
  if (role === 'Coordinator') return <CoordinatorDashboard />;
  return <MastermindDashboard />;
}
