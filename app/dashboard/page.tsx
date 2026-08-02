'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion, useInView } from 'framer-motion';
import {
  Calendar, DollarSign, Users, CheckCircle2, ArrowRight,
  Loader2, Plus, TrendingUp, AlertCircle,
} from 'lucide-react';
import { useState, useRef, useEffect, useCallback } from 'react';
import { useAppStore } from '@/lib/store';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useActivityFeed } from '@/hooks/useActivityFeed';
import dynamic from 'next/dynamic';

const NewEventModal = dynamic(() => import('@/components/events/NewEventModal'));
const ClientDashboard = dynamic(() => import('@/components/dashboard/ClientDashboard'));
const VendorDashboard = dynamic(() => import('@/components/dashboard/VendorDashboard'));
const DJDashboard = dynamic(() => import('@/components/dashboard/DJDashboard'));
const CoordinatorDashboard = dynamic(() => import('@/components/dashboard/CoordinatorDashboard'));
const PlannerWidget = dynamic(() => import('@/components/dashboard/PlannerWidget'), { ssr: false });
const SoloPlannerQuickStart = dynamic(() => import('@/components/dashboard/SoloPlannerQuickStart'), { ssr: false });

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

// ── Types for live data ───────────────────────────────────────────────────────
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

interface ActivityItem {
  id: string;
  description: string;
  time_ago: string;
  color: string;
}

