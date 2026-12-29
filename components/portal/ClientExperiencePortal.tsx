'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Clock,
  CheckCircle2,
  CreditCard,
  FileText,
  Palette,
  MessageSquare,
  BookOpen,
  Music2,
  Sparkles,
  Lock,
  Globe,
  Send,
  Pen,
  Printer,
  Shield,
  Plus,
  Bell,
  HelpCircle,
  X,
  Heart,
  Receipt,
  Check,
  AlertCircle,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { isDemoModeClient } from '@/lib/demo-data';
import { useAppStore } from '@/lib/store';
import {
  MOODBOARD_PRESETS,
  type BoardItem,
  type BoardSettings,
} from '@/components/moodboard/MoodBoard';

const MoodBoard = dynamic(() => import('@/components/moodboard/MoodBoard'), {
  ssr: false,
  loading: () => (
    <div className="h-[540px] flex items-center justify-center bg-[#0b0b12] text-zinc-400 text-xs">
      Loading Mood Board Studio…
    </div>
  ),
});

export type PortalThemeId = 'indigo_aurora' | 'champagne_rose' | 'emerald_sage' | 'obsidian_gold';
export type PortalTabId = 'overview' | 'moodboard' | 'timeline' | 'billing' | 'guests' | 'messages';

interface PortalApproval {
  id: string;
  label: string;
  status: 'pending' | 'approved' | 'revision_requested';
  requestedBy: string;
  date: string;
  note?: string;
}

interface PortalInvoice {
  id: string;
  label: string;
  amount: number;
  status: string;
  date: string;
}

interface PortalContract {
  id: string;
  name: string;
  status: string;
  date: string;
  signedBy?: string | null;
}

interface PortalMessage {
  id: string;
  from: string;
  role: 'coordinator' | 'client';
  text: string;
  time: string;
  read: boolean;
}

interface PortalDiaryEntry {
  id: string;
  date: string;
  text: string;
  mood: '😊' | '😌' | '😍' | '🎉' | '😅' | '🥂' | '✨';
}

interface PortalTimelineCue {
  id: string;
  time: string;
  title: string;
  owner: string;
  notes?: string;
}

interface PortalSongRequest {
  id: string;
  song: string;
  artist: string;
  category: 'Must Play' | 'If Possible' | 'Do Not Play';
  votes: number;
}

export interface PortalEventSummary {
  id: string;
  name: string;
  event_type: string;
  date: string | null;
  time: string | null;
  location: string;
  guest_count: number;
  budget: number;
  pipeline_stage: string;
  company_name?: string;
  coordinator_name?: string;
}

interface OnboardingIntakeSummary {
  confirmed_event_details: boolean;
  confirmed_name: string;
  confirmed_date: string;
  correction_note?: string;
  vibe?: string[];
  priorities?: string[];
  special_notes?: string;
  submitted_at?: string;
}

interface ClientExperiencePortalProps {
  eventId?: string;
  eventFallback?: PortalEventSummary | null;
  showBackToEvent?: boolean;
  headerActions?: React.ReactNode;
}

const PORTAL_THEMES: Record<
  PortalThemeId,
  { label: string; gradient: string; accentBadge: string; ring: string; swatch: string }
> = {
  indigo_aurora: {
    label: 'Indigo Aurora',
    gradient: 'from-indigo-500/20 via-purple-500/10 to-transparent',
    accentBadge: 'text-indigo-300 bg-indigo-500/15 border-indigo-500/30',
    ring: 'border-indigo-500/30',
    swatch: '#6366f1',
  },
  champagne_rose: {
    label: 'Champagne Rose',
    gradient: 'from-rose-500/20 via-amber-400/10 to-transparent',
    accentBadge: 'text-rose-200 bg-rose-500/15 border-rose-400/30',
    ring: 'border-rose-400/30',
    swatch: '#fb7185',
  },
  emerald_sage: {
    label: 'Emerald Sage',
    gradient: 'from-emerald-500/20 via-teal-500/10 to-transparent',
    accentBadge: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
    ring: 'border-emerald-500/30',
    swatch: '#10b981',
  },
  obsidian_gold: {
    label: 'Obsidian Gold',
    gradient: 'from-amber-400/20 via-yellow-500/10 to-transparent',
    accentBadge: 'text-amber-200 bg-amber-500/15 border-amber-400/30',
    ring: 'border-amber-400/30',
    swatch: '#f59e0b',
  },
};

const DEFAULT_EVENT: PortalEventSummary = {
  id: 'evt-001',
  name: 'The Rivera Wedding',
  event_type: 'Wedding',
  date: '2026-12-14',
  time: '5:00 PM',
  location: 'The Grand Pavilion, Miami FL',
  guest_count: 180,
  budget: 45000,
  pipeline_stage: 'active',
  coordinator_name: 'Alex Rivera',
};

const SEED_APPROVALS: PortalApproval[] = [
  { id: 'ap-1', label: 'Grand Ballroom Seating Chart v3', status: 'pending', requestedBy: 'Alex Rivera', date: 'Dec 1' },
  { id: 'ap-2', label: 'Garden Ceremony Floral Palette', status: 'approved', requestedBy: 'Bloom Florals', date: 'Nov 24' },
  { id: 'ap-3', label: 'Reception First Dance Timeline Shift (+15m)', status: 'pending', requestedBy: 'Alex Rivera', date: 'Dec 4' },
];

const SEED_INVOICES: PortalInvoice[] = [
  { id: 'inv-1', label: 'Booking Retainer & Design Kickoff', amount: 5500, status: 'paid', date: 'May 15' },
  { id: 'inv-2', label: 'Venue & Floral Milestone', amount: 12000, status: 'paid', date: 'Aug 20' },
  { id: 'inv-3', label: 'Catering & Production Installment', amount: 14500, status: 'pending', date: 'Nov 28' },
  { id: 'inv-4', label: 'Final Production Balance', amount: 13000, status: 'due', date: 'Dec 5' },
];

