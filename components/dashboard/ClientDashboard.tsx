'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Globe, DollarSign, CreditCard, CheckCircle2, Clock, ArrowRight, ChevronDown, ChevronUp, Receipt, Shield, Crown, FileText, Pen, Download, Share2, Printer, Mail, X, Image, StickyNote, Palette, Star, MousePointer, Copy, Group, Undo2, Redo2 } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import type { BoardItem } from '@/components/moodboard/MoodBoard';

const MoodBoard = dynamic(() => import('@/components/moodboard/MoodBoard'), {
  ssr: false,
  loading: () => (
    <div className="flex-1 flex items-center justify-center bg-[#0d0d10]">
      <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}>
        <LogoIcon className="w-8 h-8 text-indigo-400" />
      </motion.div>
    </div>
  ),
});

type ClientView = 'draft' | 'showcase';

// ── Mock data ─────────────────────────────────────────────────────────────────

const BUDGET = { total: 45000, paid: 7250 };
const PAYMENTS = [
  { label: 'Coordination Deposit', amount: 2250, date: 'Apr 1', status: 'paid' as const },
  { label: 'Venue Reservation', amount: 5000, date: 'Apr 15', status: 'paid' as const },
  { label: 'Catering Deposit', amount: 4800, date: 'Sep 15', status: 'upcoming' as const },
  { label: 'Final Balance', amount: 32950, date: 'Oct 10', status: 'scheduled' as const },
];
const CONTRACTS = [
  { id: 'c1', name: 'Event Coordination Agreement', status: 'signed' as const, date: 'Mar 15' },
  { id: 'c2', name: 'Venue Rental Contract', status: 'signed' as const, date: 'Mar 22' },
  { id: 'c3', name: 'Catering Services Agreement', status: 'pending' as const, date: 'Sep 01' },
  { id: 'c4', name: 'Photography & Video Package', status: 'awaiting' as const, date: '' },
];

function statusBadge(s: string) {
  if (s === 'paid' || s === 'signed') return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
  if (s === 'upcoming' || s === 'pending') return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
  return 'text-zinc-500 bg-white/5 border-white/10';
}

// ── Tutorial Overlay ──────────────────────────────────────────────────────────

const TUTORIAL_STEPS = [
  { icon: Image, title: 'Add Images', desc: 'Import from your device, paste URLs, or pull from Pinterest boards.', color: 'text-indigo-400' },
  { icon: StickyNote, title: 'Drop Notes', desc: 'Add sticky notes for ideas, reminders, or vendor details.', color: 'text-yellow-400' },
  { icon: Palette, title: 'Color Swatches', desc: 'Build your color palette with draggable swatches.', color: 'text-pink-400' },
  { icon: MousePointer, title: 'Drag & Drop', desc: 'Tap-hold and glide to reposition. Everything snaps to grid.', color: 'text-emerald-400' },
  { icon: Group, title: 'Group Items', desc: 'Shift+click multiple items, then Group to lock them together.', color: 'text-purple-400' },
  { icon: Copy, title: 'Copy to Showcase', desc: 'When your draft is ready, copy all or selected groups to your Showcase board.', color: 'text-blue-400' },
  { icon: Undo2, title: 'Undo / Redo', desc: '⌘Z to undo, ⌘⇧Z to redo. 40 steps of history. Auto-saved every change.', color: 'text-rose-400' },
];

