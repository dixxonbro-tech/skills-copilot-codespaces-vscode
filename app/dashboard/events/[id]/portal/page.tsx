'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useState, use, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { ArrowLeft, MessageSquare, Image, Upload, DollarSign, FileText, CheckCircle2, Calendar, ChevronRight, Heart, Plus, X, Star, Clock, Bell, CreditCard, Receipt, Users, Camera, Palette, BookOpen, Send } from 'lucide-react';
import MoodBoard from '@/components/moodboard/MoodBoard';

// ── Types ─────────────────────────────────────────────────────────────────────

type PortalTab = 'overview' | 'moodboard' | 'billing' | 'communications' | 'diary';

import type { BoardItem } from '@/components/moodboard/MoodBoard';

interface Message {
  id: string;
  from: string;
  role: 'coordinator' | 'client';
  text: string;
  time: string;
  read: boolean;
}

interface DiaryEntry {
  id: string;
  date: string;
  text: string;
  mood: '😊' | '😌' | '😍' | '🎉' | '😅';
}

// ── Mock data ─────────────────────────────────────────────────────────────────

const MOOD_BOARD_INITIAL: BoardItem[] = [
  { id: '1', type: 'note', x: 60, y: 40, w: 200, h: 100, content: 'Color Palette — Dusty Rose & Sage', color: '#f9a8d4', zIndex: 1 },
  { id: '2', type: 'swatch', x: 300, y: 50, w: 100, h: 100, content: 'Rose', color: '#f9a8d4', zIndex: 2 },
  { id: '3', type: 'swatch', x: 420, y: 50, w: 100, h: 100, content: 'Sage', color: '#6ee7b7', zIndex: 3 },
  { id: '4', type: 'note', x: 60, y: 180, w: 220, h: 100, content: 'Floral Style — Garden Romantic\n🌸 Soft peonies, eucalyptus, trailing greenery', color: '#fcd34d', zIndex: 4 },
  { id: '5', type: 'heading', x: 550, y: 40, w: 300, h: 56, content: '✨ Smith-Johnson Vision Board', color: '#c4b5fd', zIndex: 5 },
  { id: '6', type: 'tag', x: 320, y: 200, w: 140, h: 40, content: '#GardenRomantic', color: '#93c5fd', zIndex: 6 },
  { id: '7', type: 'note', x: 500, y: 120, w: 200, h: 100, content: 'Venue Vibe — Rustic Elegance\n🏡 Exposed brick, candlelight', color: '#fcd34d', zIndex: 7 },
  { id: '8', type: 'tag', x: 500, y: 250, w: 130, h: 40, content: '#RusticChic', color: '#f9a8d4', zIndex: 8 },
];

const MESSAGES: Message[] = [
  { id: '1', from: 'Alex Rivera', role: 'coordinator', text: 'Hi! Your seating chart draft is ready. Please review and let me know if any adjustments are needed before we finalize.', time: '2h ago',  read: true  },
  { id: '2', from: 'You',        role: 'client',      text: "Looks great! Can we move table 7 guests closer to the dance floor? They're big dancers 😄",                             time: '1h ago',  read: true  },
  { id: '3', from: 'Alex Rivera', role: 'coordinator', text: 'Done! Table 7 is now adjacent to the floor. Also confirming the cake flavor selection deadline is October 1st.',       time: '45m ago', read: false },
];

const INVOICES = [
  { id: 'INV-001', label: 'Event Coordination Deposit', amount: 2250,  status: 'Paid',    date: 'Apr 1'  },
  { id: 'INV-002', label: 'Venue Reservation Fee',      amount: 5000,  status: 'Paid',    date: 'Apr 15' },
  { id: 'INV-003', label: 'Catering Deposit (50%)',     amount: 4800,  status: 'Pending', date: 'Sep 15' },
  { id: 'INV-004', label: 'Final Balance',               amount: 32950, status: 'Due',     date: 'Oct 1'  },
];

const DIARY: DiaryEntry[] = [
  { id: '1', date: 'Apr 10', text: 'First venue walkthrough today — the Grand Estate is even more stunning in person. Felt so real!',                        mood: '😍' },
  { id: '2', date: 'Apr 20', text: 'Tasting session with Elite Catering. The salmon was divine. Going with the beef medallion for the main course.',        mood: '😊' },
  { id: '3', date: 'May 3',  text: 'Dress fitting #2. Minor alterations. Feeling a little nervous but mostly excited. 6 months to go!',                    mood: '😅' },
  { id: '4', date: 'May 18', text: 'Finalized the DJ playlist with the team. Cannot wait for the first dance moment. Everything is coming together!',       mood: '🎉' },
];

