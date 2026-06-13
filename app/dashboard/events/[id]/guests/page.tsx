'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, UserPlus, Search, CheckCircle2, Clock, XCircle, Mail, Phone, AlertTriangle, Download, Upload, ChevronDown, Filter, Bell, Music, Disc3, ThumbsUp, Radio, Mic2, Plus, X } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/lib/store';
import AddGuestSlideOver from '@/components/guests/AddGuestSlideOver';

type RSVPStatus = 'confirmed' | 'pending' | 'declined' | 'waitlist';
type MealPref   = 'standard' | 'vegetarian' | 'vegan' | 'gluten-free' | 'kosher';

interface Guest {
  id: string;
  name: string;
  email: string;
  phone?: string;
  status: RSVPStatus;
  plusOne: boolean;
  plusOneName?: string;
  meal: MealPref;
  table?: number;
  group: string;
  lastContacted?: string;
}

const MOCK_GUESTS: Guest[] = [
  { id: 'g1',  name: 'James & Rachel Morris',  email: 'james.morris@email.com', phone: '555-0101', status: 'confirmed',  plusOne: true,  plusOneName: 'Rachel Morris',    meal: 'standard',    table: 3,  group: 'Bride Side',   lastContacted: '2d ago' },
  { id: 'g2',  name: 'Patricia Hammond',        email: 'p.hammond@email.com',   phone: '555-0102', status: 'confirmed',  plusOne: false,                                   meal: 'vegetarian',  table: 1,  group: 'Family',       lastContacted: '5d ago' },
  { id: 'g3',  name: 'Darius & Tina Webb',      email: 'dwebb@email.com',                          status: 'pending',    plusOne: true,                                    meal: 'standard',             group: 'Groom Side',   lastContacted: '1d ago' },
  { id: 'g4',  name: 'Sandra Collins',          email: 's.collins@email.com',   phone: '555-0104', status: 'pending',    plusOne: false,                                   meal: 'gluten-free',          group: 'Bride Side',   lastContacted: '3d ago' },
  { id: 'g5',  name: 'Dr. Kevin Park',          email: 'kpark@email.com',       phone: '555-0105', status: 'confirmed',  plusOne: true,  plusOneName: 'Amy Park',          meal: 'standard',    table: 5,  group: 'Groom Side',   lastContacted: '1d ago' },
  { id: 'g6',  name: 'Natalie Torres',          email: 'natalie.t@email.com',                      status: 'pending',    plusOne: false,                                   meal: 'vegan',                group: 'Friend Group', lastContacted: '6d ago' },
  { id: 'g7',  name: 'Robert & Carol Hughes',   email: 'rhughes@email.com',     phone: '555-0107', status: 'confirmed',  plusOne: true,  plusOneName: 'Carol Hughes',      meal: 'standard',    table: 2,  group: 'Family',       lastContacted: '4d ago' },
  { id: 'g8',  name: 'Zoe Andersen',            email: 'zoe.a@email.com',       phone: '555-0108', status: 'declined',   plusOne: false,                                   meal: 'standard',             group: 'Friend Group', lastContacted: '7d ago' },
  { id: 'g9',  name: 'Marcus & Julia Reeves',   email: 'm.reeves@email.com',                       status: 'waitlist',   plusOne: true,                                    meal: 'standard',             group: 'Groom Side',                          },
  { id: 'g10', name: 'Eleanor Watts',            email: 'eleanor@email.com',     phone: '555-0110', status: 'pending',    plusOne: false,                                   meal: 'kosher',               group: 'Family',       lastContacted: '2d ago' },
];