function TutorialOverlay({ onDismiss }: { onDismiss: () => void }) {
  const [step, setStep] = useState(0);
  const current = TUTORIAL_STEPS[step];
  const Icon = current.icon;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={onDismiss} />
      <motion.div initial={{ opacity: 0, scale: 0.9, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative w-full max-w-lg bg-zinc-900 border border-white/10 rounded-3xl p-8 shadow-2xl overflow-hidden">
        <div className="absolute -top-20 -right-20 w-60 h-60 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <button onClick={onDismiss} className="absolute top-4 right-4 p-2 hover:bg-white/10 rounded-xl text-zinc-500 z-10"><X className="w-4 h-4" /></button>
        <div className="relative z-10">
          <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-6">Quick Start Guide · {step + 1}/{TUTORIAL_STEPS.length}</p>
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="flex flex-col items-center text-center gap-4 mb-8">
              <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
                <Icon className={`w-8 h-8 ${current.color}`} />
              </div>
              <h3 className="text-xl font-black text-white">{current.title}</h3>
              <p className="text-sm text-zinc-400 leading-relaxed max-w-xs">{current.desc}</p>
            </motion.div>
          </AnimatePresence>
          {/* Progress dots */}
          <div className="flex justify-center gap-2 mb-6">
            {TUTORIAL_STEPS.map((_, i) => (
              <button key={i} onClick={() => setStep(i)}
                className={`w-2 h-2 rounded-full transition-all ${i === step ? 'bg-indigo-400 scale-125' : i < step ? 'bg-indigo-400/40' : 'bg-zinc-700'}`} />
            ))}
          </div>
          <div className="flex gap-3">
            {step > 0 && (
              <button onClick={() => setStep(s => s - 1)} className="flex-1 py-3 bg-white/5 border border-white/10 text-zinc-300 rounded-xl text-sm font-bold transition-all hover:bg-white/10">Back</button>
            )}
            {step < TUTORIAL_STEPS.length - 1 ? (
              <button onClick={() => setStep(s => s + 1)} className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all">Next</button>
            ) : (
              <button onClick={onDismiss} className="flex-1 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl text-sm font-black transition-all">Start Creating ✨</button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// ── Financial Drawer ──────────────────────────────────────────────────────────

function FinancialDrawer() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'payments' | 'contracts'>('payments');
  const pct = Math.round((BUDGET.paid / BUDGET.total) * 100);

  return (
    <div className="border-t border-white/10 bg-zinc-900/90 backdrop-blur-sm">
      <button onClick={() => setOpen(v => !v)} className="w-full flex items-center gap-4 px-5 py-3 hover:bg-white/5 transition-colors">
        <DollarSign className="w-4 h-4 text-emerald-400 shrink-0" />
        <div className="flex-1 flex items-center gap-3">
          <div className="flex-1 h-2 bg-black/40 rounded-full overflow-hidden border border-white/5">
            <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8 }} className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full" />
          </div>
          <span className="text-xs font-bold text-emerald-400 tabular-nums w-10 text-right">{pct}%</span>
        </div>
        <div className="hidden sm:flex items-center gap-4 shrink-0">
          <div className="text-right"><p className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">Paid</p><p className="text-xs font-black text-white">${BUDGET.paid.toLocaleString()}</p></div>
          <div className="text-right"><p className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">Remaining</p><p className="text-xs font-black text-amber-400">${(BUDGET.total - BUDGET.paid).toLocaleString()}</p></div>
        </div>
        {open ? <ChevronDown className="w-4 h-4 text-zinc-500" /> : <ChevronUp className="w-4 h-4 text-zinc-500" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="px-5 pb-5">
              {/* Sub-tabs */}
              <div className="flex gap-1.5 mb-4">
                {([['payments', 'Payments', CreditCard], ['contracts', 'Contracts', FileText]] as const).map(([id, label, Icon]) => (
                  <button key={id} onClick={() => setTab(id)} className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                    tab === id ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300' : 'border-white/10 text-zinc-500'}`}>
                    <Icon className="w-3.5 h-3.5" />{label}
                  </button>
                ))}
              </div>

              {tab === 'payments' && (
                <div className="space-y-2">
                  {PAYMENTS.map((p, i) => (
                    <div key={i} className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs ${p.status === 'paid' ? 'opacity-50 border-white/5 bg-black/10' : 'border-white/10 bg-black/20'}`}>
                      <div className="flex items-center gap-2">
                        <Receipt className={`w-3.5 h-3.5 ${p.status === 'paid' ? 'text-emerald-400' : p.status === 'upcoming' ? 'text-amber-400' : 'text-zinc-500'}`} />
                        <span className="font-semibold text-white">{p.label}</span>
                        <span className="text-zinc-600">· {p.date}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-white tabular-nums">${p.amount.toLocaleString()}</span>
                        <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded border ${statusBadge(p.status)}`}>{p.status}</span>
                        {p.status === 'upcoming' && <button className="px-2 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-black">Pay</button>}
                      </div>
                    </div>
                  ))}
                  <div className="flex items-center gap-2 pt-1"><Shield className="w-3 h-3 text-emerald-400" /><span className="text-[10px] text-zinc-600">Secured by Stripe</span></div>
                </div>
              )}

              {tab === 'contracts' && (
                <div className="space-y-2">
                  {CONTRACTS.map(c => (
                    <div key={c.id} className={`flex items-center justify-between px-3 py-3 rounded-xl border text-xs ${c.status === 'signed' ? 'border-white/5 bg-black/10' : 'border-amber-500/20 bg-amber-500/5'}`}>
                      <div className="flex items-center gap-2.5">
                        <FileText className={`w-4 h-4 ${c.status === 'signed' ? 'text-emerald-400' : 'text-amber-400'}`} />
                        <div>
                          <p className="font-bold text-white">{c.name}</p>
                          {c.date && <p className="text-[10px] text-zinc-600 mt-0.5">{c.status === 'signed' ? `Signed ${c.date}` : `Sent ${c.date}`}</p>}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded border ${statusBadge(c.status)}`}>{c.status}</span>
                        {c.status === 'pending' && (
                          <button className="flex items-center gap-1 px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-black transition-all">
                            <Pen className="w-2.5 h-2.5" /> Sign
                          </button>
                        )}
                        {c.status === 'signed' && (
                          <div className="flex gap-1">
                            {[Download, Share2, Printer, Mail].map((Icon, j) => (
                              <button key={j} className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-500 hover:text-zinc-300 transition-colors">
                                <Icon className="w-3 h-3" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Quick links */}
              <div className="flex gap-2 mt-4 pt-3 border-t border-white/5">
                <Link href="/dashboard/events/1/portal" className="flex-1 flex items-center justify-between px-3 py-2 border border-indigo-500/20 bg-indigo-500/5 rounded-xl text-xs font-bold text-indigo-300 hover:bg-indigo-500/10 transition-all">
                  Event Portal <ArrowRight className="w-3 h-3" />
                </Link>
                <Link href="/dashboard/events/1/collab" className="flex-1 flex items-center justify-between px-3 py-2 border border-purple-500/20 bg-purple-500/5 rounded-xl text-xs font-bold text-purple-300 hover:bg-purple-500/10 transition-all">
                  Collab Hub <ArrowRight className="w-3 h-3" />
                </Link>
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
  const [showTutorial, setShowTutorial] = useState(false);

  // Show tutorial on first visit
  useEffect(() => {
    const key = 'upque_moodboard_tutorial_seen';
    if (typeof window === 'undefined' || localStorage.getItem(key)) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setShowTutorial(true);
      localStorage.setItem(key, '1');
    });
    return () => { cancelled = true; };
  }, []);

  const handleCopyToShowcase = (copied: BoardItem[]) => {
    setShowcaseItems(prev => [...prev, ...copied]);
    setView('showcase');
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] -m-8">
      {/* Tutorial */}
      <AnimatePresence>{showTutorial && <TutorialOverlay onDismiss={() => setShowTutorial(false)} />}</AnimatePresence>

      {/* Header */}
      <div className="flex items-center gap-4 px-5 py-3 bg-zinc-900/80 border-b border-white/10 backdrop-blur-sm">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center text-white text-xs font-black shrink-0">SJ</div>
          <div className="min-w-0">
            <p className="text-sm font-black text-white truncate">Smith-Johnson Wedding</p>
            <p className="text-[10px] text-zinc-500">Oct 15, 2026 · The Grand Estate</p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl shrink-0">
          <Clock className="w-3.5 h-3.5 text-indigo-400" /><span className="text-xs font-black text-indigo-300">177 days</span>
        </div>
        <div className="flex gap-1 bg-black/30 border border-white/10 rounded-xl p-1 shrink-0">
          <button onClick={() => setView('draft')} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${view === 'draft' ? 'bg-white/10 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}>
            <Lock className="w-3 h-3" /> Draft Board
          </button>
          <button onClick={() => setView('showcase')} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${view === 'showcase' ? 'bg-indigo-500/20 text-indigo-300' : 'text-zinc-500 hover:text-zinc-300'}`}>
            <Globe className="w-3 h-3" /> Showcase
          </button>
        </div>
        <button onClick={() => setShowTutorial(true)} className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/10 text-zinc-300 rounded-xl text-[11px] font-bold hover:bg-white/10 transition-all shrink-0">
          <LogoIcon className="w-3.5 h-3.5 text-indigo-400" /> How-To
        </button>
      </div>

      {/* Board label */}
      <div className={`flex items-center gap-3 px-5 py-2 text-[11px] font-bold uppercase tracking-widest border-b ${
        view === 'draft' ? 'bg-zinc-900/50 border-white/5 text-zinc-500' : 'bg-indigo-500/5 border-indigo-500/10 text-indigo-400'
      }`}>
        {view === 'draft' ? <><Lock className="w-3 h-3" /> Private Draft — only you can see this · auto-saved</> : <><Globe className="w-3 h-3" /> Showcase — shared with your coordinator</>}
      </div>

      {/* Mood Board */}
      <div className="flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div key={view} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full flex flex-col">
            {view === 'draft' ? (
              <MoodBoard boardId="draft" boardName="🔒 Private Draft" initialItems={draftItems.length ? draftItems : undefined}
                onItemsChange={setDraftItems} onCopyToShowcase={handleCopyToShowcase} showCopyButton />
            ) : (
              <MoodBoard boardId="showcase" boardName="✨ Event Showcase" initialItems={showcaseItems.length ? showcaseItems : undefined}
                onItemsChange={setShowcaseItems} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Financial + Contracts drawer */}
      <FinancialDrawer />
    </div>
  );
}