const SEED_CONTRACTS: PortalContract[] = [
  { id: 'con-1', name: 'Full-Service Planning Agreement', status: 'signed', date: 'May 12', signedBy: 'Sofia Rivera' },
  { id: 'con-2', name: 'Grand Pavilion Venue Rider', status: 'signed', date: 'Jun 02', signedBy: 'Sofia Rivera' },
  { id: 'con-3', name: 'Catering & Bar Services BEO', status: 'pending', date: 'Nov 20' },
];

const SEED_TIMELINE: PortalTimelineCue[] = [
  { id: 'cue-1', time: '3:00 PM', title: 'Vendor Load-In & Floral Installation', owner: 'Production Lead', notes: 'South courtyard dock' },
  { id: 'cue-2', time: '4:30 PM', title: 'Guest Arrival & String Quartet', owner: 'Coordinator', notes: 'Champagne welcome tray' },
  { id: 'cue-3', time: '5:00 PM', title: 'Ceremony Processional', owner: 'Officiant + DJ', notes: 'Custom garden arch cues' },
  { id: 'cue-4', time: '5:45 PM', title: 'Cocktail Hour on Veranda', owner: 'Catering Captain', notes: 'Passed hors d’oeuvres' },
  { id: 'cue-5', time: '7:00 PM', title: 'Grand Entrance & First Dance', owner: 'DJ Niko', notes: 'Warm spotlight cue' },
];

const SEED_SONGS: PortalSongRequest[] = [
  { id: 'sr-1', song: 'At Last', artist: 'Etta James', category: 'Must Play', votes: 5 },
  { id: 'sr-2', song: 'September', artist: 'Earth, Wind & Fire', category: 'Must Play', votes: 8 },
  { id: 'sr-3', song: 'Chicken Dance', artist: 'Traditional', category: 'Do Not Play', votes: 1 },
];

const SEED_MESSAGES: PortalMessage[] = [
  { id: 'msg-1', from: 'Alex Rivera', role: 'coordinator', text: 'Welcome to your upgraded Event Portal! Your seating chart draft v3 and catering BEO are ready for quick sign-off.', time: '2h ago', read: true },
  { id: 'msg-2', from: 'You', role: 'client', text: 'Thank you! We also customized our Vision Board in Dusty Rose & Sage and added our first dance track.', time: '1h ago', read: true },
];

const SEED_DIARY: PortalDiaryEntry[] = [
  { id: 'd-1', date: 'Nov 12', text: 'Venue lighting test looked unreal! Candlelight against the glass pavilion felt warm and timeless.', mood: '✨' },
  { id: 'd-2', date: 'Nov 28', text: 'Tasting locked — truffle short rib and passionfruit tart won unanimously.', mood: '🥂' },
];

const TABS: Array<{ id: PortalTabId; label: string; icon: React.ElementType }> = [
  { id: 'overview', label: 'Overview', icon: Sparkles },
  { id: 'moodboard', label: 'Mood Board Studio', icon: Palette },
  { id: 'timeline', label: 'Timeline & Music', icon: Music2 },
  { id: 'billing', label: 'Payments & Contracts', icon: CreditCard },
  { id: 'guests', label: 'Guests & RSVPs', icon: Users },
  { id: 'messages', label: 'Messages & Journal', icon: MessageSquare },
];