const APPROVALS = [
  { label: 'Seating chart revision v3',     status: 'pending',  requestedBy: 'Alex Rivera', date: 'Oct 12' },
  { label: 'Ceremony floral update',         status: 'approved', requestedBy: 'Bloom Florals', date: 'Oct 8' },
  { label: 'Timeline shift — First Dance',   status: 'pending',  requestedBy: 'Alex Rivera', date: 'Oct 13' },
];

// ── Tab components ────────────────────────────────────────────────────────────

function OverviewTab({ eventId }: { eventId: string }) {
  const totalPaid = INVOICES.filter(i => i.status === 'Paid').reduce((s, i) => s + i.amount, 0);
  const totalDue  = INVOICES.filter(i => i.status !== 'Paid').reduce((s, i) => s + i.amount, 0);
  const pct       = Math.round((totalPaid / (totalPaid + totalDue)) * 100);
  const unread    = MESSAGES.filter(m => !m.read).length;
  const pending   = APPROVALS.filter(a => a.status === 'pending').length;

  return (
    <div className="space-y-6">
      {/* Hero card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="p-6 rounded-2xl border border-indigo-500/20 bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-transparent relative overflow-hidden"
      >
        <div className="absolute -top-16 -right-16 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-1">Smith-Johnson Wedding</p>
            <h2 className="text-2xl font-black text-white">October 15, 2026</h2>
            <p className="text-zinc-400 text-sm mt-1 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" /> The Grand Estate, New York
            </p>
          </div>
          <div className="flex gap-4 shrink-0">
            <div className="text-center px-5 py-3 bg-black/30 rounded-2xl border border-white/10">
              <p className="text-3xl font-black text-indigo-400 tabular-nums">177</p>
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">Days Away</p>
            </div>
          </div>
        </div>
        {/* Quick stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5">
          {[
            { icon: Bell,       label: 'Unread Messages', value: unread,  color: 'text-amber-400'  },
            { icon: CheckCircle2, label: 'Pending Approvals', value: pending, color: 'text-rose-400' },
            { icon: CreditCard, label: 'Budget Paid %',    value: `${pct}%`, color: 'text-emerald-400' },
          ].map((s) => (
            <div key={s.label} className="text-center p-3 bg-black/20 rounded-xl border border-white/5">
              <s.icon className={`w-4 h-4 mx-auto mb-1 ${s.color}`} />
              <p className={`text-lg font-black ${s.color}`}>{s.value}</p>
              <p className="text-[9px] text-zinc-600 font-bold uppercase tracking-widest">{s.label}</p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Approvals */}
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="p-5 border border-white/10 rounded-2xl bg-white/5"
      >
        <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Pending Approvals
        </h3>
        <div className="space-y-2">
          {APPROVALS.map((a, i) => (
            <div key={i} className={`flex items-center justify-between p-3 rounded-xl border ${
              a.status === 'pending' ? 'border-amber-500/20 bg-amber-500/5' : 'border-emerald-500/20 bg-emerald-500/5 opacity-60'
            }`}>
              <div>
                <p className="text-xs font-bold text-white">{a.label}</p>
                <p className="text-[10px] text-zinc-500">Requested by {a.requestedBy} · {a.date}</p>
              </div>
              {a.status === 'pending' ? (
                <div className="flex gap-2">
                  <button className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-black transition-all">Approve</button>
                  <button className="px-2.5 py-1 bg-red-500/20 border border-red-500/30 text-red-400 rounded-lg text-[10px] font-black transition-all">Decline</button>
                </div>
              ) : (
                <span className="text-[10px] font-black text-emerald-400 uppercase">Approved</span>
              )}
            </div>
          ))}
        </div>
      </motion.div>

      {/* Coordinator */}
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
        className="p-5 border border-white/10 rounded-2xl bg-white/5"
      >
        <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
          <Users className="w-4 h-4 text-purple-400" /> Your Coordinator
        </h3>
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-lg font-black">AR</div>
          <div>
            <p className="text-sm font-bold text-white">Alex Rivera</p>
            <p className="text-[10px] text-zinc-500">Lead Coordinator · upQue Certified</p>
          </div>
          <Link href="#" className="ml-auto px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-black transition-all flex items-center gap-1">
            <MessageSquare className="w-3 h-3" /> Message
          </Link>
        </div>
      </motion.div>
    </div>
  );
}

