'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import { ListOrdered, Plus, Play, Pause, SkipForward, Clock, Users, AlertTriangle, CheckCircle2, Music, Mic2, Camera, Utensils, GripVertical, Trash2, Edit3, Save, X, ChevronDown, Volume2 } from 'lucide-react';
import { useState, useMemo } from 'react';
import { useAppStore } from '@/lib/store';

// ── Types ────────────────────────────────────────────────────────────────────

type CueStatus = 'completed' | 'active' | 'standby' | 'upcoming';
type CueCategory = 'ceremony' | 'music' | 'catering' | 'photo' | 'speech' | 'transition' | 'custom';

interface CueItem {
  id: string;
  cueNumber: string;
  time: string;
  duration: string;
  label: string;
  category: CueCategory;
  assignedTo: string[];
  notes: string;
  status: CueStatus;
  audioTrack?: string;
  lightingCue?: string;
}

// ── Category Config ──────────────────────────────────────────────────────────

const CAT_CONFIG: Record<CueCategory, { label: string; icon: React.ElementType; color: string; bg: string; border: string }> = {
  ceremony:   { label: 'Ceremony',   icon: LogoIcon,  color: 'text-purple-400',  bg: 'bg-purple-500/10',  border: 'border-purple-500/20' },
  music:      { label: 'Music',      icon: Music,     color: 'text-indigo-400',  bg: 'bg-indigo-500/10',  border: 'border-indigo-500/20' },
  catering:   { label: 'Catering',   icon: Utensils,  color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/20' },
  photo:      { label: 'Photo/Video', icon: Camera,    color: 'text-rose-400',    bg: 'bg-rose-500/10',    border: 'border-rose-500/20' },
  speech:     { label: 'Speech',     icon: Mic2,      color: 'text-sky-400',     bg: 'bg-sky-500/10',     border: 'border-sky-500/20' },
  transition: { label: 'Transition', icon: SkipForward, color: 'text-zinc-400',  bg: 'bg-zinc-500/10',    border: 'border-zinc-500/20' },
  custom:     { label: 'Custom',     icon: ListOrdered, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
};

const STATUS_STYLE: Record<CueStatus, { color: string; bg: string; border: string; label: string }> = {
  completed: { color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', label: 'Done' },
  active:    { color: 'text-indigo-400',  bg: 'bg-indigo-500/20',  border: 'border-indigo-500/30',  label: 'NOW' },
  standby:   { color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/20',   label: 'Standby' },
  upcoming:  { color: 'text-zinc-500',    bg: 'bg-zinc-500/10',    border: 'border-zinc-500/20',    label: 'Upcoming' },
};

// ── Mock ROS Data ────────────────────────────────────────────────────────────

const INITIAL_CUES: CueItem[] = [
  { id: 'cue1',  cueNumber: 'Q1',   time: '3:30 PM', duration: '30 min', label: 'Vendor Load-In & Sound Check',  category: 'transition', assignedTo: ['All Vendors', 'DJ Marcus'], notes: 'Confirm AV levels with venue coordinator', status: 'completed' },
  { id: 'cue2',  cueNumber: 'Q2',   time: '3:55 PM', duration: '5 min',  label: 'Bridal Party Final Positions',  category: 'ceremony',   assignedTo: ['Coordinator', 'Photographer'], notes: 'Check boutonnières and bouquets', status: 'completed' },
  { id: 'cue3',  cueNumber: 'Q3',   time: '4:00 PM', duration: '2 min',  label: 'Processional Music Starts',     category: 'music',      assignedTo: ['DJ Marcus'], notes: '', status: 'completed', audioTrack: 'Canon in D — Pachelbel', lightingCue: 'Warm wash → Ceremony preset' },
  { id: 'cue4',  cueNumber: 'Q4',   time: '4:02 PM', duration: '25 min', label: 'Ceremony',                      category: 'ceremony',   assignedTo: ['Officiant', 'Photographer'], notes: 'Ring bearer enters at 4:08', status: 'active' },
  { id: 'cue5',  cueNumber: 'Q5',   time: '4:27 PM', duration: '1 min',  label: 'The Kiss & Recessional',        category: 'music',      assignedTo: ['DJ Marcus', 'Photographer'], notes: '', status: 'standby', audioTrack: 'Signed, Sealed, Delivered — Stevie Wonder' },
  { id: 'cue6',  cueNumber: 'Q6',   time: '4:30 PM', duration: '60 min', label: 'Cocktail Hour',                 category: 'catering',   assignedTo: ['Elite Catering', 'Bartenders'], notes: 'Passed hors d\'oeuvres + signature cocktails', status: 'upcoming' },
  { id: 'cue7',  cueNumber: 'Q7',   time: '4:30 PM', duration: '30 min', label: 'Couple + Family Portraits',     category: 'photo',      assignedTo: ['Photographer', 'Videographer'], notes: 'Shot list in event folder. Golden hour at 5:15.', status: 'upcoming' },
  { id: 'cue8',  cueNumber: 'Q8',   time: '5:30 PM', duration: '5 min',  label: 'Grand Entrance Announcement',   category: 'music',      assignedTo: ['DJ Marcus', 'MC'], notes: 'Introduce wedding party first, then couple', status: 'upcoming', audioTrack: 'Crazy in Love — Beyoncé', lightingCue: 'Dance floor spots + fog' },
  { id: 'cue9',  cueNumber: 'Q9',   time: '5:35 PM', duration: '5 min',  label: 'Best Man Toast',                category: 'speech',     assignedTo: ['Best Man', 'DJ Marcus'], notes: 'Have backup mic ready', status: 'upcoming' },
  { id: 'cue10', cueNumber: 'Q10',  time: '5:45 PM', duration: '60 min', label: 'Dinner Service',                category: 'catering',   assignedTo: ['Elite Catering'], notes: 'Table service, 3-course. Dietary cards at each seat.', status: 'upcoming' },
  { id: 'cue11', cueNumber: 'Q11',  time: '7:00 PM', duration: '5 min',  label: 'First Dance',                   category: 'music',      assignedTo: ['DJ Marcus', 'Photographer'], notes: '', status: 'upcoming', audioTrack: 'Thinking Out Loud — Ed Sheeran', lightingCue: 'Single spot, warm amber' },
  { id: 'cue12', cueNumber: 'Q12',  time: '7:10 PM', duration: '5 min',  label: 'Parent Dances',                 category: 'music',      assignedTo: ['DJ Marcus'], notes: 'Father/Daughter then Mother/Son', status: 'upcoming' },
  { id: 'cue13', cueNumber: 'Q13',  time: '7:20 PM', duration: '10 min', label: 'Cake Cutting',                  category: 'ceremony',   assignedTo: ['Coordinator', 'Photographer', 'Baker'], notes: 'Cake spotlight + announce. Save top tier.', status: 'upcoming' },
  { id: 'cue14', cueNumber: 'Q14',  time: '7:30 PM', duration: '120 min',label: 'Open Dance Floor',              category: 'music',      assignedTo: ['DJ Marcus'], notes: 'Follow must-play list. No "Do Not Play" tracks.', status: 'upcoming', lightingCue: 'Full dance floor wash + strobes' },
  { id: 'cue15', cueNumber: 'Q15',  time: '9:45 PM', duration: '15 min', label: 'Sparkler Send-Off',             category: 'transition', assignedTo: ['Coordinator', 'All Staff'], notes: 'Distribute sparklers at 9:30. Light on coordinator signal.', status: 'upcoming' },
];

// ── Add Cue Form ─────────────────────────────────────────────────────────────

function AddCueForm({ onSave, onCancel, nextNumber }: { onSave: (cue: CueItem) => void; onCancel: () => void; nextNumber: number }) {
  const [label, setLabel]       = useState('');
  const [time, setTime]         = useState('');
  const [duration, setDuration] = useState('5 min');
  const [cat, setCat]           = useState<CueCategory>('custom');
  const [assigned, setAssigned] = useState('');
  const [notes, setNotes]       = useState('');

  const inputCls = 'w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50';

  const save = () => {
    if (!label.trim() || !time.trim()) return;
    onSave({
      id: `cue_${Date.now()}`,
      cueNumber: `Q${nextNumber}`,
      time: time.trim(),
      duration,
      label: label.trim(),
      category: cat,
      assignedTo: assigned.split(',').map(s => s.trim()).filter(Boolean),
      notes,
      status: 'upcoming',
    });
  };

  return (
    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
      className="overflow-hidden">
      <div className="p-4 border border-indigo-500/20 bg-indigo-500/5 rounded-xl space-y-3 mt-2">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input value={label} onChange={e => setLabel(e.target.value)} placeholder="Cue label…" className={inputCls} />
          <input value={time} onChange={e => setTime(e.target.value)} placeholder="e.g. 5:30 PM" className={inputCls} />
          <input value={duration} onChange={e => setDuration(e.target.value)} placeholder="e.g. 10 min" className={inputCls} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(CAT_CONFIG) as CueCategory[]).map(c => {
            const cc = CAT_CONFIG[c];
            return (
              <button key={c} onClick={() => setCat(c)}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                  cat === c ? `${cc.bg} ${cc.border} ${cc.color}` : 'bg-transparent border-white/10 text-zinc-500'
                }`}>
                {cc.label}
              </button>
            );
          })}
        </div>
        <input value={assigned} onChange={e => setAssigned(e.target.value)} placeholder="Assigned to (comma-separated)…" className={inputCls} />
        <input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Notes (optional)…" className={inputCls} />
        <div className="flex justify-end gap-2">
          <button onClick={onCancel} className="px-3 py-1.5 text-xs text-zinc-400 border border-white/10 rounded-lg hover:bg-white/5 transition-all">Cancel</button>
          <button onClick={save} disabled={!label.trim() || !time.trim()}
            className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-lg text-xs font-bold transition-all">
            Add Cue
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────

export default function RunOfShowPage() {
  const { addToast } = useAppStore();
  const [cues, setCues]         = useState<CueItem[]>(INITIAL_CUES);
  const [showAdd, setShowAdd]   = useState(false);
  const [editing, setEditing]   = useState<string | null>(null);
  const [catFilter, setCatFilter] = useState<CueCategory | 'all'>('all');

  const activeCue   = cues.find(c => c.status === 'active');
  const standbyCue  = cues.find(c => c.status === 'standby');
  const completedN  = cues.filter(c => c.status === 'completed').length;
  const progressPct = Math.round((completedN / cues.length) * 100);

  const filtered = catFilter === 'all' ? cues : cues.filter(c => c.category === catFilter);

  const advanceCue = () => {
    setCues(prev => {
      const activeIdx = prev.findIndex(c => c.status === 'active');
      const standbyIdx = prev.findIndex(c => c.status === 'standby');
      return prev.map((c, i) => {
        if (i === activeIdx) return { ...c, status: 'completed' as CueStatus };
        if (i === standbyIdx) return { ...c, status: 'active' as CueStatus };
        if (standbyIdx >= 0 && i === standbyIdx + 1 && c.status === 'upcoming') return { ...c, status: 'standby' as CueStatus };
        return c;
      });
    });
    addToast('⏭ Advanced to next cue.', 'success');
  };

  const addCue = (cue: CueItem) => {
    setCues(prev => [...prev, cue]);
    setShowAdd(false);
    addToast(`Cue ${cue.cueNumber} added.`, 'success');
  };

  const deleteCue = (id: string) => {
    setCues(prev => prev.filter(c => c.id !== id));
    addToast('Cue removed.', 'info');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
            <ListOrdered className="w-8 h-8 text-rose-400" />
            Run of Show
          </h1>
          <p className="text-zinc-400 mt-1">Smith-Johnson Wedding · Oct 15, 2026 · The Grand Estate</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowAdd(s => !s)}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl text-sm font-bold transition-all">
            <Plus className="w-4 h-4" /> Add Cue
          </button>
          <button onClick={advanceCue} disabled={!activeCue}
            className="flex items-center gap-2 px-5 py-2 bg-rose-500 hover:bg-rose-400 disabled:opacity-40 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-rose-500/20">
            <SkipForward className="w-4 h-4" /> Advance
          </button>
        </div>
      </div>

      {/* Live Status Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Now Playing */}
        <div className="md:col-span-2 p-5 border border-indigo-500/30 rounded-2xl bg-indigo-500/5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" /> Now
            </span>
            <span className="text-[10px] text-zinc-500">{activeCue?.time}</span>
          </div>
          <p className="text-lg font-bold text-white">{activeCue?.label || 'No active cue'}</p>
          <div className="flex items-center gap-3 flex-wrap">
            {activeCue?.assignedTo.map(a => (
              <span key={a} className="text-[10px] font-bold text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20">
                {a}
              </span>
            ))}
            {activeCue?.audioTrack && (
              <span className="text-[10px] text-purple-400 flex items-center gap-1">
                <Volume2 className="w-3 h-3" /> {activeCue.audioTrack}
              </span>
            )}
          </div>
          {standbyCue && (
            <div className="flex items-center gap-2 pt-2 border-t border-white/5">
              <span className="text-[9px] font-black text-amber-400 uppercase tracking-widest">On Deck:</span>
              <span className="text-xs text-zinc-300">{standbyCue.label} ({standbyCue.time})</span>
            </div>
          )}
        </div>

        {/* Progress */}
        <div className="p-5 border border-white/10 rounded-2xl bg-white/5 flex flex-col justify-center items-center gap-3">
          <div className="relative w-20 h-20">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
              <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="6" />
              <circle cx="40" cy="40" r="34" fill="none" stroke="#6366f1" strokeWidth="6"
                strokeDasharray={`${2 * Math.PI * 34}`}
                strokeDashoffset={`${2 * Math.PI * 34 * (1 - progressPct / 100)}`}
                strokeLinecap="round" className="transition-all duration-700" />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-lg font-black text-white">{progressPct}%</span>
            </div>
          </div>
          <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">{completedN}/{cues.length} Cues</p>
        </div>
      </div>

      {/* Category Filters */}
      <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1">
        <button onClick={() => setCatFilter('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold border whitespace-nowrap transition-all ${
            catFilter === 'all' ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300' : 'border-white/10 text-zinc-500 hover:border-white/20'
          }`}>
          All ({cues.length})
        </button>
        {(Object.keys(CAT_CONFIG) as CueCategory[]).map(cat => {
          const cc = CAT_CONFIG[cat];
          const count = cues.filter(c => c.category === cat).length;
          if (count === 0) return null;
          return (
            <button key={cat} onClick={() => setCatFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border whitespace-nowrap transition-all flex items-center gap-1.5 ${
                catFilter === cat ? `${cc.bg} ${cc.border} ${cc.color}` : 'border-white/10 text-zinc-500 hover:border-white/20'
              }`}>
              <cc.icon className="w-3 h-3" /> {cc.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Add Cue Form */}
      <AnimatePresence>
        {showAdd && <AddCueForm onSave={addCue} onCancel={() => setShowAdd(false)} nextNumber={cues.length + 1} />}
      </AnimatePresence>

      {/* Cue Sheet */}
      <div className="space-y-1.5">
        {filtered.map((cue, i) => {
          const cc = CAT_CONFIG[cue.category];
          const ss = STATUS_STYLE[cue.status];
          const CatIcon = cc.icon;

          return (
            <motion.div key={cue.id}
              initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.02 }}
              className={`flex items-stretch rounded-xl border transition-all group ${
                cue.status === 'active'
                  ? 'border-indigo-500/40 bg-indigo-500/5 shadow-lg shadow-indigo-500/10'
                  : cue.status === 'completed'
                    ? 'border-white/5 bg-black/20 opacity-60'
                    : cue.status === 'standby'
                      ? 'border-amber-500/20 bg-amber-500/5'
                      : 'border-white/10 bg-white/[0.02] hover:border-white/15'
              }`}>
              {/* Status indicator bar */}
              <div className={`w-1 shrink-0 rounded-l-xl ${
                cue.status === 'active' ? 'bg-indigo-500' :
                cue.status === 'standby' ? 'bg-amber-500' :
                cue.status === 'completed' ? 'bg-emerald-500' : 'bg-transparent'
              }`} />

              <div className="flex-1 flex items-center justify-between p-3.5 pl-3 min-w-0">
                <div className="flex items-center gap-3 min-w-0">
                  {/* Cue number */}
                  <span className={`text-[10px] font-black w-8 text-center shrink-0 ${ss.color}`}>
                    {cue.cueNumber}
                  </span>
                  {/* Time */}
                  <span className="text-xs font-bold text-zinc-400 w-16 shrink-0">{cue.time}</span>
                  {/* Category */}
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${cc.bg} border ${cc.border}`}>
                    <CatIcon className={`w-3.5 h-3.5 ${cc.color}`} />
                  </div>
                  {/* Label + details */}
                  <div className="min-w-0">
                    <p className={`text-sm font-semibold truncate ${cue.status === 'completed' ? 'text-zinc-500 line-through' : 'text-white'}`}>
                      {cue.label}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <span className="text-[9px] text-zinc-600">{cue.duration}</span>
                      {cue.assignedTo.map(a => (
                        <span key={a} className="text-[9px] text-zinc-500">{a}</span>
                      ))}
                      {cue.audioTrack && (
                        <span className="text-[9px] text-purple-400/70 flex items-center gap-0.5">
                          <Music className="w-2 h-2" /> {cue.audioTrack}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right side — status + actions */}
                <div className="flex items-center gap-2 shrink-0 ml-3">
                  <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border ${ss.color} ${ss.bg} ${ss.border}`}>
                    {ss.label}
                  </span>
                  <button onClick={() => deleteCue(cue.id)}
                    className="p-1 opacity-0 group-hover:opacity-100 text-zinc-600 hover:text-red-400 transition-all rounded-lg hover:bg-red-500/10">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Zynn AI note */}
      <div className="flex items-start gap-3 p-4 bg-black/20 border border-white/5 rounded-2xl">
        <LogoIcon className="w-4 h-4 text-purple-400 mt-0.5 shrink-0" />
        <p className="text-[11px] text-zinc-500">
          <span className="text-purple-400 font-bold">Zynn AI:</span>{' '}
          Run of Show syncs to all assigned staff dashboards in real-time. When you advance a cue,
          the DJ Booth, Vendor Portal, and Coordinator view update simultaneously. Audio and lighting
          cues are pushed to the DJ Booth for seamless transitions.
        </p>
      </div>
    </div>
  );
}
