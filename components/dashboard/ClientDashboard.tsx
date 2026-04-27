'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Lock, Globe, Sparkles, DollarSign, CreditCard,
  CheckCircle2, Clock, MessageSquare, ArrowRight,
  ChevronDown, ChevronUp, Receipt, Shield, Crown
} from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import type { BoardItem } from '@/components/moodboard/MoodBoard';

// Lazy-load the heavy canvas component
const MoodBoard = dynamic(() => import('@/components/moodboard/MoodBoard'), {
  ssr: false,
  loading: () => (
    <div className="flex-1 flex items-center justify-center bg-[#0d0d10]">
      <div className="flex flex-col items-center gap-3">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        >
          <Sparkles className="w-8 h-8 text-indigo-400" />
        </motion.div>
        <p className="text-sm text-zinc-500 font-medium">Loading your mood board…</p>
      </div>
    </div>
  ),
});

// ── Types ─────────────────────────────────────────────────────────────────────

type ClientView = 'draft' | 'showcase';

// ── Mock financial data ───────────────────────────────────────────────────────

const BUDGET = { total: 45000, paid: 7250, upcoming: 4800 };
const PAYMENTS = [
  { label: 'Coordination Deposit', amount: 2250, date: 'Apr 1',  status: 'paid'      as const },
  { label: 'Venue Reservation',    amount: 5000, date: 'Apr 15', status: 'paid'      as const },
  { label: 'Catering Deposit',     amount: 4800, date: 'Sep 15', status: 'upcoming'  as const },
  { label: 'Final Balance',        amount: 32950,date: 'Oct 10', status: 'scheduled' as const },
];
const TASKS = [
  { label: 'Confirm final guest count', due: 'Sep 30', done: false },
  { label: 'Submit song requests',      due: 'Oct 01', done: true  },
  { label: 'Approve seating chart v3',  due: 'Oct 12', done: false },
];

function statusStyle(s: string) {
  if (s === 'paid')     return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
  if (s === 'upcoming') return 'text-amber-400  bg-amber-500/10  border-amber-500/20';
  return 'text-zinc-500 bg-white/5 border-white/10';
}

// ── Collapsible financial panel ───────────────────────────────────────────────

