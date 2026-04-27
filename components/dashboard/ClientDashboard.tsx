'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock, Calendar, CheckCircle2, ArrowRight, Sparkles,
  MessageSquare, HelpCircle, Users, Globe, DollarSign,
  CreditCard, Receipt, TrendingUp, FileText, PieChart,
  ChevronRight, Bell, Shield, Wallet, ArrowDownRight,
  BarChart3, Eye, Download
} from 'lucide-react';
import Link from 'next/link';

// ── Client Portal Dashboard — Complete Event Account & Financial Journey ──────
// Clients land here to manage their entire event lifecycle:
// budget tracking, payment schedule, service breakdown, approvals, and comms.

type ClientView = 'account' | 'budget' | 'schedule';

const MY_EVENT = {
  name: 'Smith-Johnson Wedding',
  date: 'October 15, 2026',
  venue: 'The Grand Estate, New York',
  coordinator: 'Alex Rivera',
  daysUntil: 177,
  packageName: 'Premium Production Package',
  guestCount: 150,
};

const BUDGET_SUMMARY = {
  totalPackage: 45000,
  paid: 7250,
  upcoming: 4800,
  remaining: 32950,
};

const SERVICE_LINES = [
  { name: 'Event Coordination', amount: 8500, status: 'active' as const, icon: Users },
  { name: 'Venue & Décor', amount: 12500, status: 'active' as const, icon: Globe },
  { name: 'Catering Services', amount: 9600, status: 'pending' as const, icon: Receipt },
  { name: 'DJ & Entertainment', amount: 6400, status: 'active' as const, icon: Sparkles },
  { name: 'Photography & Video', amount: 5500, status: 'pending' as const, icon: Eye },
  { name: 'Floral Design', amount: 2500, status: 'active' as const, icon: PieChart },
];

const PAYMENT_SCHEDULE = [
  { id: 'PMT-001', label: 'Coordination Deposit', amount: 2250, date: 'Apr 1', status: 'paid' as const },
  { id: 'PMT-002', label: 'Venue Reservation', amount: 5000, date: 'Apr 15', status: 'paid' as const },
  { id: 'PMT-003', label: 'Catering Deposit (50%)', amount: 4800, date: 'Sep 15', status: 'upcoming' as const },
  { id: 'PMT-004', label: 'Entertainment Balance', amount: 3200, date: 'Sep 30', status: 'scheduled' as const },
  { id: 'PMT-005', label: 'Photography Package', amount: 5500, date: 'Oct 1', status: 'scheduled' as const },
  { id: 'PMT-006', label: 'Final Balance Due', amount: 24250, date: 'Oct 10', status: 'scheduled' as const },
];

const MY_TASKS = [
  { label: 'Confirm final guest count', due: 'Due Sep 30', done: false },
  { label: 'Submit song requests', due: 'Due Oct 01', done: true },
  { label: 'Final dress fitting', due: 'Due Oct 08', done: false },
  { label: 'Review day-of timeline', due: 'Due Oct 10', done: false },
  { label: 'Approve seating chart v3', due: 'Due Oct 12', done: false },
];

const RECENT_ACTIVITY = [
  { text: 'Payment of $5,000 confirmed — Venue Reservation', time: '2 days ago', type: 'payment' as const },
  { text: 'Alex Rivera updated your day-of timeline', time: '1 day ago', type: 'update' as const },
  { text: 'New message from your coordinator', time: '45m ago', type: 'message' as const },
  { text: 'Seating chart v3 ready for your approval', time: '30m ago', type: 'approval' as const },
];

function statusColor(status: string) {
  if (status === 'paid') return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
  if (status === 'upcoming') return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
  return 'text-zinc-400 bg-white/5 border-white/10';
}

function activityDot(type: string) {
  if (type === 'payment') return 'bg-emerald-500';
  if (type === 'message') return 'bg-blue-500';
  if (type === 'approval') return 'bg-amber-500';
  return 'bg-purple-500';
}