const STATUS_CONFIG: Record<RSVPStatus, { label: string; color: string; bg: string; border: string; icon: React.ElementType }> = {
  confirmed: { label: 'Confirmed', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/25', icon: CheckCircle2 },
  pending:   { label: 'Pending',   color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/25',   icon: Clock        },
  declined:  { label: 'Declined',  color: 'text-red-400',     bg: 'bg-red-500/10',     border: 'border-red-500/25',     icon: XCircle      },
  waitlist:  { label: 'Waitlist',  color: 'text-blue-400',    bg: 'bg-blue-500/10',    border: 'border-blue-500/25',    icon: Users        },
};

const CAPACITY = 150;

// ── Music Request types ───────────────────────────────────────────────────────

interface MusicRequest {
  id: string;
  song: string;
  artist: string;
  requestedBy: string;
  votes: number;
  category: 'Must Play' | 'If Possible' | 'Do Not Play';
  hasVoted: boolean;
}

const MOCK_REQUESTS: MusicRequest[] = [
  { id: 'r1', song: 'Can\'t Help Falling in Love', artist: 'Elvis Presley',    requestedBy: 'Sarah (Bride)',     votes: 12, category: 'Must Play',    hasVoted: false },
  { id: 'r2', song: 'Thinking Out Loud',           artist: 'Ed Sheeran',       requestedBy: 'James Morris',      votes: 9,  category: 'Must Play',    hasVoted: true  },
  { id: 'r3', song: 'Brown Eyed Girl',             artist: 'Van Morrison',      requestedBy: 'Patricia Hammond',  votes: 7,  category: 'If Possible',  hasVoted: false },
  { id: 'r4', song: 'Uptown Funk',                 artist: 'Bruno Mars',        requestedBy: 'Dr. Kevin Park',    votes: 11, category: 'If Possible',  hasVoted: false },
  { id: 'r5', song: 'Wonderwall',                  artist: 'Oasis',             requestedBy: 'Zoe Andersen',      votes: 2,  category: 'Do Not Play',  hasVoted: false },
  { id: 'r6', song: 'September',                   artist: 'Earth Wind & Fire', requestedBy: 'Robert Hughes',     votes: 8,  category: 'If Possible',  hasVoted: false },
  { id: 'r7', song: 'At Last',                     artist: 'Etta James',        requestedBy: 'Eleanor Watts',     votes: 5,  category: 'Must Play',    hasVoted: true  },
];

const REQ_CAT_CONFIG = {
  'Must Play':   { color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
  'If Possible': { color: 'text-indigo-400',  bg: 'bg-indigo-500/10',  border: 'border-indigo-500/20'  },
  'Do Not Play': { color: 'text-red-400',     bg: 'bg-red-500/10',     border: 'border-red-500/20'     },
};

// ── Music Request List component ──────────────────────────────────────────────

function MusicRequestList() {
  const [requests, setRequests]   = useState<MusicRequest[]>(MOCK_REQUESTS);
  const [newSong, setNewSong]     = useState('');
  const [newArtist, setNewArtist] = useState('');
  const [newCat, setNewCat]       = useState<MusicRequest['category']>('If Possible');
  const [showAdd, setShowAdd]     = useState(false);
  const [filter, setFilter]       = useState<MusicRequest['category'] | 'All'>('All');

  const filtered = filter === 'All' ? requests : requests.filter(r => r.category === filter);
  const sorted   = [...filtered].sort((a, b) => b.votes - a.votes);

  const vote = (id: string) => {
    setRequests(prev => prev.map(r =>
      r.id === id
        ? { ...r, votes: r.hasVoted ? r.votes - 1 : r.votes + 1, hasVoted: !r.hasVoted }
        : r
    ));
  };

  const addRequest = () => {
    if (!newSong.trim() || !newArtist.trim()) return;
    const req: MusicRequest = {
      id: Date.now().toString(),
      song: newSong.trim(),
      artist: newArtist.trim(),
      requestedBy: 'Coordinator',
      votes: 0,
      category: newCat,
      hasVoted: false,
    };
    setRequests(prev => [...prev, req]);
    setNewSong('');
    setNewArtist('');
    setShowAdd(false);
  };

  return (
    <div className="p-6 border border-white/10 rounded-2xl bg-white/5 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Music className="w-4 h-4 text-purple-400" />
            Music Request List
          </h2>
          <p className="text-[11px] text-zinc-500 mt-0.5">
            {requests.filter(r => r.category === 'Must Play').length} must-plays · shared with DJ
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(['All', 'Must Play', 'If Possible', 'Do Not Play'] as const).map(cat => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border whitespace-nowrap transition-all ${
                filter === cat
                  ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300'
                  : 'bg-transparent border-white/10 text-zinc-500 hover:border-white/20'
              }`}
            >
              {cat}
            </button>
          ))}
          <button
            onClick={() => setShowAdd(!showAdd)}
            className="flex items-center gap-1 px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-[10px] font-black transition-all"
          >
            <Plus className="w-3 h-3" /> Add
          </button>
        </div>
      </div>

      {/* Add form */}
      <AnimatePresence>
        {showAdd && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-4 border border-indigo-500/20 bg-indigo-500/5 rounded-xl space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newSong}
                  onChange={e => setNewSong(e.target.value)}
                  placeholder="Song name..."
                  className="bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50"
                />
                <input
                  type="text"
                  value={newArtist}
                  onChange={e => setNewArtist(e.target.value)}
                  placeholder="Artist..."
                  className="bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50"
                />
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {(['Must Play', 'If Possible', 'Do Not Play'] as const).map(cat => {
                  const c = REQ_CAT_CONFIG[cat];
                  return (
                    <button
                      key={cat}
                      onClick={() => setNewCat(cat)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                        newCat === cat ? `${c.bg} ${c.border} ${c.color}` : 'bg-transparent border-white/10 text-zinc-500'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
                <button
                  onClick={addRequest}
                  className="ml-auto px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-black transition-all"
                >
                  Add Request
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Request list — sorted by votes */}
      <div className="space-y-2">
        {sorted.map((req, i) => {
          const c = REQ_CAT_CONFIG[req.category];
          return (
            <motion.div
              key={req.id}
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.04 }}
              className={`flex items-center gap-3 p-3 rounded-xl border transition-all group ${
                req.category === 'Do Not Play'
                  ? 'border-red-500/20 bg-red-500/5 opacity-60'
                  : 'border-white/10 bg-black/20 hover:border-white/20'
              }`}
            >
              {/* Rank */}
              <div className="w-5 text-center shrink-0">
                <span className="text-[10px] font-black text-zinc-600">#{i + 1}</span>
              </div>

              {/* Song info */}
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-bold truncate ${
                  req.category === 'Do Not Play' ? 'text-zinc-500 line-through' : 'text-white'
                }`}>{req.song}</p>
                <p className="text-[10px] text-zinc-500 truncate">{req.artist} · requested by {req.requestedBy}</p>
              </div>

              {/* Category badge */}
              <span className={`hidden sm:block text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border shrink-0 ${c.color} ${c.bg} ${c.border}`}>
                {req.category}
              </span>

              {/* Vote button */}
              <button
                onClick={() => vote(req.id)}
                disabled={req.category === 'Do Not Play'}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black border transition-all shrink-0 disabled:opacity-30 ${
                  req.hasVoted
                    ? 'bg-purple-500/20 border-purple-500/30 text-purple-300'
                    : 'bg-white/5 border-white/10 text-zinc-400 hover:border-purple-500/30 hover:text-purple-300'
                }`}
              >
                <ThumbsUp className="w-3 h-3" />
                {req.votes}
              </button>
            </motion.div>
          );
        })}
      </div>

      {/* Zynn AI note */}
      <div className="flex items-start gap-2 p-3 bg-black/20 border border-white/5 rounded-xl">
        <LogoIcon className="w-3.5 h-3.5 text-purple-400 mt-0.5 shrink-0" />
        <p className="text-[11px] text-zinc-500">
          <span className="text-purple-400 font-bold">Zynn AI:</span> Music requests automatically sync to the DJ Booth playlist.
          {' '}"Must Play" tracks are pinned at the top. {requests.filter(r => r.category === 'Do Not Play').length} do-not-play tracks flagged.
        </p>
      </div>
    </div>
  );
}

export default function RSVPPage() {
  const { addToast, role } = useAppStore();
  const router = useRouter();
  const [search, setSearch]       = useState('');
  const [filter, setFilter]       = useState<RSVPStatus | 'all'>('all');
  const [guests, setGuests]       = useState<Guest[]>(MOCK_GUESTS);
  const [chasing, setChasing]     = useState(false);
  const [addOpen, setAddOpen]     = useState(false);
  const csvImportRef              = useRef<HTMLInputElement>(null);

  // Redirect Client role to their portal (defer to avoid blank flash)
  useEffect(() => {
    if (role === 'Client') {
      router.replace('/dashboard/events/1/portal');
    }
  }, [role, router]);

  // Guests filtered *before* any early return so hooks are always called consistently
  const filtered = guests.filter(g => {
    const matchSearch = g.name.toLowerCase().includes(search.toLowerCase()) ||
                        g.email.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || g.status === filter;
    return matchSearch && matchFilter;
  });

  if (role === 'Client') {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3 text-zinc-400">
          <LogoIcon className="w-5 h-5 text-indigo-400 animate-spin" />
          <span className="text-sm font-medium">Redirecting to your Event Portal…</span>
        </div>
      </div>
    );
  }

  const confirmed  = guests.filter(g => g.status === 'confirmed');
  const pending    = guests.filter(g => g.status === 'pending');
  const headcount  = confirmed.reduce((n, g) => n + 1 + (g.plusOne ? 1 : 0), 0);
  const capacityPct = Math.round((headcount / CAPACITY) * 100);

  const mealCounts = guests.filter(g => g.status === 'confirmed').reduce((acc, g) => {
    acc[g.meal] = (acc[g.meal] || 0) + 1 + (g.plusOne ? 1 : 0);
    return acc;
  }, {} as Record<MealPref, number>);

  const handleStatusChange = (id: string, status: RSVPStatus) => {
    setGuests(prev => prev.map(g => g.id === id ? { ...g, status } : g));
    addToast(`Guest status updated to ${STATUS_CONFIG[status].label}.`, 'success');
  };

  const handleZynnChase = async () => {
    setChasing(true);
    await new Promise(r => setTimeout(r, 1800));
    setChasing(false);
    addToast(`✉️ Zynn sent reminder emails to ${pending.length} pending guests.`, 'success');
  };

  const handleExportCSV = () => {
    const rows = [
      ['Name', 'Email', 'Phone', 'Status', 'Meal', 'Table', '+1', '+1 Name', 'Group'],
      ...guests.map(g => [g.name, g.email, g.phone ?? '', g.status, g.meal, g.table?.toString() ?? '', g.plusOne ? 'Yes' : 'No', g.plusOneName ?? '', g.group]),
    ];
    const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'guest-list.csv'; a.click();
    URL.revokeObjectURL(url);
    addToast('📥 Guest list exported as CSV.', 'success');
  };

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    addToast(`📂 "${file.name}" imported — parsing guests…`, 'info');
    // Full CSV parse would happen here
    e.target.value = '';
  };

  const handleGuestAdded = (g: { id: string; name: string; email: string; phone: string; meal: string; plusOne: boolean; plusOneName: string; table: string; notes: string; status: string }) => {
    setGuests(prev => [{
      id: g.id, name: g.name, email: g.email, phone: g.phone || undefined,
      status: 'pending' as RSVPStatus, plusOne: g.plusOne, plusOneName: g.plusOneName || undefined,
      meal: (g.meal.toLowerCase().replace(' ', '-') as MealPref) || 'standard',
      table: g.table ? parseInt(g.table) || undefined : undefined,
      group: 'New Guest', lastContacted: 'Just now',
    }, ...prev]);
  };

  return (
    <>
      <AddGuestSlideOver open={addOpen} onClose={() => setAddOpen(false)} onAdded={handleGuestAdded as Parameters<typeof AddGuestSlideOver>[0]['onAdded']} />
      <input ref={csvImportRef} type="file" accept=".csv" className="hidden" onChange={handleImportCSV} />
      <div className="max-w-7xl mx-auto space-y-8">

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
            <Users className="w-8 h-8 text-purple-400" />
            Guest List & RSVP
          </h1>
          <p className="text-zinc-400 mt-1">Smith-Johnson Wedding · Oct 15, 2026</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => csvImportRef.current?.click()}
            className="flex items-center gap-2 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 rounded-xl text-sm font-bold transition-all">
            <Upload className="w-4 h-4" /> <span className="hidden sm:inline">Import</span> CSV
          </button>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 rounded-xl text-sm font-bold transition-all">
            <Download className="w-4 h-4" /> Export
          </button>
          <button
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-2 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20">
            <UserPlus className="w-4 h-4" /> Add Guest
          </button>
        </div>
      </div>

      {/* Zynn Chase Banner — fires when pending > 3 */}
      {pending.length > 3 && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center gap-4">
          <LogoIcon className="w-5 h-5 text-amber-400 shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-bold text-amber-200">Zynn Intelligence: RSVP Chase Recommended</p>
            <p className="text-xs text-amber-500/80 mt-0.5">
              <span className="font-bold text-amber-300">{pending.length} guests</span> haven't responded.
              Your event is in {Math.ceil((new Date('2026-10-15').getTime() - Date.now()) / 86400000)} days — Zynn recommends sending reminders now.
            </p>
          </div>
          <button
            onClick={handleZynnChase}
            disabled={chasing}
            className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-black rounded-xl text-xs font-black uppercase tracking-tight transition-all whitespace-nowrap">
            {chasing ? <><span className="animate-spin inline-block">⏳</span> Sending…</> : <><Bell className="w-3.5 h-3.5" /> Chase RSVPs</>}
          </button>
        </motion.div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Confirmed',    value: confirmed.length,           sub: `${headcount} incl. +1s`,        color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
          { label: 'Pending',      value: pending.length,             sub: 'Need to respond',               color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/20'   },
          { label: 'Declined',     value: guests.filter(g=>g.status==='declined').length, sub: 'Not attending', color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20' },
          { label: 'Capacity',     value: `${capacityPct}%`,          sub: `${headcount} / ${CAPACITY}`,   color: capacityPct > 90 ? 'text-red-400' : 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20' },
        ].map((kpi, i) => (
          <motion.div key={kpi.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
            className={`p-5 rounded-2xl border ${kpi.border} ${kpi.bg} backdrop-blur-sm`}>
            <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-1">{kpi.label}</p>
            <p className={`text-2xl font-black ${kpi.color}`}>{kpi.value}</p>
            <p className="text-[10px] text-zinc-500 mt-1">{kpi.sub}</p>
          </motion.div>
        ))}
      </div>

      {/* Capacity + Meal breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Capacity bar */}
        <div className="lg:col-span-2 p-5 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white">Venue Capacity</h3>
            <span className={`text-xs font-black ${capacityPct > 90 ? 'text-red-400' : 'text-emerald-400'}`}>
              {headcount} / {CAPACITY} seats
            </span>
          </div>
          <div className="w-full h-3 bg-white/5 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${capacityPct}%` }}
              transition={{ duration: 0.8 }}
              className={`h-full rounded-full ${capacityPct > 90 ? 'bg-red-500' : capacityPct > 70 ? 'bg-amber-500' : 'bg-emerald-500'}`}
            />
          </div>
          <div className="flex gap-6 mt-4">
            {(['confirmed','pending','waitlist'] as RSVPStatus[]).map(s => {
              const sc = STATUS_CONFIG[s];
              const count = guests.filter(g => g.status === s).length;
              return (
                <div key={s} className="flex items-center gap-2">
                  <div className={`w-2.5 h-2.5 rounded-full ${sc.bg.replace('/10','/60')}`} />
                  <span className="text-[10px] text-zinc-400">{sc.label}: <span className="font-bold text-white">{count}</span></span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Meal breakdown */}
        <div className="p-5 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
          <h3 className="text-sm font-bold text-white mb-4">Meal Selections</h3>
          <div className="space-y-2">
            {(Object.entries(mealCounts) as [MealPref, number][]).map(([meal, count]) => (
              <div key={meal} className="flex items-center justify-between text-xs">
                <span className="text-zinc-400 capitalize">{meal.replace('-', ' ')}</span>
                <div className="flex items-center gap-2">
                  <div className="w-16 h-1.5 bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-500/60 rounded-full" style={{ width: `${(count / headcount) * 100}%` }} />
                  </div>
                  <span className="font-bold text-white w-4 text-right">{count}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Guest Table */}
      <div className="p-6 border border-white/10 rounded-2xl bg-white/5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-6">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Search guests by name or email…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-zinc-500 shrink-0" />
            {(['all','confirmed','pending','declined','waitlist'] as (RSVPStatus | 'all')[]).map(s => (
              <button key={s}
                onClick={() => setFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                  filter === s
                    ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                    : 'bg-white/5 text-zinc-500 border border-transparent hover:border-white/10 hover:text-zinc-300'
                }`}>
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <AnimatePresence>
            {filtered.map((guest, i) => {
              const sc = STATUS_CONFIG[guest.status];
              const Icon = sc.icon;
              return (
                <motion.div key={guest.id}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="flex items-center justify-between p-4 bg-black/30 rounded-xl border border-white/5 hover:border-white/10 transition-all group"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className={`w-9 h-9 rounded-full ${sc.bg} border ${sc.border} flex items-center justify-center shrink-0`}>
                      <span className={`text-xs font-black ${sc.color}`}>{guest.name[0]}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{guest.name}</p>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-[10px] text-zinc-500 truncate">{guest.email}</span>
                        {guest.table && <span className="text-[10px] font-bold text-zinc-600">Table {guest.table}</span>}
                        <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-md ${sc.bg} ${sc.color} border ${sc.border}`}>
                          {guest.meal.replace('-', ' ')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${sc.bg} border ${sc.border}`}>
                      <Icon className={`w-3 h-3 ${sc.color}`} />
                      <span className={`text-[10px] font-bold ${sc.color}`}>{sc.label}</span>
                    </div>

                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {guest.status !== 'confirmed' && (
                        <button onClick={() => handleStatusChange(guest.id, 'confirmed')}
                          className="p-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-lg transition-all" title="Mark confirmed">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        </button>
                      )}
                      <a href={`mailto:${guest.email}?subject=RSVP Reminder — Smith-Johnson Wedding`}
                        className="p-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-all" title="Email reminder">
                        <Mail className="w-3.5 h-3.5 text-zinc-400" />
                      </a>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Search className="w-8 h-8 text-zinc-700 mb-3" />
              <p className="text-zinc-500 text-sm">No guests match your search.</p>
            </div>
          )}
        </div>
      </div>
      {/* Music Request List */}
      <MusicRequestList />
      </div>
    </>
  );
}