function FinancialPanel() {
  const [open, setOpen] = useState(false);
  const pct = Math.round((BUDGET.paid / BUDGET.total) * 100);

  return (
    <div className="border-t border-white/10 bg-zinc-900/90 backdrop-blur-sm">
      {/* Summary row — always visible */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-4 px-5 py-3 hover:bg-white/5 transition-colors"
      >
        <DollarSign className="w-4 h-4 text-emerald-400 shrink-0" />

        {/* Progress bar */}
        <div className="flex-1 flex items-center gap-3">
          <div className="flex-1 h-2 bg-black/40 rounded-full overflow-hidden border border-white/5">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full"
            />
          </div>
          <span className="text-xs font-bold text-emerald-400 tabular-nums w-10 text-right">{pct}%</span>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="text-right hidden sm:block">
            <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">Paid</p>
            <p className="text-xs font-black text-white">${BUDGET.paid.toLocaleString()}</p>
          </div>
          <div className="text-right hidden sm:block">
            <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">Remaining</p>
            <p className="text-xs font-black text-amber-400">${(BUDGET.total - BUDGET.paid).toLocaleString()}</p>
          </div>
          {open ? <ChevronDown className="w-4 h-4 text-zinc-500" /> : <ChevronUp className="w-4 h-4 text-zinc-500" />}
        </div>
      </button>

      {/* Expanded detail */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 px-5 pb-5">

              {/* Payment schedule */}
              <div className="lg:col-span-2 space-y-2">
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                  <CreditCard className="w-3 h-3" /> Payment Schedule
                </p>
                {PAYMENTS.map((p, i) => (
                  <div key={i} className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs transition-all ${
                    p.status === 'paid' ? 'opacity-50 border-white/5 bg-black/10' : `border-${p.status === 'upcoming' ? 'amber' : 'white'}-500/20 bg-${p.status === 'upcoming' ? 'amber' : 'white'}/5`
                  }`}>
                    <div className="flex items-center gap-2">
                      <Receipt className={`w-3.5 h-3.5 ${p.status === 'paid' ? 'text-emerald-400' : p.status === 'upcoming' ? 'text-amber-400' : 'text-zinc-500'}`} />
                      <span className="font-semibold text-white">{p.label}</span>
                      <span className="text-zinc-600">· {p.date}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-white tabular-nums">${p.amount.toLocaleString()}</span>
                      <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded border ${statusStyle(p.status)}`}>{p.status}</span>
                      {p.status === 'upcoming' && (
                        <button className="px-2 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-black transition-all">Pay</button>
                      )}
                    </div>
                  </div>
                ))}
                <div className="flex items-center gap-2 pt-1">
                  <Shield className="w-3 h-3 text-emerald-400" />
                  <span className="text-[10px] text-zinc-600">Secured by Stripe · End-to-end encrypted</span>
                </div>
              </div>

              {/* Tasks + Quick links */}
              <div className="space-y-2">
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                  <CheckCircle2 className="w-3 h-3" /> Action Items
                </p>
                {TASKS.map((t, i) => (
                  <div key={i} className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs ${
                    t.done ? 'opacity-40 border-white/5 bg-black/10' : 'border-white/10 bg-white/5'
                  }`}>
                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                      t.done ? 'bg-emerald-500/20 border-emerald-500/50' : 'border-zinc-600'
                    }`}>
                      {t.done && <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" />}
                    </div>
                    <span className={`flex-1 font-medium ${t.done ? 'line-through text-zinc-500' : 'text-zinc-200'}`}>{t.label}</span>
                    <span className="text-[9px] font-bold text-zinc-600">{t.due}</span>
                  </div>
                ))}

                <div className="pt-2 space-y-1.5">
                  <Link href="/dashboard/events/1/portal"
                    className="flex items-center justify-between px-3 py-2 border border-indigo-500/20 bg-indigo-500/5 rounded-xl text-xs font-bold text-indigo-300 hover:bg-indigo-500/10 transition-all">
                    My Event Portal <ArrowRight className="w-3 h-3" />
                  </Link>
                  <Link href="/dashboard/events/1/collab"
                    className="flex items-center justify-between px-3 py-2 border border-purple-500/20 bg-purple-500/5 rounded-xl text-xs font-bold text-purple-300 hover:bg-purple-500/10 transition-all">
                    Collaboration Hub <ArrowRight className="w-3 h-3" />
                  </Link>
                  <Link href="/dashboard/support"
                    className="flex items-center justify-between px-3 py-2 border border-white/10 bg-white/5 rounded-xl text-xs font-bold text-zinc-300 hover:bg-white/10 transition-all">
                    Support <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Main Client Dashboard ─────────────────────────────────────────────────────

export default function ClientDashboard() {
  const [view, setView] = useState<ClientView>('draft');
  const [draftItems, setDraftItems] = useState<BoardItem[]>([]);
  const [showcaseItems, setShowcaseItems] = useState<BoardItem[]>([]);

  const daysUntil = 177;

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] -m-8"> {/* Full bleed within dashboard */}

      {/* ── Event header bar ────────────────────────────────────────────────── */}
      <div className="flex items-center gap-4 px-5 py-3 bg-zinc-900/80 border-b border-white/10 backdrop-blur-sm">

        {/* Event identity */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center text-white text-xs font-black shrink-0">
            SJ
          </div>
          <div className="min-w-0">
            <p className="text-sm font-black text-white truncate">Smith-Johnson Wedding</p>
            <p className="text-[10px] text-zinc-500">Oct 15, 2026 · The Grand Estate</p>
          </div>
        </div>

        {/* Days counter */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl shrink-0">
          <Clock className="w-3.5 h-3.5 text-indigo-400" />
          <span className="text-xs font-black text-indigo-300">{daysUntil} days away</span>
        </div>

        {/* Board toggle */}
        <div className="flex gap-1 bg-black/30 border border-white/10 rounded-xl p-1 shrink-0">
          <button
            onClick={() => setView('draft')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              view === 'draft'
                ? 'bg-white/10 text-white'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Lock className="w-3 h-3" /> Private Draft
          </button>
          <button
            onClick={() => setView('showcase')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              view === 'showcase'
                ? 'bg-indigo-500/20 text-indigo-300'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Globe className="w-3 h-3" /> Event Showcase
          </button>
        </div>

        {/* Coordinator badge */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-purple-500/10 border border-purple-500/20 rounded-xl shrink-0">
          <Crown className="w-3 h-3 text-amber-400" />
          <span className="text-[10px] font-bold text-purple-300">Alex Rivera</span>
          <span className="text-[10px] text-zinc-600">· Coordinator</span>
        </div>

        {/* Zynn ask */}
        <Link href="/dashboard/zynn-ai"
          className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[11px] font-bold transition-all shadow-lg shadow-indigo-500/20 shrink-0">
          <Sparkles className="w-3.5 h-3.5" /> Ask Zynn
        </Link>
      </div>

      {/* ── Board label banner ───────────────────────────────────────────────── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.15 }}
          className={`flex items-center gap-3 px-5 py-2 text-[11px] font-bold uppercase tracking-widest border-b ${
            view === 'draft'
              ? 'bg-zinc-900/50 border-white/5 text-zinc-500'
              : 'bg-indigo-500/5 border-indigo-500/10 text-indigo-500'
          }`}
        >
          {view === 'draft' ? (
            <><Lock className="w-3 h-3" /> Private Draft Board — only you can see this</>
          ) : (
            <><Globe className="w-3 h-3" /> Event Showcase — shared with your coordinator &amp; visible in your event portal</>
          )}
        </motion.div>
      </AnimatePresence>

      {/* ── Mood Board canvas ────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="h-full flex flex-col"
          >
            <MoodBoard
              boardId={view}
              boardName={view === 'draft' ? '🔒 Private Draft' : '✨ Event Showcase'}
              isShowcase={false}
              initialItems={view === 'draft' ? (draftItems.length ? draftItems : undefined) : (showcaseItems.length ? showcaseItems : undefined)}
              onItemsChange={view === 'draft' ? setDraftItems : setShowcaseItems}
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ── Financial journey — collapsible bottom drawer ────────────────────── */}
      <FinancialPanel />
    </div>
  );
}