export default function ClientExperiencePortal({
  eventId,
  eventFallback,
  showBackToEvent = false,
  headerActions,
}: ClientExperiencePortalProps) {
  const { addToast } = useAppStore();
  const effectiveEventId = eventId || eventFallback?.id || DEFAULT_EVENT.id;
  const storageKey = `upque_portal_state_v2_${effectiveEventId}`;

  const [tab, setTab] = useState<PortalTabId>('overview');
  const [boardView, setBoardView] = useState<'draft' | 'showcase'>('draft');
  const [portalTheme, setPortalTheme] = useState<PortalThemeId>('indigo_aurora');
  const [heroImage, setHeroImage] = useState<string | null>(null);
  const [publishStatus, setPublishStatus] = useState<'draft' | 'published'>('draft');

  const [eventData, setEventData] = useState<PortalEventSummary>(eventFallback ?? DEFAULT_EVENT);
  const [onboardingIntake, setOnboardingIntake] = useState<OnboardingIntakeSummary | null>(null);
  const [draftItems, setDraftItems] = useState<BoardItem[]>(MOODBOARD_PRESETS[0].items);
  const [showcaseItems, setShowcaseItems] = useState<BoardItem[]>(MOODBOARD_PRESETS[0].items.slice(0, 6));
  const [boardSettings, setBoardSettings] = useState<BoardSettings>({
    canvasTheme: 'obsidian',
    snapToGrid: true,
    showGrid: true,
  });

  const [approvals, setApprovals] = useState<PortalApproval[]>(SEED_APPROVALS);
  const [invoices, setInvoices] = useState<PortalInvoice[]>(SEED_INVOICES);
  const [contracts, setContracts] = useState<PortalContract[]>(SEED_CONTRACTS);
  const [timeline, setTimeline] = useState<PortalTimelineCue[]>(SEED_TIMELINE);
  const [guestsSummary, setGuestsSummary] = useState({
    total: 180,
    confirmed: 146,
    pending: 24,
    declined: 10,
    dietaryCount: 18,
  });
  const [songs, setSongs] = useState<PortalSongRequest[]>(SEED_SONGS);
  const [messages, setMessages] = useState<PortalMessage[]>(SEED_MESSAGES);
  const [diary, setDiary] = useState<PortalDiaryEntry[]>(SEED_DIARY);

  const [msgInput, setMsgInput] = useState('');
  const [diaryInput, setDiaryInput] = useState('');
  const [diaryMood, setDiaryMood] = useState<PortalDiaryEntry['mood']>('✨');
  const [songTitle, setSongTitle] = useState('');
  const [songArtist, setSongArtist] = useState('');
  const [songCategory, setSongCategory] = useState<PortalSongRequest['category']>('Must Play');

  const [signModalContract, setSignModalContract] = useState<PortalContract | null>(null);
  const [signatureInput, setSignatureInput] = useState('');
  const [revisionId, setRevisionId] = useState<string | null>(null);
  const [revisionNote, setRevisionNote] = useState('');
  const [showGuide, setShowGuide] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);

  const patchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load saved localStorage + live /api/portal state
  useEffect(() => {
    let cancelled = false;
    async function hydrate() {
      await Promise.resolve();
      if (!cancelled) setNowMs(Date.now());
      try {
        if (typeof window !== 'undefined') {
          const cached = localStorage.getItem(storageKey);
          if (cached) {
            const parsed = JSON.parse(cached) as Record<string, unknown>;
            if (parsed.portalTheme && String(parsed.portalTheme) in PORTAL_THEMES) {
              setPortalTheme(parsed.portalTheme as PortalThemeId);
            }
            if (typeof parsed.heroImage === 'string') setHeroImage(parsed.heroImage);
            if (parsed.publishStatus === 'published') setPublishStatus('published');
            if (Array.isArray(parsed.draftItems) && parsed.draftItems.length > 0) {
              setDraftItems(parsed.draftItems as BoardItem[]);
            }
            if (Array.isArray(parsed.showcaseItems)) setShowcaseItems(parsed.showcaseItems as BoardItem[]);
            if (parsed.boardSettings) setBoardSettings(parsed.boardSettings as BoardSettings);
            if (Array.isArray(parsed.approvals)) setApprovals(parsed.approvals as PortalApproval[]);
            if (Array.isArray(parsed.messages)) setMessages(parsed.messages as PortalMessage[]);
            if (Array.isArray(parsed.diary)) setDiary(parsed.diary as PortalDiaryEntry[]);
          }
          const localIntake = localStorage.getItem(`upque_portal_intake_${effectiveEventId}`);
          if (localIntake) setOnboardingIntake(JSON.parse(localIntake) as OnboardingIntakeSummary);
        }

        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.access_token) return;

        const res = await fetch(`/api/portal?eventId=${encodeURIComponent(effectiveEventId)}`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        if (!res.ok || cancelled) return;
        const json = await res.json();
        if (cancelled) return;

        if (json.event) setEventData(json.event);
        if (Array.isArray(json.invoices) && json.invoices.length > 0) setInvoices(json.invoices);
        if (Array.isArray(json.contracts) && json.contracts.length > 0) setContracts(json.contracts);
        if (Array.isArray(json.timeline) && json.timeline.length > 0) setTimeline(json.timeline);
        if (json.guestsSummary && json.guestsSummary.total > 0) setGuestsSummary(json.guestsSummary);
        if (Array.isArray(json.musicRequests) && json.musicRequests.length > 0) setSongs(json.musicRequests);

        const p = json.portal;
        if (p) {
          if (p.portal_theme && p.portal_theme in PORTAL_THEMES) setPortalTheme(p.portal_theme);
          if (p.hero_image) setHeroImage(p.hero_image);
          if (p.publish_status === 'published' || p.publish_status === 'draft') setPublishStatus(p.publish_status);
          if (Array.isArray(p.moodboard_draft) && p.moodboard_draft.length > 0) setDraftItems(p.moodboard_draft);
          if (Array.isArray(p.moodboard_showcase)) setShowcaseItems(p.moodboard_showcase);
          if (p.moodboard_settings) setBoardSettings(p.moodboard_settings);
          if (Array.isArray(p.approvals) && p.approvals.length > 0) setApprovals(p.approvals);
          if (Array.isArray(p.messages) && p.messages.length > 0) setMessages(p.messages);
          if (Array.isArray(p.diary_entries) && p.diary_entries.length > 0) setDiary(p.diary_entries);
          if (p.onboarding_intake) setOnboardingIntake(p.onboarding_intake as OnboardingIntakeSummary);
        }
      } catch {
        // Non-blocking fallback to seed/local state
      }
    }
    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [effectiveEventId, storageKey]);

  const persistPortalPatch = useCallback(
    (patch: Record<string, unknown>, localOverrides?: Record<string, unknown>) => {
      if (typeof window !== 'undefined') {
        try {
          const prev = JSON.parse(localStorage.getItem(storageKey) || '{}') as Record<string, unknown>;
          localStorage.setItem(storageKey, JSON.stringify({ ...prev, ...localOverrides }));
        } catch {
          // ignore storage quota errors
        }
      }

      if (patchTimerRef.current) clearTimeout(patchTimerRef.current);
      patchTimerRef.current = setTimeout(async () => {
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (!session?.access_token) return;
          await fetch('/api/portal', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({ eventId: effectiveEventId, ...patch }),
          });
        } catch {
          // silent background sync
        }
      }, 450);
    },
    [effectiveEventId, storageKey]
  );

  const theme = PORTAL_THEMES[portalTheme];
  const totalBilled = invoices.reduce((s, i) => s + i.amount, 0) || eventData.budget || 1;
  const totalPaid = invoices
    .filter((i) => i.status.toLowerCase() === 'paid')
    .reduce((s, i) => s + i.amount, 0);
  const paidPct = Math.min(100, Math.round((totalPaid / totalBilled) * 100));
  const pendingApprovals = approvals.filter((a) => a.status === 'pending').length;

  const daysToGo =
    eventData.date && nowMs !== null
      ? Math.max(0, Math.ceil((new Date(eventData.date).getTime() - nowMs) / 86400000))
      : null;

  const handleApproval = (id: string, nextStatus: PortalApproval['status'], note?: string) => {
    const next = approvals.map((a) =>
      a.id === id ? { ...a, status: nextStatus, ...(note ? { note } : {}) } : a
    );
    setApprovals(next);
    setRevisionId(null);
    setRevisionNote('');
    persistPortalPatch({ approvals: next }, { approvals: next });
    addToast(
      nextStatus === 'approved' ? '✅ Deliverable approved!' : '📝 Revision note sent to coordinator.',
      'success'
    );
  };

  const handlePayInvoice = async (inv: PortalInvoice) => {
    if (isDemoModeClient()) {
      setInvoices((prev) => prev.map((x) => (x.id === inv.id ? { ...x, status: 'paid' } : x)));
      addToast(`✅ Demo Payment simulated for "${inv.label}" ($${inv.amount.toLocaleString()})`, 'success');
      return;
    }
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        addToast('Sign in to process live payments.', 'error');
        return;
      }
      const res = await fetch('/api/checkout_sessions/invoice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ invoiceId: inv.id }),
      });
      const json = await res.json();
      if (json.url) {
        window.open(json.url, '_blank', 'noopener,noreferrer');
      } else {
        addToast(json.error || 'Checkout session unavailable for this sample invoice.', 'info');
      }
    } catch {
      addToast('Unable to initiate payment right now.', 'error');
    }
  };

  const handleSignContract = async () => {
    if (!signModalContract || signatureInput.trim().length < 2) return;
    const signer = signatureInput.trim();
    const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    setContracts((prev) =>
      prev.map((c) =>
        c.id === signModalContract.id ? { ...c, status: 'signed', date: today, signedBy: signer } : c
      )
    );
    persistPortalPatch({
      sign_contract: { contractId: signModalContract.id, signatureName: signer },
    });
    addToast(`✍️ Signed "${signModalContract.name}"`, 'success');
    setSignModalContract(null);
    setSignatureInput('');
  };

  const handleAddSong = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!songTitle.trim() || !songArtist.trim()) return;
    const created: PortalSongRequest = {
      id: `sr_${Date.now()}`,
      song: songTitle.trim(),
      artist: songArtist.trim(),
      category: songCategory,
      votes: 1,
    };
    setSongs((prev) => [created, ...prev]);
    setSongTitle('');
    setSongArtist('');

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token && /^[0-9a-f-]{36}$/i.test(effectiveEventId)) {
        await fetch('/api/music-requests', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            event_id: effectiveEventId,
            song: created.song,
            artist: created.artist,
            category: created.category,
          }),
        });
      }
    } catch {
      // non-blocking
    }
    addToast(`🎵 Added "${created.song}" to DJ queue`, 'success');
  };

  const handleSendMessage = () => {
    if (!msgInput.trim()) return;
    const next: PortalMessage[] = [
      ...messages,
      {
        id: `m_${Date.now()}`,
        from: 'You',
        role: 'client',
        text: msgInput.trim(),
        time: 'Just now',
        read: true,
      },
    ];
    setMessages(next);
    setMsgInput('');
    persistPortalPatch({ messages: next }, { messages: next });
  };

  const handleAddDiary = () => {
    if (!diaryInput.trim()) return;
    const next: PortalDiaryEntry[] = [
      {
        id: `dy_${Date.now()}`,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        text: diaryInput.trim(),
        mood: diaryMood,
      },
      ...diary,
    ];
    setDiary(next);
    setDiaryInput('');
    persistPortalPatch({ diary_entries: next }, { diary: next });
  };

  return (
    <div className="max-w-7xl mx-auto space-y-4 pb-12">
      {/* Top Bar + Portal Theme Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
        <div className="flex items-center gap-3">
          {showBackToEvent && (
            <Link
              href={`/dashboard/events/${effectiveEventId}`}
              className="p-2 rounded-xl bg-[#0b0b10] hover:bg-white/5 border border-white/10 text-zinc-300 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border ${theme.accentBadge}`}>
                Client Concierge Portal
              </span>
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                {eventData.event_type}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white mt-0.5">
              {eventData.name}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Theme Customizer Pills */}
          <div className="flex items-center gap-1.5 bg-white/[0.04] border border-white/10 px-2.5 py-1.5 rounded-xl">
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mr-1">
              Portal Theme
            </span>
            {(Object.keys(PORTAL_THEMES) as PortalThemeId[]).map((tid) => (
              <button
                key={tid}
                type="button"
                title={PORTAL_THEMES[tid].label}
                onClick={() => {
                  setPortalTheme(tid);
                  persistPortalPatch({ portal_theme: tid }, { portalTheme: tid });
                }}
                className={`w-4 h-4 rounded-full border transition-transform ${
                  portalTheme === tid ? 'border-white scale-120 ring-2 ring-white/30' : 'border-white/25 hover:scale-110'
                }`}
                style={{ backgroundColor: PORTAL_THEMES[tid].swatch }}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-zinc-300"
          >
            <HelpCircle className="w-3.5 h-3.5 text-indigo-400" /> Guide
          </button>
          {headerActions}
        </div>
      </div>

      {/* Hero Showcase Banner */}
      <div className={`relative rounded-3xl border ${theme.ring} bg-gradient-to-br ${theme.gradient} bg-[#0b0b12] overflow-hidden shadow-2xl`}>
        {heroImage && (
          <div className="relative h-44 sm:h-52 w-full overflow-hidden border-b border-white/10">
            <img src={heroImage} alt="Published Portal Cover" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b12] via-[#0b0b12]/40 to-transparent" />
            <span className="absolute top-3 left-4 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[10px] font-bold text-emerald-300 uppercase tracking-widest">
              ✨ Custom Mood Board Cover Live
            </span>
          </div>
        )}

        <div className="p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-300">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                {eventData.date
                  ? new Date(eventData.date).toLocaleDateString('en-US', {
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : 'Date TBD'}
              </span>
              {eventData.time && (
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-indigo-400" />
                  {eventData.time}
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-indigo-400" />
                {eventData.location}
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-indigo-400" />
                {eventData.guest_count} Guests
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-[10px] font-black text-white">
                  {(eventData.coordinator_name || 'AR').slice(0, 2).toUpperCase()}
                </div>
                <span className="text-zinc-300 font-semibold">
                  {eventData.company_name ? `${eventData.company_name} · ` : ''}Lead Coordinator:{' '}
                  <strong className="text-white">{eventData.coordinator_name || 'Alex Rivera'}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setTab('moodboard')}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white transition-colors flex items-center gap-1.5"
              >
                <Palette className="w-3.5 h-3.5 text-pink-300" /> Customize Vision Board
              </button>
            </div>
          </div>

          {/* Live KPI Counters */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
            <div className="px-4 py-3 rounded-2xl bg-black/45 border border-white/10 text-center">
              <p className="text-xl font-black text-white tabular-nums">{daysToGo ?? '—'}</p>
              <p className="text-[9px] font-bold uppercase tracking-widest text-zinc-400">Days Away</p>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-black/45 border border-white/10 text-center">
              <p className="text-xl font-black text-amber-300 tabular-nums">{pendingApprovals}</p>
              <p className="text-[9px] font-bold uppercase tracking-widest text-zinc-400">Approvals</p>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-black/45 border border-white/10 text-center">
              <p className="text-xl font-black text-emerald-400 tabular-nums">{paidPct}%</p>
              <p className="text-[9px] font-bold uppercase tracking-widest text-zinc-400">Budget Paid</p>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-black/45 border border-white/10 text-center">
              <p className="text-xl font-black text-indigo-300 tabular-nums">
                {guestsSummary.confirmed}/{guestsSummary.total || eventData.guest_count}
              </p>
              <p className="text-[9px] font-bold uppercase tracking-widest text-zinc-400">Confirmed</p>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-[#0b0b10] border border-white/10 p-1.5 rounded-xl flex items-center gap-1 overflow-x-auto no-scrollbar">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all shrink-0 border ${
              tab === id
                ? 'bg-indigo-600/25 border-indigo-400/50 text-white shadow-sm'
                : 'border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-white/5'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Active Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.16 }}
        >
          {/* 1. OVERVIEW */}
          {tab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2 space-y-4">
                <div className="p-4 rounded-2xl border border-indigo-500/25 bg-[#0b0b10] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-black text-white flex items-center gap-2">
                      <CheckCircle2 className={`w-4 h-4 ${onboardingIntake?.confirmed_event_details ? 'text-emerald-400' : 'text-indigo-400'}`} />
                      {onboardingIntake
                        ? onboardingIntake.confirmed_event_details
                          ? `Confirmed for ${onboardingIntake.confirmed_name} (${onboardingIntake.confirmed_date})`
                          : `Date/Name Correction Sent: "${onboardingIntake.correction_note ?? 'Pending review'}"`
                        : `Confirm Event Details for ${eventData.name} & Send Vision Notes`}
                    </p>
                    <p className="text-[11px] text-zinc-400 mt-1">
                      {onboardingIntake
                        ? `Submitted to ${eventData.coordinator_name || 'your coordinator'}${onboardingIntake.vibe?.length ? ` · Vibes: ${onboardingIntake.vibe.join(', ')}` : ''}`
                        : `Pre-populated by ${eventData.company_name || 'your planning studio'} (${eventData.coordinator_name || 'Coordinator'}). Confirm the name & date and share your detail preferences.`}
                    </p>
                  </div>
                  <Link
                    href={`/dashboard/events/${effectiveEventId}/onboarding`}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold whitespace-nowrap shrink-0 shadow-lg shadow-indigo-500/20"
                  >
                    {onboardingIntake ? 'Update Detail Answers' : 'Confirm & Answer Details'}
                  </Link>
                </div>

                <div className="p-5 rounded-2xl border border-white/10 bg-white/[0.03] space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Bell className="w-4 h-4 text-amber-400" /> Action Items &amp; Sign-Offs
                    </h3>
                    <span className="text-[11px] text-zinc-400">{pendingApprovals} waiting for your review</span>
                  </div>

                  <div className="space-y-2.5">
                    {approvals.map((a) => (
                      <div
                        key={a.id}
                        className={`p-3.5 rounded-xl border transition-all ${
                          a.status === 'pending'
                            ? 'border-amber-500/25 bg-amber-500/[0.06]'
                            : a.status === 'approved'
                            ? 'border-emerald-500/20 bg-emerald-500/[0.04]'
                            : 'border-indigo-500/25 bg-indigo-500/[0.05]'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold text-white">{a.label}</p>
                            <p className="text-[11px] text-zinc-400 mt-0.5">
                              Requested by {a.requestedBy} · {a.date}
                            </p>
                            {a.note && (
                              <p className="text-[11px] text-indigo-300 mt-1 italic">Note: &ldquo;{a.note}&rdquo;</p>
                            )}
                          </div>
                          {a.status === 'pending' ? (
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleApproval(a.id, 'approved')}
                                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-[11px] font-bold text-white transition-colors"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => setRevisionId(revisionId === a.id ? null : a.id)}
                                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-[11px] font-bold text-zinc-200 transition-colors"
                              >
                                Request Edit
                              </button>
                            </div>
                          ) : (
                            <span
                              className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                                a.status === 'approved'
                                  ? 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10'
                                  : 'text-indigo-300 border-indigo-500/30 bg-indigo-500/10'
                              }`}
                            >
                              {a.status === 'approved' ? 'Approved' : 'Revision Sent'}
                            </span>
                          )}
                        </div>

                        {revisionId === a.id && (
                          <div className="mt-3 flex gap-2">
                            <input
                              type="text"
                              value={revisionNote}
                              onChange={(e) => setRevisionNote(e.target.value)}
                              placeholder="Tell your coordinator what to adjust…"
                              className="flex-1 rounded-lg bg-black/50 border border-white/10 px-3 py-1.5 text-xs text-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleApproval(a.id, 'revision_requested', revisionNote)}
                              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white"
                            >
                              Send
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Production Milestones */}
                <div className="p-5 rounded-2xl border border-white/10 bg-white/[0.03] space-y-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Key Production Milestones
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    {[
                      { title: 'Mood Board & Palette Locked', done: publishStatus === 'published' },
                      { title: 'Venue & Catering BEO Signed', done: contracts.every((c) => c.status === 'signed') },
                      { title: 'DJ Must-Play List Submitted', done: songs.length > 0 },
                      { title: 'Final Guest Count Guarantee', done: guestsSummary.pending === 0 },
                    ].map((m) => (
                      <div
                        key={m.title}
                        className="flex items-center gap-2.5 p-3 rounded-xl bg-black/30 border border-white/5"
                      >
                        <div
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                            m.done ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/5 text-zinc-500'
                          }`}
                        >
                          {m.done ? <Check className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                        </div>
                        <span className={m.done ? 'text-zinc-200 font-semibold' : 'text-zinc-400'}>
                          {m.title}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Mood Board Preview + Quick Shortcuts */}
              <div className="space-y-5">
                <div className="p-5 rounded-2xl border border-white/10 bg-white/[0.03] space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Palette className="w-4 h-4 text-pink-400" /> Aesthetic Snapshot
                    </h3>
                    <button
                      type="button"
                      onClick={() => setTab('moodboard')}
                      className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300"
                    >
                      Open Studio →
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {draftItems
                      .filter((i) => i.type === 'swatch')
                      .slice(0, 6)
                      .map((sw) => (
                        <div key={sw.id} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/40 border border-white/10 text-[11px] text-zinc-200">
                          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: sw.color }} />
                          {sw.content}
                        </div>
                      ))}
                  </div>
                  <p className="text-xs text-zinc-400">
                    {draftItems.length} curated board elements · Canvas theme:{' '}
                    <span className="text-zinc-200 font-semibold capitalize">
                      {boardSettings.canvasTheme || 'obsidian'}
                    </span>
                  </p>
                </div>

                <div className="p-5 rounded-2xl border border-white/10 bg-white/[0.03] space-y-2.5">
                  <h3 className="text-sm font-bold text-white">Quick Actions</h3>
                  <button
                    type="button"
                    onClick={() => setTab('billing')}
                    className="w-full py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white text-left flex items-center justify-between"
                  >
                    <span>Review Invoices &amp; Sign Contracts</span>
                    <Receipt className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('timeline')}
                    className="w-full py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-zinc-200 text-left flex items-center justify-between"
                  >
                    <span>Submit Songs to DJ Booth</span>
                    <Music2 className="w-3.5 h-3.5 text-pink-400" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('messages')}
                    className="w-full py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-zinc-200 text-left flex items-center justify-between"
                  >
                    <span>Message {eventData.coordinator_name || 'Coordinator'}</span>
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 2. MOOD BOARD STUDIO */}
          {tab === 'moodboard' && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl border border-white/10 bg-white/[0.03]">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Palette className="w-4 h-4 text-pink-400" /> Interactive Vision &amp; Mood Board Studio
                  </h3>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    Pick a curated Style Preset, change canvas backdrop, double-click any card to edit copy, or select cards to customize fonts, colors, frames &amp; rotation.
                  </p>
                </div>
                <div className="flex gap-1 bg-black/40 border border-white/10 rounded-xl p-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setBoardView('draft')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      boardView === 'draft' ? 'bg-white/15 text-white' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Lock className="w-3 h-3" /> Private Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => setBoardView('showcase')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      boardView === 'showcase' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Globe className="w-3 h-3" /> Shared Showcase
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 overflow-hidden" style={{ height: 640 }}>
                {boardView === 'draft' ? (
                  <MoodBoard
                    key="draft-board"
                    boardId={`draft_${effectiveEventId}`}
                    boardName="Private Draft"
                    initialItems={draftItems}
                    initialSettings={boardSettings}
                    onItemsChange={(next) => {
                      setDraftItems(next);
                      persistPortalPatch({ moodboard_draft: next }, { draftItems: next });
                    }}
                    onSettingsChange={(nextSet) => {
                      setBoardSettings(nextSet);
                      persistPortalPatch({ moodboard_settings: nextSet }, { boardSettings: nextSet });
                    }}
                    onCopyToShowcase={(copied) => {
                      const next = [...showcaseItems, ...copied];
                      setShowcaseItems(next);
                      setBoardView('showcase');
                      persistPortalPatch({ moodboard_showcase: next }, { showcaseItems: next });
                      addToast(`✨ Shared ${copied.length} board items to Showcase!`, 'success');
                    }}
                    showCopyButton
                    publishStatus={publishStatus}
                    onPublish={() => {
                      setPublishStatus('published');
                      const firstPhoto = draftItems.find((i) => i.type === 'image' && i.content)?.content;
                      const nextHero = heroImage || firstPhoto || null;
                      if (nextHero) setHeroImage(nextHero);
                      persistPortalPatch(
                        { publish_status: 'published', hero_image: nextHero },
                        { publishStatus: 'published', heroImage: nextHero }
                      );
                      addToast('🌐 Vision board published to your Event Portal!', 'success');
                    }}
                    heroOverrideUrl={heroImage}
                    onSetHeroOverride={(url) => {
                      setHeroImage(url);
                      persistPortalPatch({ hero_image: url }, { heroImage: url });
                    }}
                  />
                ) : (
                  <MoodBoard
                    key="showcase-board"
                    boardId={`showcase_${effectiveEventId}`}
                    boardName="Shared Coordinator Showcase"
                    isShowcase
                    initialItems={showcaseItems}
                    initialSettings={boardSettings}
                    onItemsChange={(next) => {
                      setShowcaseItems(next);
                      persistPortalPatch({ moodboard_showcase: next }, { showcaseItems: next });
                    }}
                  />
                )}
              </div>
            </div>
          )}

          {/* 3. TIMELINE & DJ MUSIC */}
          {tab === 'timeline' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="p-5 rounded-2xl border border-white/10 bg-white/[0.03] space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-indigo-400" /> Event Day Run of Show
                </h3>
                <div className="space-y-3">
                  {timeline.map((cue) => (
                    <div key={cue.id} className="flex gap-3 p-3 rounded-xl bg-black/30 border border-white/5">
                      <span className="text-xs font-black text-indigo-300 w-16 shrink-0 tabular-nums">
                        {cue.time}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white">{cue.title}</p>
                        <p className="text-[11px] text-zinc-400">
                          {cue.owner}
                          {cue.notes ? ` · ${cue.notes}` : ''}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-5 rounded-2xl border border-white/10 bg-white/[0.03] space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Music2 className="w-4 h-4 text-pink-400" /> DJ Song Requests &amp; Do-Not-Play
                </h3>
                <form onSubmit={handleAddSong} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={songTitle}
                    onChange={(e) => setSongTitle(e.target.value)}
                    placeholder="Song title"
                    className="rounded-xl bg-black/40 border border-white/10 px-3 py-2 text-xs text-white focus:outline-none"
                  />
                  <input
                    type="text"
                    value={songArtist}
                    onChange={(e) => setSongArtist(e.target.value)}
                    placeholder="Artist"
                    className="rounded-xl bg-black/40 border border-white/10 px-3 py-2 text-xs text-white focus:outline-none"
                  />
                  <div className="flex gap-1.5">
                    <select
                      value={songCategory}
                      onChange={(e) => setSongCategory(e.target.value as PortalSongRequest['category'])}
                      className="flex-1 rounded-xl bg-[#14141f] border border-white/10 px-2 py-2 text-xs text-white focus:outline-none"
                    >
                      <option value="Must Play">Must Play</option>
                      <option value="If Possible">If Possible</option>
                      <option value="Do Not Play">Do Not Play</option>
                    </select>
                    <button
                      type="submit"
                      className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </form>

                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {songs.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-black/30 border border-white/5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-white">{s.song}</p>
                        <p className="text-[11px] text-zinc-400">{s.artist}</p>
                      </div>
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                          s.category === 'Must Play'
                            ? 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10'
                            : s.category === 'Do Not Play'
                            ? 'text-rose-300 border-rose-500/30 bg-rose-500/10'
                            : 'text-indigo-300 border-indigo-500/30 bg-indigo-500/10'
                        }`}
                      >
                        {s.category}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 4. PAYMENTS & CONTRACTS */}
          {tab === 'billing' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="p-5 rounded-2xl border border-white/10 bg-white/[0.03] space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-emerald-400" /> Payment Schedule
                  </h3>
                  <span className="text-xs font-black text-emerald-400">
                    ${totalPaid.toLocaleString()} / ${totalBilled.toLocaleString()}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-black/50 rounded-full overflow-hidden border border-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
                    style={{ width: `${paidPct}%` }}
                  />
                </div>
                <div className="space-y-2.5">
                  {invoices.map((inv) => {
                    const isPaid = inv.status.toLowerCase() === 'paid';
                    return (
                      <div
                        key={inv.id}
                        className={`flex items-center justify-between p-3.5 rounded-xl border text-xs ${
                          isPaid ? 'border-white/5 bg-black/20 opacity-65' : 'border-white/10 bg-black/35'
                        }`}
                      >
                        <div>
                          <p className="font-bold text-white">{inv.label}</p>
                          <p className="text-[11px] text-zinc-400">Due {inv.date || 'Scheduled'}</p>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-black text-white tabular-nums">
                            ${inv.amount.toLocaleString()}
                          </span>
                          {isPaid ? (
                            <span className="text-[10px] font-black uppercase text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                              Paid
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handlePayInvoice(inv)}
                              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-[11px] font-bold text-white"
                            >
                              Pay Now
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-1">
                  <span className="flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-emerald-400" /> Secured by Stripe &amp; PayPal
                  </span>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex items-center gap-1 text-zinc-300 hover:text-white font-semibold"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print Summary
                  </button>
                </div>
              </div>

              <div className="p-5 rounded-2xl border border-white/10 bg-white/[0.03] space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-amber-400" /> Agreements &amp; E-Signatures
                </h3>
                <div className="space-y-2.5">
                  {contracts.map((c) => {
                    const isSigned = c.status.toLowerCase() === 'signed';
                    return (
                      <div
                        key={c.id}
                        className="flex items-center justify-between p-3.5 rounded-xl border border-white/10 bg-black/30 text-xs"
                      >
                        <div>
                          <p className="font-bold text-white">{c.name}</p>
                          <p className="text-[11px] text-zinc-400">
                            {isSigned
                              ? `Signed${c.signedBy ? ` by ${c.signedBy}` : ''} · ${c.date}`
                              : `Awaiting signature · ${c.date}`}
                          </p>
                        </div>
                        {isSigned ? (
                          <span className="text-[10px] font-black uppercase text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
                            Signed
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSignModalContract(c)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[11px] font-black text-black"
                          >
                            <Pen className="w-3 h-3" /> Sign Now
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 5. GUESTS & RSVPS */}
          {tab === 'guests' && (
            <div className="p-6 rounded-2xl border border-white/10 bg-white/[0.03] space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-indigo-400" /> Guest &amp; RSVP Overview
                </h3>
                <span className="text-xs text-zinc-400">
                  Target headcount: {eventData.guest_count}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Confirmed Attending', value: guestsSummary.confirmed, color: 'text-emerald-400 border-emerald-500/25 bg-emerald-500/10' },
                  { label: 'Awaiting Response', value: guestsSummary.pending, color: 'text-amber-300 border-amber-500/25 bg-amber-500/10' },
                  { label: 'Declined', value: guestsSummary.declined, color: 'text-zinc-300 border-white/10 bg-white/5' },
                  { label: 'Dietary Notes Logged', value: guestsSummary.dietaryCount, color: 'text-pink-300 border-pink-500/25 bg-pink-500/10' },
                ].map((stat) => (
                  <div key={stat.label} className={`p-4 rounded-2xl border ${stat.color}`}>
                    <p className="text-2xl font-black tabular-nums">{stat.value}</p>
                    <p className="text-[11px] font-semibold mt-1 opacity-85">{stat.label}</p>
                  </div>
                ))}
              </div>
              <div className="p-4 rounded-xl bg-black/35 border border-white/10 flex items-center gap-3 text-xs text-zinc-300">
                <AlertCircle className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>
                  Need to add a VIP table adjustment or update an allergy note? Send a quick note in{' '}
                  <button
                    type="button"
                    onClick={() => setTab('messages')}
                    className="text-indigo-300 underline font-semibold"
                  >
                    Messages &amp; Journal
                  </button>{' '}
                  and your coordinator will sync your floor plan.
                </span>
              </div>
            </div>
          )}

          {/* 6. MESSAGES & JOURNAL */}
          {tab === 'messages' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="p-5 rounded-2xl border border-white/10 bg-white/[0.03] flex flex-col space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-indigo-400" /> Direct Coordinator Chat
                </h3>
                <div className="flex-1 space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`flex ${m.role === 'client' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[82%] p-3 rounded-2xl text-xs ${
                          m.role === 'client'
                            ? 'bg-indigo-600 text-white rounded-br-sm'
                            : 'bg-black/40 border border-white/10 text-zinc-200 rounded-bl-sm'
                        }`}
                      >
                        <p className="text-[10px] font-bold opacity-75 mb-0.5">{m.from}</p>
                        <p className="leading-relaxed">{m.text}</p>
                        <p className="text-[9px] opacity-60 mt-1">{m.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 pt-2 border-t border-white/10">
                  <input
                    type="text"
                    value={msgInput}
                    onChange={(e) => setMsgInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Write to your coordinator…"
                    className="flex-1 rounded-xl bg-black/40 border border-white/10 px-3 py-2 text-xs text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSendMessage}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="p-5 rounded-2xl border border-white/10 bg-white/[0.03] space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-rose-400" /> Private Planning Journal
                </h3>
                <div className="p-3.5 rounded-xl bg-black/35 border border-white/10 space-y-2.5">
                  <textarea
                    rows={2}
                    value={diaryInput}
                    onChange={(e) => setDiaryInput(e.target.value)}
                    placeholder="Capture a milestone, tasting highlight, or note to remember…"
                    className="w-full bg-transparent text-xs text-white placeholder:text-zinc-500 focus:outline-none resize-none"
                  />
                  <div className="flex items-center justify-between">
                    <div className="flex gap-1.5">
                      {(['✨', '😍', '🥂', '😊', '🎉', '😌', '😅'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setDiaryMood(m)}
                          className={`text-base transition-transform ${
                            diaryMood === m ? 'scale-125' : 'opacity-45 hover:opacity-80'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleAddDiary}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white"
                    >
                      Save Moment
                    </button>
                  </div>
                </div>
                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {diary.map((entry) => (
                    <div
                      key={entry.id}
                      className="p-3 rounded-xl bg-black/25 border border-white/5 text-xs"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-bold text-zinc-500">{entry.date}</span>
                        <span>{entry.mood}</span>
                      </div>
                      <p className="text-zinc-200 leading-relaxed">{entry.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Contract E-Sign Modal */}
      {signModalContract && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setSignModalContract(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0e0e16] p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Sign Agreement</h3>
              <button onClick={() => setSignModalContract(null)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-zinc-400">
              Reviewing <strong className="text-white">{signModalContract.name}</strong>. Type your full legal name below to electronically sign.
            </p>
            <input
              type="text"
              autoFocus
              value={signatureInput}
              onChange={(e) => setSignatureInput(e.target.value)}
              placeholder="Full Legal Name"
              className="w-full rounded-xl bg-black/50 border border-white/15 px-3 py-2.5 text-sm font-serif italic text-white focus:outline-none focus:border-indigo-400"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSignModalContract(null)}
                className="px-4 py-2 rounded-xl bg-white/5 text-xs font-semibold text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={signatureInput.trim().length < 2}
                onClick={handleSignContract}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-xs font-bold text-white"
              >
                Confirm &amp; Sign
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Portal Quick Guide Modal */}
      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0e0e16] p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Heart className="w-4 h-4 text-rose-400" /> Welcome to Your Client Portal
              </h3>
              <button onClick={() => setShowGuide(false)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="space-y-2.5 text-xs text-zinc-300">
              <li>• <strong>Customize Theme:</strong> Pick an accent palette in the top bar anytime.</li>
              <li>• <strong>Mood Board Studio:</strong> Pick presets, double-click cards to edit copy, change frames/fonts/rotations, and publish a custom cover image directly to your hero.</li>
              <li>• <strong>Approvals &amp; Contracts:</strong> Sign off on floor plans, submit DJ song requests, sign contracts, and pay installments in one place.</li>
            </ul>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white"
            >
              Got It — Explore Portal
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