// ── Account Overview ──────────────────────────────────────────────────────────
function AccountView() {
  const paidPct = Math.round((BUDGET_SUMMARY.paid / BUDGET_SUMMARY.totalPackage) * 100);

  return (
    <div className="space-y-6">
      {/* Welcome Hero */}
      <motion.div
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="p-6 rounded-2xl border border-indigo-500/20 bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-transparent relative overflow-hidden"
      >
        <div className="absolute -top-16 -right-16 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Your Event Account</p>
            <h1 className="text-2xl font-black text-white">{MY_EVENT.name}</h1>
            <p className="text-zinc-400 mt-1 text-sm flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" /> {MY_EVENT.date} · {MY_EVENT.venue}
            </p>
            <div className="flex items-center gap-3 mt-2">
              <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded">
                {MY_EVENT.packageName}
              </span>
              <span className="text-[9px] text-zinc-500">{MY_EVENT.guestCount} Guests</span>
            </div>
          </div>
          <div className="flex gap-3 shrink-0">
            <div className="text-center px-5 py-3 bg-black/30 rounded-2xl border border-white/10">
              <p className="text-3xl font-black text-indigo-400 tabular-nums">{MY_EVENT.daysUntil}</p>
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">Days Away</p>
            </div>
            <div className="text-center px-5 py-3 bg-black/30 rounded-2xl border border-emerald-500/20">
              <p className="text-3xl font-black text-emerald-400 tabular-nums">{paidPct}%</p>
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">Budget Paid</p>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column — Tasks + Activity */}
        <div className="lg:col-span-2 space-y-6">
          {/* Financial Snapshot */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
            className="p-5 border border-white/10 rounded-2xl bg-white/5">
            <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <Wallet className="w-4 h-4 text-emerald-400" /> Financial Snapshot
            </h2>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Total Package', value: `$${BUDGET_SUMMARY.totalPackage.toLocaleString()}`, color: 'text-white', icon: DollarSign },
                { label: 'Paid to Date', value: `$${BUDGET_SUMMARY.paid.toLocaleString()}`, color: 'text-emerald-400', icon: CheckCircle2 },
                { label: 'Remaining', value: `$${BUDGET_SUMMARY.remaining.toLocaleString()}`, color: 'text-amber-400', icon: Clock },
              ].map((s) => (
                <div key={s.label} className="p-3 bg-black/20 rounded-xl border border-white/5 text-center">
                  <s.icon className={`w-4 h-4 mx-auto mb-1.5 ${s.color}`} />
                  <p className={`text-lg font-black tabular-nums ${s.color}`}>{s.value}</p>
                  <p className="text-[9px] text-zinc-600 font-bold uppercase tracking-widest">{s.label}</p>
                </div>
              ))}
            </div>
            {/* Progress bar */}
            <div className="mt-4">
              <div className="w-full h-2.5 bg-black/40 rounded-full overflow-hidden border border-white/5">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${paidPct}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full"
                />
              </div>
              <div className="flex justify-between mt-1.5">
                <span className="text-[9px] text-zinc-600">{paidPct}% paid</span>
                <span className="text-[9px] text-zinc-600">Next: ${BUDGET_SUMMARY.upcoming.toLocaleString()} due Sep 15</span>
              </div>
            </div>
          </motion.div>

          {/* Planning Tasks */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="p-5 border border-white/10 rounded-2xl bg-white/5">
            <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Your Planning Tasks
            </h2>
            <div className="space-y-2">
              {MY_TASKS.map((t, i) => (
                <div key={i} className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                  t.done ? 'border-white/5 bg-black/20 opacity-50' : 'border-white/10 bg-black/30 hover:border-indigo-500/30'
                }`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                      t.done ? 'bg-emerald-500/20 border-emerald-500/50' : 'border-zinc-600'
                    }`}>
                      {t.done && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                    </div>
                    <span className={`text-xs font-medium ${t.done ? 'line-through text-zinc-500' : 'text-zinc-200'}`}>
                      {t.label}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-zinc-500">{t.due}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Right Column — Quick Links + Activity */}
        <div className="space-y-4">
          {/* Quick Actions */}
          {[
            { href: '/dashboard/events/1/portal', label: 'My Event Portal', desc: 'Mood board, billing & diary', icon: Globe, color: 'emerald' },
            { href: '/dashboard/events/1/collab', label: 'Collaboration Hub', desc: 'Work with your coordinator', icon: Users, color: 'purple' },
            { href: '/dashboard/events/1/timeline', label: 'Day-of Timeline', desc: 'View live schedule', icon: Clock, color: 'rose' },
            { href: '/dashboard/documents', label: 'My Documents', desc: 'Contracts & invoices', icon: FileText, color: 'indigo' },
            { href: '/dashboard/support', label: 'Support', desc: 'Help & live chat', icon: HelpCircle, color: 'zinc' },
          ].map(({ href, label, desc, icon: Icon, color }) => (
            <Link key={href} href={href}
              className={`flex items-center justify-between p-4 border border-${color}-500/20 bg-${color}-500/5 rounded-2xl hover:bg-${color}-500/10 transition-all group`}>
              <div className="flex items-center gap-3">
                <Icon className={`w-5 h-5 text-${color}-400`} />
                <div>
                  <p className="text-sm font-bold text-white">{label}</p>
                  <p className="text-[10px] text-zinc-500">{desc}</p>
                </div>
              </div>
              <ArrowRight className={`w-4 h-4 text-zinc-600 group-hover:text-${color}-400 transition-colors`} />
            </Link>
          ))}

          {/* Recent Activity */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="p-4 border border-white/10 rounded-2xl bg-white/5">
            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3">Recent Activity</h3>
            <div className="relative pl-4 space-y-4 before:absolute before:inset-y-0 before:left-[7px] before:w-[2px] before:bg-white/10">
              {RECENT_ACTIVITY.map((a, i) => (
                <div key={i} className="relative">
                  <div className={`absolute -left-[13px] w-2.5 h-2.5 rounded-full ring-4 ring-[#0a0a0a] ${activityDot(a.type)}`} />
                  <p className="text-[11px] font-medium text-zinc-300">{a.text}</p>
                  <p className="text-[9px] text-zinc-600 mt-0.5">{a.time}</p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Ask Zynn */}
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
        </div>
      </div>
    </div>
  );
}

// ── Budget Breakdown ──────────────────────────────────────────────────────────
function BudgetView() {
  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        className="p-5 border border-white/10 rounded-2xl bg-white/5">
        <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-indigo-400" /> Services Breakdown
        </h2>
        <div className="space-y-3">
          {SERVICE_LINES.map((svc, i) => {
            const pct = Math.round((svc.amount / BUDGET_SUMMARY.totalPackage) * 100);
            return (
              <motion.div key={svc.name}
                initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
                className="p-3.5 rounded-xl border border-white/10 bg-black/20">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center">
                      <svc.icon className="w-3.5 h-3.5 text-zinc-400" />
                    </div>
                    <span className="text-xs font-bold text-white">{svc.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-white tabular-nums">${svc.amount.toLocaleString()}</span>
                    <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded border ${
                      svc.status === 'active' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                    }`}>{svc.status}</span>
                  </div>
                </div>
                <div className="w-full h-1.5 bg-black/40 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ delay: 0.3 + i * 0.08, duration: 0.6 }}
                    className="h-full bg-gradient-to-r from-indigo-500 to-purple-400 rounded-full"
                  />
                </div>
                <p className="text-[9px] text-zinc-600 mt-1">{pct}% of total package</p>
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      <div className="p-4 border border-indigo-500/20 bg-indigo-500/5 rounded-xl flex items-start gap-3">
        <Sparkles className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
        <p className="text-xs text-zinc-400">
          <span className="text-indigo-300 font-bold">Zynn AI:</span> Your catering line item is 21% of your total package — on par with industry average for 150 guests. All services are tracking within budget.
        </p>
      </div>
    </div>
  );
}

// ── Payment Schedule ──────────────────────────────────────────────────────────
function ScheduleView() {
  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        className="p-5 border border-white/10 rounded-2xl bg-white/5">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-indigo-400" /> Payment Schedule
          </h2>
          <button className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/10 text-zinc-400 rounded-lg text-[10px] font-bold hover:bg-white/10 transition-all">
            <Download className="w-3 h-3" /> Export PDF
          </button>
        </div>
        <div className="space-y-2">
          {PAYMENT_SCHEDULE.map((pmt, i) => (
            <motion.div key={pmt.id}
              initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
              className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                pmt.status === 'paid' ? 'border-white/5 bg-black/10 opacity-60' :
                pmt.status === 'upcoming' ? 'border-amber-500/20 bg-amber-500/5' :
                'border-white/10 bg-black/30'
              }`}>
              <div className="flex items-center gap-3">
                <Receipt className={`w-4 h-4 shrink-0 ${
                  pmt.status === 'paid' ? 'text-emerald-400' :
                  pmt.status === 'upcoming' ? 'text-amber-400' : 'text-zinc-500'
                }`} />
                <div>
                  <p className="text-xs font-bold text-white">{pmt.label}</p>
                  <p className="text-[10px] text-zinc-500">{pmt.id} · {pmt.date}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-black text-white tabular-nums">${pmt.amount.toLocaleString()}</p>
                  <span className={`text-[9px] font-black uppercase tracking-widest ${statusColor(pmt.status)}`}>
                    {pmt.status}
                  </span>
                </div>
                {pmt.status !== 'paid' && pmt.status === 'upcoming' && (
                  <button className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-black transition-all">
                    Pay Now
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      <div className="p-4 border border-emerald-500/20 bg-emerald-500/5 rounded-xl flex items-center gap-3">
        <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
        <p className="text-[11px] text-zinc-400">
          <span className="text-emerald-300 font-bold">Secure Payments</span> — All transactions processed through Stripe. Your payment information is encrypted end-to-end.
        </p>
      </div>
    </div>
  );
}

// ── Main Export ────────────────────────────────────────────────────────────────
export default function ClientDashboard() {
  const [view, setView] = useState<ClientView>('account');

  const views: { id: ClientView; label: string; icon: React.ElementType }[] = [
    { id: 'account', label: 'My Account', icon: Globe },
    { id: 'budget', label: 'Budget & Services', icon: BarChart3 },
    { id: 'schedule', label: 'Payment Schedule', icon: CreditCard },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* View Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {views.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setView(id)}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold border whitespace-nowrap transition-all shrink-0 ${
              view === id
                ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300'
                : 'bg-transparent border-white/10 text-zinc-500 hover:border-white/20 hover:text-zinc-300'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
        >
          {view === 'account' && <AccountView />}
          {view === 'budget' && <BudgetView />}
          {view === 'schedule' && <ScheduleView />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
