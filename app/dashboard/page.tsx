'use client';

import { motion, useInView } from 'framer-motion';
import {
  ArrowRight, Loader2, Plus, TrendingUp, AlertCircle,
  MoreHorizontal, CheckCircle2,
} from 'lucide-react';
import { useState, useRef, useEffect, useCallback } from 'react';
import { useAppStore } from '@/lib/store';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useActivityFeed } from '@/hooks/useActivityFeed';
import { isDemoModeClient } from '@/lib/demo-data';
import dynamic from 'next/dynamic';

const NewEventModal = dynamic(() => import('@/components/events/NewEventModal'));
const ClientDashboard = dynamic(() => import('@/components/dashboard/ClientDashboard'));
const VendorDashboard = dynamic(() => import('@/components/dashboard/VendorDashboard'));
const DJDashboard = dynamic(() => import('@/components/dashboard/DJDashboard'));
const CoordinatorDashboard = dynamic(() => import('@/components/dashboard/CoordinatorDashboard'));
const SoloPlannerQuickStart = dynamic(() => import('@/components/dashboard/SoloPlannerQuickStart'), { ssr: false });

/* ── Animated counter ─────────────────────────────────────────────── */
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

/* ── Mini sparkline SVG ───────────────────────────────────────────── */
function Sparkline({ data, color, h = 24, w = 80 }: { data: number[]; color: string; h?: number; w?: number }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * (h - 4) - 2}`).join(' ');
  const gradId = `sg-${color.replace('#', '')}`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full" preserveAspectRatio="none">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polyline fill="none" stroke={color} strokeWidth="1.5" points={pts} strokeLinejoin="round" strokeLinecap="round" />
      <polygon fill={`url(#${gradId})`} points={`0,${h} ${pts} ${w},${h}`} />
    </svg>
  );
}

/* ── Donut chart SVG (immutable calculation) ──────────────────────── */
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
        <circle
          key={i}
          cx="40"
          cy="40"
          r={r}
          fill="none"
          stroke={seg.color}
          strokeWidth="8"
          strokeDasharray={`${seg.dash} ${seg.gap}`}
          strokeDashoffset={-seg.offset}
          strokeLinecap="round"
          style={{ transform: 'rotate(-90deg)', transformOrigin: '50% 50%' }}
        />
      ))}
    </svg>
  );
}

interface DashboardMetrics {
  upcomingEvents: number;
  totalRevenueYTD: number;
  activeVendors: number;
  eventSparkline: number[];
  revenueSparkline: number[];
  vendorSparkline: number[];
}

interface ProspectLead {
  id: string;
  name: string;
  client_name: string;
  client_email: string;
  deposit_amount: number;
  created_at: string;
  pipeline_stage: string;
  initials: string;
  estimated_value: number;
}

const MOCK_METRICS: DashboardMetrics = {
  upcomingEvents: 342,
  totalRevenueYTD: 1200000,
  activeVendors: 18450,
  eventSparkline: [10, 25, 18, 35, 28, 42, 38, 52, 45, 60],
  revenueSparkline: [40, 55, 48, 70, 62, 85, 78, 95, 88, 105],
  vendorSparkline: [200, 340, 280, 420, 380, 500, 460, 580, 520, 640],
};

const MOCK_LEADS: ProspectLead[] = [
  {
    id: 'evt_mock_003',
    name: 'Robinson-Jones Wedding',
    client_name: 'Olivia Robinson',
    client_email: 'olivia@rjwedding.com',
    deposit_amount: 7500,
    created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    pipeline_stage: 'prospect',
    initials: 'OR',
    estimated_value: 55000,
  },
  {
    id: 'evt_mock_001',
    name: 'Davis Anniversary Gala',
    client_name: 'Michael Davis',
    client_email: 'michael@davis.com',
    deposit_amount: 2500,
    created_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    pipeline_stage: 'prospect',
    initials: 'MD',
    estimated_value: 15000,
  },
];