// ── Fallback mock data (shown when DB tables not yet created) ─────────────────
const MOCK_METRICS: DashboardMetrics = {
  upcomingEvents: 12,
  totalRevenueYTD: 124500,
  activeVendors: 48,
  eventSparkline: [2, 4, 3, 5, 4, 6, 8, 10, 9, 12],
  revenueSparkline: [80, 90, 85, 95, 92, 105, 100, 115, 110, 124],
  vendorSparkline: [30, 32, 34, 33, 38, 40, 42, 45, 44, 48],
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

const MOCK_ACTIVITY: ActivityItem[] = [
  { id: '1', description: 'Invoice #1024 Paid by TechCorp', time_ago: '10 mins ago', color: 'bg-emerald-500' },
  { id: '2', description: 'New Vendor Proposal received', time_ago: '2 hours ago', color: 'bg-blue-500' },
  { id: '3', description: 'Client Portal Accessed', time_ago: '5 hours ago', color: 'bg-purple-500' },
];

// Active events shown at top of mastermind overview
const ACTIVE_EVENTS = [
  { id: '1', name: 'Smith-Johnson Wedding',  date: 'Oct 15',  daysOut: 151, status: 'In Progress', progress: 65 },
  { id: '2', name: 'TechCorp Annual Summit',  date: 'Nov 02',  daysOut: 169, status: 'Planning',    progress: 35 },
  { id: '3', name: 'Summer Vibes Festival',   date: 'Jul 20',  daysOut: 64,  status: 'In Progress', progress: 45 },
  { id: '4', name: 'Davis Anniversary Gala',  date: 'Sep 05',  daysOut: 111, status: 'Planning',    progress: 15 },
];

const EVENT_STATUS_STYLE: Record<string, string> = {
  'In Progress': 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  'Planning':    'text-blue-400 bg-blue-500/10 border-blue-500/20',
  'Day-Of':      'text-rose-400 bg-rose-500/10 border-rose-500/20 animate-pulse',
};

// ── Mastermind overview (full platform view) ──────────────────────────────────
function MastermindDashboard() {
  const { setActiveEventId, addToast, tasks = [] } = useAppStore();
  const router = useRouter();
  const [isInitializing, setIsInitializing] = useState<string | null>(null);
  const [initializedIds, setInitializedIds] = useState<Set<string>>(new Set());
  const [modalOpen, setModalOpen] = useState(false);

  const { items: activity } = useActivityFeed(6);

  // Live data state
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [leads, setLeads] = useState<ProspectLead[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [usingMockData, setUsingMockData] = useState(false);

  // ── Fetch dashboard data from Supabase ─────────────────────────────────────
  const fetchDashboardData = useCallback(async () => {
    try {
      const now = new Date();
      const yearStart = new Date(now.getFullYear(), 0, 1).toISOString();

      const [eventsRes, vendorsRes, prospectsRes] = await Promise.all([
        supabase
          .from('events')
          .select('id, name, client_name, client_email, deposit_amount, created_at, pipeline_stage, budget')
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

      // If we get data (no error or error is "relation doesn't exist"), use it
      if (!eventsRes.error && eventsRes.data) {
        const eventsData = eventsRes.data;
        const vendorCount = vendorsRes.count ?? 0;

        // Revenue: sum of confirmed deposits for current year
        const { data: revenueData } = await supabase
          .from('events')
          .select('deposit_amount')
          .eq('deposit_status', 'confirmed')
          .gte('created_at', yearStart);

        const totalRevenue = (revenueData ?? []).reduce((sum, e) => sum + (e.deposit_amount ?? 0), 0);

        setMetrics({
          upcomingEvents: eventsData.length,
          totalRevenueYTD: totalRevenue,
          activeVendors: vendorCount,
          eventSparkline: [2, 3, 5, 4, 6, eventsData.length > 5 ? eventsData.length - 4 : 2, eventsData.length > 3 ? eventsData.length - 2 : 3, eventsData.length],
          revenueSparkline: [80, 90, 85, 95, 92, 105, 100, Math.round(totalRevenue / 1500)],
          vendorSparkline: [30, 32, 34, 33, 38, 40, 42, vendorCount],
        });

        if (!prospectsRes.error && prospectsRes.data) {
          setLeads(prospectsRes.data.map((e) => ({
            ...e,
            initials: (e.client_name ?? 'XX').split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase(),
            estimated_value: e.budget ?? e.deposit_amount * 6,
          })));
        }

        setUsingMockData(false);
      } else {
        // Tables don't exist yet — use mock data gracefully
        setMetrics(MOCK_METRICS);
        setLeads(MOCK_LEADS);
        setUsingMockData(true);
      }
    } catch {
      setMetrics(MOCK_METRICS);
      setLeads(MOCK_LEADS);
      setUsingMockData(true);
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // ── Initialize a prospect event ─────────────────────────────────────────────
  const handleInitializeEvent = async (lead: ProspectLead) => {
    setIsInitializing(lead.id);
    try {
      if (!usingMockData) {
        await supabase
          .from('events')
          .update({ pipeline_stage: 'engaged', portal_created: true })
          .eq('id', lead.id);
      }
      await new Promise(resolve => setTimeout(resolve, 1500));
      setActiveEventId(lead.id);
      addToast(`${lead.name} initialized successfully!`, 'success');
      setInitializedIds(prev => new Set([...prev, lead.id]));
      setTimeout(() => router.push(`/dashboard/events/${lead.id}`), 2000);
    } catch {
      addToast('Failed to initialize event. Please try again.', 'error');
    } finally {
      setIsInitializing(null);
    }
  };

  const displayMetrics = metrics ?? MOCK_METRICS;
  const metricCards = [
    { label: 'Upcoming Events',   value: displayMetrics.upcomingEvents,   change: '+2 this week',      icon: Calendar,   color: '#60a5fa', bg: 'bg-blue-400/10',    data: displayMetrics.eventSparkline },
    { label: 'Total Revenue YTD', value: displayMetrics.totalRevenueYTD,  change: '+14% vs last year', icon: DollarSign, color: '#34d399', bg: 'bg-emerald-400/10', data: displayMetrics.revenueSparkline },
    { label: 'Active Vendors',    value: displayMetrics.activeVendors,    change: '3 pending approval',icon: Users,      color: '#c084fc', bg: 'bg-purple-400/10',  data: displayMetrics.vendorSparkline },
  ];

  const pendingTasks = (tasks || []).filter(t => t.status !== 'Done');

  return (
    <>
      <NewEventModal open={modalOpen} onClose={() => setModalOpen(false)} />

      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Mastermind</p>
            <h1 className="text-3xl font-black tracking-tight text-white">Command Center</h1>
            <p className="text-zinc-400 mt-1 text-sm">
              <span className="text-white font-bold">{ACTIVE_EVENTS.length} active events</span> across your portfolio.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {usingMockData && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-bold">
                <AlertCircle className="w-3.5 h-3.5" />
                Preview Data
              </div>
            )}
            <button
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20"
            >
              <Plus className="w-4 h-4" /> New Event
            </button>
          </div>
        </div>

        {/* Active Events Quick-Strip */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[11px] font-black text-zinc-500 uppercase tracking-widest">Active Events</h2>
            <Link href="/dashboard/events" className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {ACTIVE_EVENTS.map((ev, i) => (
              <motion.div
                key={ev.id}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              >
                <Link
                  href={`/dashboard/events/${ev.id}`}
                  className="group block p-4 border border-white/10 rounded-2xl bg-white/[0.03] hover:border-indigo-500/30 hover:bg-indigo-500/5 transition-all"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${EVENT_STATUS_STYLE[ev.status] ?? EVENT_STATUS_STYLE['Planning']}`}>
                      {ev.status}
                    </span>
                    <span className="text-[9px] text-zinc-600">{ev.daysOut}d</span>
                  </div>
                  <p className="text-xs font-bold text-white group-hover:text-indigo-300 transition-colors leading-tight mb-2">{ev.name}</p>
                  <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full" style={{ width: `${ev.progress}%` }} />
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-[9px] text-zinc-600">{ev.date}</span>
                    <span className="text-[9px] font-bold text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity">Open →</span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {metricCards.map((metric, i) => (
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
                    {dataLoading
                      ? <span className="inline-block w-16 h-8 bg-white/10 animate-pulse rounded" />
                      : <AnimatedNumber target={metric.value} />
                    }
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

            {/* iQue Tasks — from Zustand store */}
            <div className="p-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center">
                    <LogoIcon className="w-4 h-4 text-indigo-400" />
                  </div>
                  <h2 className="text-lg font-semibold text-white">iQue Generated Tasks</h2>
                </div>
                <button
                  onClick={() => router.push('/dashboard/tasks')}
                  className="text-sm text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1"
                >
                  View all <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-4">
                {pendingTasks.slice(0, 3).map((task) => (
                  <div key={task.id} className="group flex items-center justify-between p-4 rounded-xl border border-white/5 bg-black/20 hover:bg-white/5 transition-colors cursor-pointer">
                    <div className="flex items-center gap-4">
                      <button className="w-5 h-5 rounded-full border flex items-center justify-center border-zinc-600 group-hover:border-indigo-400">
                      </button>
                      <div>
                        <p className="font-medium text-zinc-200">{task.title}</p>
                        <p className="text-xs text-zinc-500 mt-1">Due {task.dueDate}</p>
                      </div>
                    </div>
                    {task.isAiGenerated && (
                      <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20">
                        <LogoIcon className="w-2.5 h-2.5 text-indigo-400" />
                        <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest">iQue</span>
                      </div>
                    )}
                  </div>
                ))}
                {pendingTasks.length === 0 && (
                  <div className="text-center py-8 text-zinc-600">
                    <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-500/50" />
                    <p className="text-sm">All tasks complete! 🎉</p>
                  </div>
                )}
              </div>
            </div>

            {/* Leads & Inquiries — live Supabase data */}
            <div className="p-6 rounded-2xl border border-purple-500/20 bg-purple-500/5 backdrop-blur-sm">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-purple-400" />
                  </div>
                  <h2 className="text-lg font-semibold text-white">Leads & Inquiries</h2>
                </div>
                {leads.length > 0 && (
                  <div className="px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-[10px] font-bold text-purple-400 uppercase tracking-widest">
                    {leads.length} New {leads.length === 1 ? 'Inquiry' : 'Inquiries'}
                  </div>
                )}
              </div>

              {dataLoading ? (
                <div className="space-y-3">
                  {[1,2].map(i => (
                    <div key={i} className="h-24 bg-white/5 animate-pulse rounded-xl" />
                  ))}
                </div>
              ) : leads.length === 0 ? (
                <div className="text-center py-8 text-zinc-600">
                  <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No pending prospects. All inquiries converted!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {leads.map((lead) => {
                    const isInit = isInitializing === lead.id;
                    const isDone = initializedIds.has(lead.id);
                    const hoursAgo = Math.round((Date.now() - new Date(lead.created_at).getTime()) / 3600000);
                    return (
                      <div key={lead.id} className="p-4 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition-all group">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm">
                              {lead.initials}
                            </div>
                            <div>
                              <h3 className="text-sm font-semibold text-white">{lead.name}</h3>
                              <p className="text-xs text-zinc-500">
                                Inquiry received {hoursAgo < 1 ? 'just now' : `${hoursAgo}h ago`}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold text-white">${lead.estimated_value.toLocaleString()}</p>
                            <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Est. Value</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 mt-3">
                          <button
                            onClick={() => handleInitializeEvent(lead)}
                            disabled={isInit || isDone}
                            className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-lg ${
                              isDone
                                ? 'bg-emerald-500 text-white'
                                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-500/20'
                            } disabled:opacity-70`}
                          >
                            {isInit ? <><Loader2 className="w-3 h-3 animate-spin" />Initializing...</>
                              : isDone ? <><CheckCircle2 className="w-3 h-3" />Event Active</>
                              : 'Initialize Event'}
                          </button>
                          {isDone && (
                            <Link
                              href={`/dashboard/events/${lead.id}`}
                              className="flex items-center gap-1.5 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white rounded-lg text-xs font-bold transition-all whitespace-nowrap"
                            >
                              Open Workspace <ArrowRight className="w-3 h-3" />
                            </Link>
                          )}
                        </div>
                        <div className="mt-3 pt-3 border-t border-white/5 flex items-start gap-2">
                          <LogoIcon className="w-3 h-3 text-purple-400 mt-0.5" />
                          <p className="text-[10px] text-zinc-400">
                            <span className="text-purple-400 font-bold">iQue Intelligence:</span>{' '}
                            Deposit of ${lead.deposit_amount.toLocaleString()} pending. Send deposit link to move to Engaged.
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="col-span-1">
            <div className="p-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm h-full">
              <h2 className="text-lg font-semibold text-white mb-6">Recent Activity</h2>
              <div className="relative pl-4 space-y-6 before:absolute before:inset-y-0 before:left-[11px] before:w-[2px] before:bg-white/10">
                {activity.map((item) => (
                  <div key={item.id} className="relative">
                    <div className={`absolute -left-6 w-3 h-3 rounded-full ${item.color} ring-4 ring-[#0a0a0a]`} />
                    <p className="text-sm font-medium text-white">{item.description}</p>
                    <p className="text-xs text-zinc-500 mt-1">{item.time_ago}</p>
                  </div>
                ))}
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
  const { role, liteMode } = useAppStore();

  // Solo planners get a focused quick-start experience instead of the full
  // agency dashboard. They can exit via the 'Switch to Full Mode' button.
  if (liteMode) return <SoloPlannerQuickStart />;

  if (role === 'Client')      return <ClientDashboard />;
  if (role === 'Vendor')      return <VendorDashboard />;
  if (role === 'DJ')          return <DJDashboard />;
  if (role === 'Coordinator') return <CoordinatorDashboard />;
  return <MastermindDashboard />;
}