function MoodBoardTab() {
  const [boardStatus, setBoardStatus] = useState<'draft' | 'published'>('draft');
  const [heroOverride, setHeroOverride] = useState<string | null>(null);

  const handlePublish = () => {
    setBoardStatus('published');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Palette className="w-4 h-4 text-pink-400" /> Vision Board
          </h3>
          <p className="text-[11px] text-zinc-500 mt-0.5">Design your event aesthetic within the landscape canvas — publish it as your portal hero image</p>
        </div>
        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${boardStatus === 'draft' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'}`}>
          {boardStatus === 'draft' ? 'Draft' : 'Published'}
        </div>
      </div>

      {/* Hero preview when published */}
      {boardStatus === 'published' && heroOverride && (
        <div className="rounded-2xl border border-emerald-500/20 overflow-hidden">
          <div className="px-3 py-1.5 bg-emerald-500/10 text-[10px] font-bold text-emerald-400 uppercase tracking-widest">
            ✨ Custom Hero Image — Live on Portal
          </div>
          <img src={heroOverride} alt="Custom hero" className="w-full h-40 object-cover" />
        </div>
      )}

      <div className="rounded-2xl border border-white/10 overflow-hidden" style={{ height: 520 }}>
        <MoodBoard
          boardId="client-portal-board"
          boardName="My Vision Board"
          initialItems={MOOD_BOARD_INITIAL}
          publishStatus={boardStatus}
          onPublish={handlePublish}
          heroOverrideUrl={heroOverride}
          onSetHeroOverride={setHeroOverride}
        />
      </div>
      <div className="p-4 border border-indigo-500/20 bg-indigo-500/5 rounded-xl flex items-start gap-3">
        <LogoIcon className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
        <p className="text-xs text-zinc-400">
          <span className="text-indigo-300 font-bold">iQue:</span>{' '}
          {boardStatus === 'draft'
            ? 'Your board is in draft mode — only you can see it. Click "Publish to Portal" to set it as your event hero section.'
            : 'Based on your vision board, your aesthetic leans toward Garden Romantic with warm candlelight tones. Your florist and decorator have been notified of this style direction.'}
        </p>
      </div>
    </div>
  );
}

function BillingTab() {
  const total   = INVOICES.reduce((s, i) => s + i.amount, 0);
  const paid    = INVOICES.filter(i => i.status === 'Paid').reduce((s, i) => s + i.amount, 0);
  const pct     = Math.round((paid / total) * 100);

  return (
    <div className="space-y-5">
      {/* Budget overview */}
      <div className="p-5 border border-white/10 rounded-2xl bg-white/5">
        <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
          <DollarSign className="w-4 h-4 text-emerald-400" /> Budget Overview
        </h3>
        <div className="flex items-end justify-between mb-3">
          <div>
            <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Total Budget</p>
            <p className="text-2xl font-black text-white">${total.toLocaleString()}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Paid So Far</p>
            <p className="text-lg font-black text-emerald-400">${paid.toLocaleString()}</p>
          </div>
        </div>
        <div className="w-full h-3 bg-black/40 rounded-full overflow-hidden border border-white/5">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full"
          />
        </div>
        <p className="text-[10px] text-zinc-500 mt-2">{pct}% of total budget paid</p>
      </div>

      {/* Invoice list */}
      <div className="space-y-2">
        {INVOICES.map((inv, i) => (
          <motion.div
            key={inv.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.07 }}
            className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
              inv.status === 'Paid'    ? 'border-white/5 bg-black/10 opacity-60' :
              inv.status === 'Pending' ? 'border-amber-500/20 bg-amber-500/5'    :
                                        'border-rose-500/20 bg-rose-500/5'
            }`}
          >
            <div className="flex items-center gap-3">
              <Receipt className={`w-4 h-4 shrink-0 ${
                inv.status === 'Paid' ? 'text-emerald-400' :
                inv.status === 'Pending' ? 'text-amber-400' : 'text-rose-400'
              }`} />
              <div>
                <p className="text-xs font-bold text-white">{inv.label}</p>
                <p className="text-[10px] text-zinc-500">{inv.id} · Due {inv.date}</p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-sm font-black text-white">${inv.amount.toLocaleString()}</p>
              <span className={`text-[9px] font-black uppercase tracking-widest ${
                inv.status === 'Paid' ? 'text-emerald-400' :
                inv.status === 'Pending' ? 'text-amber-400' : 'text-rose-400'
              }`}>{inv.status}</span>
            </div>
            {inv.status !== 'Paid' && (
              <button className="ml-3 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-black transition-all">
                Pay Now
              </button>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function CommunicationsTab() {
  const [messages, setMessages] = useState(MESSAGES);
  const [input, setInput]       = useState('');

  const send = () => {
    if (!input.trim()) return;
    const m: Message = {
      id: Date.now().toString(),
      from: 'You',
      role: 'client',
      text: input.trim(),
      time: 'Just now',
      read: true,
    };
    setMessages((prev) => [...prev, m]);
    setInput('');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-indigo-400" /> Coordinator Messages
        </h3>
        <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">End-to-End Secured</span>
      </div>

      <div className="space-y-3 max-h-96 overflow-y-auto">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'client' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${
              m.role === 'client'
                ? 'bg-indigo-600 text-white rounded-br-sm'
                : 'bg-white/5 border border-white/10 text-zinc-200 rounded-bl-sm'
            }`}>
              {m.role === 'coordinator' && (
                <p className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest mb-1">{m.from}</p>
              )}
              <p className="text-xs leading-relaxed">{m.text}</p>
              <p className={`text-[9px] mt-1 ${m.role === 'client' ? 'text-indigo-200' : 'text-zinc-600'}`}>{m.time}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 p-3 bg-black/40 border border-white/10 rounded-xl">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          placeholder="Message your coordinator..."
          className="flex-1 bg-transparent text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none"
        />
        <button
          onClick={send}
          className="p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-all"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

function DiaryTab() {
  const [entries, setEntries] = useState(DIARY);
  const [input, setInput]     = useState('');
  const [mood, setMood]       = useState<DiaryEntry['mood']>('😊');

  const addEntry = () => {
    if (!input.trim()) return;
    setEntries((prev) => [
      {
        id: Date.now().toString(),
        date: 'Today',
        text: input.trim(),
        mood,
      },
      ...prev,
    ]);
    setInput('');
  };

  return (
    <div className="space-y-5">
      {/* New entry */}
      <div className="p-4 border border-indigo-500/20 bg-indigo-500/5 rounded-2xl">
        <p className="text-xs font-bold text-indigo-300 mb-3 flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5" /> New Journal Entry
        </p>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="How are you feeling about the wedding today?"
          rows={3}
          className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 resize-none"
        />
        <div className="flex items-center justify-between mt-3">
          <div className="flex gap-2">
            {(['😊', '😌', '😍', '🎉', '😅'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMood(m)}
                className={`text-base transition-all ${mood === m ? 'scale-125' : 'opacity-40 hover:opacity-70'}`}
              >
                {m}
              </button>
            ))}
          </div>
          <button
            onClick={addEntry}
            className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all"
          >
            Save Entry
          </button>
        </div>
      </div>

      {/* Entries */}
      <div className="space-y-3">
        {entries.map((e, i) => (
          <motion.div
            key={e.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: i * 0.05 }}
            className="p-4 border border-white/10 bg-white/5 rounded-2xl"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-zinc-500">{e.date}</span>
              <span className="text-lg">{e.mood}</span>
            </div>
            <p className="text-sm text-zinc-300 leading-relaxed">{e.text}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

const TABS: { id: PortalTab; label: string; icon: React.ElementType }[] = [
  { id: 'overview',        label: 'Overview',        icon: Star         },
  { id: 'moodboard',       label: 'Mood Board',      icon: Palette      },
  { id: 'billing',         label: 'Billing',         icon: CreditCard   },
  { id: 'communications',  label: 'Messages',        icon: MessageSquare},
  { id: 'diary',           label: 'Diary',           icon: BookOpen     },
];

export default function ClientPortalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: eventId } = use(params);
  const router = useRouter();
  const [tab, setTab] = useState<PortalTab>('overview');
  const [onboardingChecked, setOnboardingChecked] = useState(false);

  // First-run detection: redirect to onboarding if not completed
  useEffect(() => {
    const key = `upque_onboarding_${eventId}`;
    if (typeof window === 'undefined') return;
    const done = localStorage.getItem(key);
    if (!done) {
      // Mark as done so they only see it once, then redirect
      localStorage.setItem(key, '1');
      router.replace(`/dashboard/events/${eventId}/onboarding`);
      return;
    }
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) setOnboardingChecked(true);
    });
    return () => { cancelled = true; };
  }, [eventId, router]);

  if (!onboardingChecked) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3 text-zinc-400">
          <LogoIcon className="w-5 h-5 text-indigo-400 animate-spin" />
          <span className="text-sm font-medium">Preparing your portal…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href={`/dashboard/events/${eventId}`}
          className="p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors text-zinc-400"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded">
              Client Portal
            </span>
            <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest px-2 py-0.5 bg-white/5 border border-white/10 rounded">
              Mobile Optimized
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">My Event Portal</h1>
          <p className="text-zinc-500 text-xs mt-0.5">Smith-Johnson Wedding · Oct 15, 2026</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto hide-scrollbar pb-1">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border whitespace-nowrap transition-all shrink-0 ${
              tab === id
                ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300'
                : 'bg-transparent border-white/10 text-zinc-500 hover:border-white/20 hover:text-zinc-300'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
        >
          {tab === 'overview'       && <OverviewTab eventId={eventId} />}
          {tab === 'moodboard'      && <MoodBoardTab />}
          {tab === 'billing'        && <BillingTab />}
          {tab === 'communications' && <CommunicationsTab />}
          {tab === 'diary'          && <DiaryTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