const ACTIVE_EVENTS = [
  { id: '1', name: 'Smith-Johnson Wedding',  date: 'Sep 15-17', regs: '5,200', status: 'ACTIVE',    statusColor: 'bg-emerald-500', barColor: 'bg-emerald-400', progress: 85 },
  { id: '2', name: 'TechCorp Annual Summit', date: 'Oct 01',    regs: '150',   status: 'PLANNING',  statusColor: 'bg-indigo-500',  barColor: 'bg-indigo-400',  progress: 35 },
  { id: '3', name: 'Summer Vibes Festival',  date: 'Aug 10',    regs: '450',   status: 'COMPLETED', statusColor: 'bg-violet-500',  barColor: 'bg-violet-400',  progress: 100 },
  { id: '4', name: 'Davis Anniversary Gala', date: 'Nov 05',    regs: '320',   status: 'ACTIVE',    statusColor: 'bg-emerald-500', barColor: 'bg-emerald-400', progress: 65 },
];

const FALLBACK_KANBAN = [
  {
    title: 'To Do',
    statusKey: 'Todo',
    color: 'text-rose-400',
    border: 'border-rose-500/25',
    fallbackTasks: [
      { id: 'ft-1', title: 'Venues booked & permits', priority: 'High', assignee: 'Sarah J.', due: 'Oct 12', ai: true },
      { id: 'ft-2', title: 'Speaker bios & cue cards', priority: 'Med', assignee: 'Alex R.', due: 'Oct 14', ai: false },
    ],
  },
  {
    title: 'In Progress',
    statusKey: 'In Progress',
    color: 'text-amber-400',
    border: 'border-amber-500/25',
    fallbackTasks: [
      { id: 'ft-3', title: 'Sponsor outreach & BEO', priority: 'High', assignee: 'Marcus L.', due: 'Today', ai: true },
      { id: 'ft-4', title: 'Client portal update', priority: 'Med', assignee: 'Alex R.', due: 'Tomorrow', ai: false },
    ],
  },
  {
    title: 'Completed',
    statusKey: 'Done',
    color: 'text-emerald-400',
    border: 'border-emerald-500/25',
    fallbackTasks: [
      { id: 'ft-5', title: 'Floor plan & AV rig lock', priority: 'High', assignee: 'Sarah J.', due: 'Done', ai: false },
      { id: 'ft-6', title: 'Schedule & ROS finalized', priority: 'Low', assignee: 'iQue AI', due: 'Done', ai: true },
    ],
  },
] as const;

function MastermindDashboard() {
  const { setActiveEventId, addToast, tasks = [], openTaskModal } = useAppStore();
  const router = useRouter();
  const [isInitializing, setIsInitializing] = useState<string | null>(null);
  const [initializedIds, setInitializedIds] = useState<Set<string>>(new Set());
  const [modalOpen, setModalOpen] = useState(false);
  const [bottomPanelTab, setBottomPanelTab] = useState<'leads' | 'activity'>('leads');

  const { items: activity } = useActivityFeed(5);

  const isDevBypass =
    process.env.NODE_ENV !== 'production' && process.env.NEXT_PUBLIC_DEV_BYPASS === 'true';

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [leads, setLeads] = useState<ProspectLead[]>(isDevBypass ? MOCK_LEADS : []);
  const [liveEvents, setLiveEvents] = useState<Array<{
    id: string;
    name: string;
    date: string;
    regs: string;
    status: string;
    statusColor: string;
    barColor: string;
    progress: number;
  }>>(isDevBypass ? [...ACTIVE_EVENTS] : []);
  const [dataLoading, setDataLoading] = useState(true);
  const [usingMockData, setUsingMockData] = useState(false);

  const fetchDashboardData = useCallback(async () => {
    const demoMode = isDevBypass || isDemoModeClient();
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session && demoMode) {
        setMetrics(MOCK_METRICS);
        setLeads(MOCK_LEADS);
        setLiveEvents([...ACTIVE_EVENTS]);
        setUsingMockData(true);
        return;
      }

      const now = new Date();
      const yearStart = new Date(now.getFullYear(), 0, 1).toISOString();

      const [eventsRes, vendorsRes, prospectsRes] = await Promise.all([
        supabase
          .from('events')
          .select('id, name, date, guest_count, progress, client_name, client_email, deposit_amount, created_at, pipeline_stage, budget')
          .gte('date', now.toISOString())
          .order('date', { ascending: true }),
        supabase
          .from('vendors')
          .select('id', { count: 'exact' })
          .eq('status', 'active'),
        supabase
          .from('events')
          .select('id, name, client_name, client_email, deposit_amount, created_at, pipeline_stage, budget')
          .eq('pipeline_stage', 'prospect')
          .order('created_at', { ascending: false })
          .limit(5),
      ]);

      if (!eventsRes.error && eventsRes.data && eventsRes.data.length > 0) {
        const eventsData = eventsRes.data;
        const vendorCount = vendorsRes.count ?? 0;
        const { data: revenueData } = await supabase
          .from('events')
          .select('deposit_amount')
          .eq('deposit_status', 'confirmed')
          .gte('created_at', yearStart);

        const totalRevenue = (revenueData ?? []).reduce((sum, e) => sum + Number(e.deposit_amount ?? 0), 0);

        setMetrics({
          upcomingEvents: eventsData.length,
          totalRevenueYTD: totalRevenue,
          activeVendors: vendorCount,
          eventSparkline: [0, 0, Math.max(0, eventsData.length)],
          revenueSparkline: [0, 0, totalRevenue > 0 ? 100 : 0],
          vendorSparkline: [0, 0, Math.max(0, vendorCount)],
        });

        setLiveEvents(
          eventsData.slice(0, 4).map((e) => {
            const stage = String(e.pipeline_stage || 'planning').toUpperCase();
            return {
              id: String(e.id),
              name: String(e.name || 'Untitled Event'),
              date: e.date ? new Date(String(e.date)).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'TBD',
              regs: String(e.guest_count ?? 0),
              status: stage,
              statusColor: stage === 'ACTIVE' || stage === 'DAY_OF' ? 'bg-emerald-500' : stage === 'COMPLETED' ? 'bg-violet-500' : 'bg-indigo-500',
              barColor: stage === 'ACTIVE' || stage === 'DAY_OF' ? 'bg-emerald-400' : stage === 'COMPLETED' ? 'bg-violet-400' : 'bg-indigo-400',
              progress: Number(e.progress ?? (stage === 'COMPLETED' ? 100 : stage === 'ACTIVE' ? 65 : 25)),
            };
          })
        );

        if (!prospectsRes.error && prospectsRes.data) {
          setLeads(prospectsRes.data.map((e) => ({
            ...e,
            initials: (e.client_name ?? 'XX').split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase(),
            estimated_value: Number(e.budget ?? (e.deposit_amount ?? 0) * 6),
          })));
        }
        setUsingMockData(false);
      } else if (demoMode) {
        setMetrics(MOCK_METRICS);
        setLeads(MOCK_LEADS);
        setLiveEvents([...ACTIVE_EVENTS]);
        setUsingMockData(true);
      } else {
        setMetrics({
          upcomingEvents: 0,
          totalRevenueYTD: 0,
          activeVendors: vendorsRes.count ?? 0,
          eventSparkline: [0, 0, 0],
          revenueSparkline: [0, 0, 0],
          vendorSparkline: [0, 0, vendorsRes.count ?? 0],
        });
        setLeads(
          (!prospectsRes.error && prospectsRes.data
            ? prospectsRes.data.map((e) => ({
                ...e,
                initials: (e.client_name ?? 'XX').split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase(),
                estimated_value: Number(e.budget ?? (e.deposit_amount ?? 0) * 6),
              }))
            : [])
        );
        setLiveEvents([]);
        setUsingMockData(false);
      }
    } catch {
      if (demoMode) {
        setMetrics(MOCK_METRICS);
        setLeads(MOCK_LEADS);
        setLiveEvents([...ACTIVE_EVENTS]);
        setUsingMockData(true);
      } else {
        setMetrics({
          upcomingEvents: 0,
          totalRevenueYTD: 0,
          activeVendors: 0,
          eventSparkline: [0, 0, 0],
          revenueSparkline: [0, 0, 0],
          vendorSparkline: [0, 0, 0],
        });
        setLeads([]);
        setLiveEvents([]);
        setUsingMockData(false);
      }
    } finally {
      setDataLoading(false);
    }
  }, [isDevBypass]);

  useEffect(() => {
    queueMicrotask(() => {
      void fetchDashboardData();
    });
  }, [fetchDashboardData]);

  const handleInitializeEvent = async (lead: ProspectLead) => {
    setIsInitializing(lead.id);
    try {
      if (!usingMockData) {
        await supabase
          .from('events')
          .update({ pipeline_stage: 'engaged', portal_created: true })
          .eq('id', lead.id);
      }
      await new Promise(resolve => setTimeout(resolve, 900));
      setActiveEventId(lead.id);
      addToast(`${lead.name} initialized successfully!`, 'success');
      setInitializedIds(prev => new Set([...prev, lead.id]));
      setTimeout(() => router.push(`/dashboard/events/${lead.id}`), 1200);
    } catch {
      addToast('Failed to initialize event.', 'error');
    } finally {
      setIsInitializing(null);
    }
  };

  const displayMetrics = metrics ?? MOCK_METRICS;
  const topMetricCards = [
    { label: 'Total Events',          value: displayMetrics.upcomingEvents,  prefix: '',   color: '#818cf8', data: displayMetrics.eventSparkline,   href: '/dashboard/events' },
    { label: 'Active Registrations',  value: displayMetrics.activeVendors,   prefix: '',   color: '#34d399', data: displayMetrics.vendorSparkline,  href: '/dashboard/vendors' },
    { label: 'Revenue',               value: displayMetrics.totalRevenueYTD, prefix: '+$', color: '#a78bfa', data: displayMetrics.revenueSparkline, href: '/dashboard/financials' },
  ];

  return (
    <>
      <NewEventModal open={modalOpen} onClose={() => setModalOpen(false)} />

      {/* Inclusive One-Page Command Center View — mirrors the landing page demo */}
      <div className="w-full space-y-3">
        {/* ── Compact Section Header Strip ────────────────────────────── */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h1 className="text-sm sm:text-base font-black text-white tracking-tight">Analytics Overview</h1>
            <span className="text-[10px] font-bold text-indigo-300 bg-indigo-500/12 border border-indigo-500/25 px-2 py-0.5 rounded-full">
              {ACTIVE_EVENTS.length} Active Events
            </span>
            {usingMockData && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] font-bold">
                <AlertCircle className="w-3 h-3" /> Preview Data
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => openTaskModal()}
              className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-200 text-xs font-bold flex items-center gap-1 transition-all"
            >
              <Plus className="w-3.5 h-3.5 text-indigo-400" /> Task
            </button>
            <button
              onClick={() => setModalOpen(true)}
              className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1 transition-all shadow-md shadow-indigo-500/20"
            >
              <Plus className="w-3.5 h-3.5" /> New Event
            </button>
          </div>
        </div>

        {/* ── ROW 1: 4-Column Metrics & Sparkline Strip (Landing Page Demo Layout) ─ */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {topMetricCards.map((m, i) => (
            <motion.div
              key={m.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: 0.35 }}
            >
              <Link
                href={m.href}
                className="block rounded-xl border border-white/[0.07] bg-[#0b0b10] hover:border-indigo-500/35 p-3 transition-all"
              >
                <p className="text-[11px] text-zinc-400 mb-0.5 truncate">{m.label}</p>
                <p className="text-lg sm:text-xl font-black text-white leading-tight">
                  {dataLoading ? (
                    <span className="inline-block w-16 h-5 bg-white/10 animate-pulse rounded" />
                  ) : (
                    <AnimatedNumber target={m.value} prefix={m.prefix} />
                  )}
                </p>
                <div className="h-[26px] mt-1.5">
                  <Sparkline data={m.data} color={m.color} h={26} w={90} />
                </div>
              </Link>
            </motion.div>
          ))}

          {/* Stacked Engagement + Ticket Sales Block (from Landing Page Demo) */}
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-2 col-span-2 lg:col-span-1">
            <Link
              href="/dashboard/analytics"
              className="rounded-xl border border-white/[0.07] bg-[#0b0b10] hover:border-emerald-500/30 px-3 py-2 flex items-center justify-between transition-all"
            >
              <div>
                <p className="text-[10.5px] text-zinc-400">Engagement</p>
                <p className="text-base sm:text-lg font-black text-emerald-400 leading-tight">68%</p>
              </div>
              <span className="text-[9.5px] font-bold text-emerald-400/80 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                +6.4%
              </span>
            </Link>
            <Link
              href="/dashboard/crm"
              className="rounded-xl border border-white/[0.07] bg-[#0b0b10] hover:border-indigo-500/30 px-3 py-2 flex items-center justify-between transition-all"
            >
              <div>
                <p className="text-[10.5px] text-zinc-400">Ticket Sales</p>
                <p className="text-base sm:text-lg font-black text-white leading-tight">
                  <AnimatedNumber target={8320} />
                </p>
              </div>
              <span className="text-[9.5px] font-bold text-indigo-300 bg-indigo-500/15 border border-indigo-500/25 px-1.5 py-0.5 rounded">
                {leads.length} Leads
              </span>
            </Link>
          </div>
        </div>

        {/* ── ROW 2: Middle Row — Event Cards (2/3) + Financial Summary Donut (1/3) ─ */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5 items-stretch">
          {/* Event Cards (2/3 width) */}
          <div className="lg:col-span-2 rounded-2xl border border-white/[0.07] bg-[#0b0b10] p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-white/80">Event Cards</span>
              <Link href="/dashboard/events" className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {liveEvents.length === 0 ? (
                <div className="col-span-2 sm:col-span-4 rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-zinc-400">
                  No upcoming events yet. Create your first event to start tracking pipeline progress.
                </div>
              ) : (
                liveEvents.map((ev) => (
                <Link
                  key={ev.id}
                  href={`/dashboard/events/${ev.id}`}
                  className="group rounded-xl border border-white/[0.07] bg-white/[0.02] hover:bg-white/[0.04] hover:border-indigo-500/35 p-2.5 flex flex-col justify-between transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <span className="text-[9.5px] text-zinc-500">Status</span>
                      <span className={`text-[8.5px] font-black px-1.5 py-0.5 rounded-full text-white ${ev.statusColor}`}>
                        {ev.status}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-white group-hover:text-indigo-300 leading-snug line-clamp-2 mb-1.5 transition-colors">
                      {ev.name}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[10px] text-zinc-400 mb-1.5">
                      <span>📅 {ev.date}</span>
                      <span>{ev.regs} Reg</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${ev.barColor} transition-all duration-700`}
                        style={{ width: `${ev.progress}%` }}
                      />
                    </div>
                  </div>
                </Link>
                ))
              )}
            </div>
          </div>

          {/* Financial Summary with Donut Chart (1/3 width — matches Landing Page Demo) */}
          <Link
            href="/dashboard/financials"
            className="rounded-2xl border border-white/[0.07] bg-[#0b0b10] hover:border-indigo-500/35 p-3 flex flex-col justify-between transition-all"
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold text-white/80">Financial Summary</span>
              <MoreHorizontal className="w-3.5 h-3.5 text-zinc-500" />
            </div>

            <div className="flex items-center justify-between gap-3 my-1">
              <div>
                <p className="text-[10px] text-zinc-400">Revenue Overview</p>
                <p className="text-lg sm:text-xl font-black text-white leading-tight">
                  ${(metrics?.totalRevenueYTD ?? 0).toLocaleString()}
                </p>
                <div className="grid grid-cols-2 gap-3 mt-2">
                  <div>
                    <p className="text-[9.5px] text-zinc-500">Confirmed</p>
                    <p className="text-xs font-bold text-white">${(metrics?.totalRevenueYTD ?? 0).toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-[9.5px] text-zinc-500">Leads</p>
                    <p className="text-xs font-bold text-zinc-300">{leads.length}</p>
                  </div>
                </div>
              </div>

              <div className="w-16 h-16 shrink-0">
                <DonutChart
                  segments={[
                    { pct: 45, color: '#a78bfa' },
                    { pct: 30, color: '#818cf8' },
                    { pct: 25, color: '#34d399' },
                  ]}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2 border-t border-white/[0.05] text-[10px] text-zinc-400">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-purple-400" />Sponsorship</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-indigo-400" />Tickets</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400" />Add-ons</span>
            </div>
          </Link>
        </div>

        {/* ── ROW 3: Bottom Row — 3-Column Task Board (2/3) + Leads & Activity (1/3) ─ */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5 items-stretch">
          {/* 3-Column Task Board (2/3 width — exact match to Landing Page Demo) */}
          <div className="lg:col-span-2 rounded-2xl border border-white/[0.07] bg-[#0b0b10] p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-white/80 flex items-center gap-1.5">
                Task Board
                <span className="text-[10px] text-indigo-400 font-normal">· iQue Synced</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openTaskModal()}
                  className="text-[10.5px] font-bold text-indigo-400 hover:text-indigo-300"
                >
                  + Add
                </button>
                <Link href="/dashboard/tasks" className="text-[10.5px] font-bold text-zinc-400 hover:text-white flex items-center gap-0.5">
                  All Tasks <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {FALLBACK_KANBAN.map((col) => {
                const storeTasks = (tasks || []).filter(t => t.status === col.statusKey).slice(0, 2);
                const itemsToRender =
                  storeTasks.length > 0
                    ? storeTasks.map(t => ({
                        id: t.id,
                        title: t.title,
                        priority: t.priority ?? 'High',
                        assignee: 'Team',
                        due: t.dueDate ?? 'Soon',
                        ai: Boolean(t.isAiGenerated),
                      }))
                    : isDevBypass
                      ? col.fallbackTasks
                      : [];

                return (
                  <div
                    key={col.title}
                    className={`rounded-xl border ${col.border} bg-white/[0.015] p-2.5 flex flex-col justify-between`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-[11px] font-bold ${col.color}`}>{col.title}</span>
                      <MoreHorizontal className="w-3 h-3 text-zinc-600" />
                    </div>
                    <div className="space-y-1.5">
                      {itemsToRender.map((task) => (
                        <Link
                          key={task.id}
                          href="/dashboard/tasks"
                          className="block p-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.05] transition-colors"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-[11px] font-semibold text-zinc-200 truncate">{task.title}</p>
                            {task.ai && (
                              <span className="text-[8px] font-black text-indigo-300 bg-indigo-500/15 px-1 py-0.5 rounded uppercase shrink-0">
                                iQue
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-between mt-1 text-[9.5px] text-zinc-500">
                            <span
                              className={`font-bold ${
                                task.priority === 'High'
                                  ? 'text-rose-400'
                                  : task.priority === 'Med' || task.priority === 'Medium'
                                    ? 'text-amber-400'
                                    : 'text-emerald-400'
                              }`}
                            >
                              {task.priority}
                            </span>
                            <span>{task.assignee}</span>
                            <span>{task.due}</span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right 1/3: Compact Tabbed Leads & Live Activity Panel */}
          <div className="rounded-2xl border border-white/[0.07] bg-[#0b0b10] p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1 bg-white/[0.03] border border-white/10 p-0.5 rounded-lg">
                <button
                  onClick={() => setBottomPanelTab('leads')}
                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold transition-all ${
                    bottomPanelTab === 'leads' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Inquiries ({leads.length})
                </button>
                <button
                  onClick={() => setBottomPanelTab('activity')}
                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold transition-all ${
                    bottomPanelTab === 'activity' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Activity ({activity.length})
                </button>
              </div>
              <Link href="/dashboard/crm" className="text-[10.5px] font-bold text-indigo-400 hover:text-indigo-300">
                CRM →
              </Link>
            </div>

            {bottomPanelTab === 'leads' ? (
              <div className="space-y-1.5 flex-1">
                {leads.slice(0, 2).map((lead) => {
                  const isInit = isInitializing === lead.id;
                  const isDone = initializedIds.has(lead.id);
                  return (
                    <div
                      key={lead.id}
                      className="p-2 rounded-xl border border-white/[0.07] bg-white/[0.02] flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-[10px] shrink-0">
                          {lead.initials}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{lead.name}</p>
                          <p className="text-[10px] text-zinc-400">
                            ${lead.estimated_value.toLocaleString()} · Dep ${lead.deposit_amount.toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleInitializeEvent(lead)}
                        disabled={isInit || isDone}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold shrink-0 flex items-center gap-1 transition-all ${
                          isDone
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                        }`}
                      >
                        {isInit ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : isDone ? (
                          <><CheckCircle2 className="w-3 h-3" /> Active</>
                        ) : (
                          'Initialize'
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-1.5 flex-1">
                {activity.slice(0, 3).map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-2 h-2 rounded-full ${item.color} shrink-0`} />
                      <span className="text-[11px] text-zinc-200 truncate">{item.description}</span>
                    </div>
                    <span className="text-[9.5px] text-zinc-500 shrink-0">{item.time_ago}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-2 pt-2 border-t border-white/[0.05] flex items-center gap-1.5 text-[10px] text-zinc-400">
              <TrendingUp className="w-3 h-3 text-purple-400 shrink-0" />
              <span className="truncate">
                <strong className="text-purple-300">iQue:</strong> Send deposit link to convert pending prospects.
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default function DashboardOverview() {
  const { role, liteMode } = useAppStore();

  if (liteMode) return <SoloPlannerQuickStart />;
  if (role === 'Client')      return <ClientDashboard />;
  if (role === 'Vendor')      return <VendorDashboard />;
  if (role === 'DJ')          return <DJDashboard />;
  if (role === 'Coordinator') return <CoordinatorDashboard />;
  return <MastermindDashboard />;
}
