'use client';

/**
 * components/ros/MobileLiveTimeline.tsx
 *
 * Mobile-first Live Timeline (Run of Show) for upQue PWA.
 *
 * Architecture:
 * ─ Sticky "NOW" line bisects the viewport — active cue anchors to it.
 * ─ Each CueCard is draggable via Framer Motion useDragControls.
 *   • Swipe right (≥80px) → markComplete   (green flash)
 *   • Swipe left  (≥80px) → delayTask(15m) (amber flash + iQue indicator)
 * ─ Tapping any card opens an action Bottom Sheet.
 * ─ iQue cascade state is surfaced via a pill banner.
 */

import React, { useRef, useCallback, useState } from 'react';
import {
  motion,
  useMotionValue,
  useTransform,
  useAnimate,
  AnimatePresence,
  PanInfo,
} from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  Music,
  Lightbulb,
  Users,
  ChevronRight,
  SkipForward,
  Undo2,
  Sparkles,
  Mic2,
  Camera,
  Utensils,
  ListOrdered,
  Info,
  X,
} from 'lucide-react';
import { useRunOfShow, CueItem, CueStatus, CueCategory } from '@/hooks/useRunOfShow';

// ── Category visual config ────────────────────────────────────────────────────

const CAT: Record<
  CueCategory,
  { icon: React.ElementType; color: string; bg: string; border: string; label: string }
> = {
  ceremony:   { icon: ListOrdered, color: 'text-purple-400',  bg: 'bg-purple-500/15',  border: 'border-purple-500/25',  label: 'Ceremony'   },
  music:      { icon: Music,       color: 'text-indigo-400',  bg: 'bg-indigo-500/15',  border: 'border-indigo-500/25',  label: 'Music'      },
  catering:   { icon: Utensils,    color: 'text-amber-400',   bg: 'bg-amber-500/15',   border: 'border-amber-500/25',   label: 'Catering'   },
  photo:      { icon: Camera,      color: 'text-rose-400',    bg: 'bg-rose-500/15',    border: 'border-rose-500/25',    label: 'Photo'      },
  speech:     { icon: Mic2,        color: 'text-sky-400',     bg: 'bg-sky-500/15',     border: 'border-sky-500/25',     label: 'Speech'     },
  transition: { icon: SkipForward, color: 'text-zinc-400',    bg: 'bg-zinc-500/15',    border: 'border-zinc-500/25',    label: 'Transition' },
  custom:     { icon: ListOrdered, color: 'text-emerald-400', bg: 'bg-emerald-500/15', border: 'border-emerald-500/25', label: 'Custom'     },
};

const STATUS_RING: Record<CueStatus, string> = {
  completed: 'border-emerald-500/30 bg-emerald-500/5',
  active:    'border-indigo-500/50 bg-indigo-500/8 shadow-indigo-500/20 shadow-lg',
  standby:   'border-amber-500/30 bg-amber-500/5',
  upcoming:  'border-white/8 bg-white/[0.02]',
};

const STATUS_DOT: Record<CueStatus, string> = {
  completed: 'bg-emerald-500',
  active:    'bg-indigo-500 animate-pulse',
  standby:   'bg-amber-400',
  upcoming:  'bg-zinc-700',
};

// ── Swipeable Cue Card ────────────────────────────────────────────────────────

interface CueCardProps {
  cue: CueItem;
  isNow: boolean;
  onMarkComplete: (id: string) => void;
  onDelay: (id: string) => void;
  onTap: (cue: CueItem) => void;
}

function CueCard({ cue, isNow, onMarkComplete, onDelay, onTap }: CueCardProps) {
  const x = useMotionValue(0);
  const [scope, animate] = useAnimate();
  const cc = CAT[cue.category];
  const CatIcon = cc.icon;

  // Background hint colours that bleed in as you swipe
  const rightBg = useTransform(x, [0, 80], ['rgba(16,185,129,0)', 'rgba(16,185,129,0.18)']);
  const leftBg  = useTransform(x, [-80, 0], ['rgba(245,158,11,0.18)', 'rgba(245,158,11,0)']);

  const handleDragEnd = useCallback(
    async (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      const THRESHOLD = 72;

      if (info.offset.x > THRESHOLD) {
        // ── Swipe right → complete ───────────────────────────────────────────
        await animate(scope.current, { x: 340, opacity: 0 }, { duration: 0.25 });
        onMarkComplete(cue.id);
        // Reset card position (it will re-render as 'completed')
        x.set(0);
      } else if (info.offset.x < -THRESHOLD) {
        // ── Swipe left → delay ───────────────────────────────────────────────
        await animate(scope.current, { x: -340, opacity: 0 }, { duration: 0.25 });
        onDelay(cue.id);
        x.set(0);
      } else {
        // ── Snap back ────────────────────────────────────────────────────────
        animate(scope.current, { x: 0 }, { type: 'spring', stiffness: 500, damping: 35 });
      }
    },
    [cue.id, onMarkComplete, onDelay, animate, scope, x]
  );

  const isCompleted = cue.status === 'completed';

  return (
    <div ref={scope} className="relative overflow-hidden rounded-2xl touch-pan-y">
      {/* Swipe hint backgrounds */}
      <motion.div
        className="absolute inset-0 rounded-2xl pointer-events-none"
        style={{ backgroundColor: rightBg }}
      />
      <motion.div
        className="absolute inset-0 rounded-2xl pointer-events-none"
        style={{ backgroundColor: leftBg }}
      />

      {/* Swipe action hints */}
      <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
        <motion.div
          className="flex items-center gap-1.5 text-emerald-400"
          style={{ opacity: useTransform(x, [20, 80], [0, 1]) }}
        >
          <CheckCircle2 className="w-5 h-5" />
          <span className="text-xs font-bold">Complete</span>
        </motion.div>
      </div>
      <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none">
        <motion.div
          className="flex items-center gap-1.5 text-amber-400"
          style={{ opacity: useTransform(x, [-80, -20], [1, 0]) }}
        >
          <span className="text-xs font-bold">+15 min</span>
          <Clock className="w-5 h-5" />
        </motion.div>
      </div>

      {/* Card surface */}
      <motion.div
        drag={isCompleted ? false : 'x'}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.15}
        dragMomentum={false}
        onDragEnd={handleDragEnd}
        style={{ x }}
        onClick={() => onTap(cue)}
        className={`
          relative flex items-stretch rounded-2xl border transition-colors cursor-pointer
          active:scale-[0.98] select-none
          ${STATUS_RING[cue.status]}
          ${isNow ? 'ring-2 ring-indigo-500/40 ring-offset-0' : ''}
          ${isCompleted ? 'opacity-45' : ''}
        `}
        whileTap={{ scale: isCompleted ? 1 : 0.98 }}
      >
        {/* Status bar (left edge) */}
        <div className={`w-1 shrink-0 rounded-l-2xl ${STATUS_DOT[cue.status].replace('animate-pulse', '').replace('bg-', 'bg-')}`}
          style={{
            background: cue.status === 'active' ? '#6366f1' :
                        cue.status === 'standby' ? '#f59e0b' :
                        cue.status === 'completed' ? '#10b981' : 'transparent',
          }}
        />

        <div className="flex-1 flex items-center gap-3 p-3.5 min-w-0">
          {/* Time column */}
          <div className="shrink-0 w-14 text-right">
            <p className={`text-[11px] font-bold leading-tight ${isCompleted ? 'text-zinc-600' : 'text-zinc-300'}`}>
              {cue.time}
            </p>
            {cue.delayedBy ? (
              <p className="text-[9px] text-amber-400 font-bold mt-0.5">+{cue.delayedBy}m</p>
            ) : (
              <p className={`text-[9px] mt-0.5 ${isCompleted ? 'text-zinc-700' : 'text-zinc-600'}`}>
                {cue.duration}
              </p>
            )}
          </div>

          {/* Category icon */}
          <div className={`shrink-0 w-8 h-8 rounded-xl flex items-center justify-center ${cc.bg} border ${cc.border}`}>
            <CatIcon className={`w-4 h-4 ${cc.color}`} />
          </div>

          {/* Label + assignees */}
          <div className="flex-1 min-w-0">
            <p className={`text-sm font-semibold leading-snug ${
              isCompleted ? 'line-through text-zinc-600' : 'text-white'
            }`}>
              {cue.label}
            </p>
            {cue.assignedTo.length > 0 && (
              <p className="text-[10px] text-zinc-500 mt-0.5 truncate">
                {cue.assignedTo.join(' · ')}
              </p>
            )}
            {cue.audioTrack && (
              <p className="text-[9px] text-purple-400/80 mt-0.5 flex items-center gap-1 truncate">
                <Music className="w-2.5 h-2.5 shrink-0" />
                {cue.audioTrack}
              </p>
            )}
          </div>

          {/* Status badge + chevron */}
          <div className="shrink-0 flex flex-col items-end gap-1.5">
            {cue.status === 'active' && (
              <span className="text-[8px] font-black uppercase tracking-widest bg-indigo-500 text-white px-2 py-0.5 rounded-full">
                NOW
              </span>
            )}
            {cue.status === 'standby' && (
              <span className="text-[8px] font-black uppercase tracking-widest bg-amber-500/20 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded-full">
                ON DECK
              </span>
            )}
            {cue.status === 'completed' && (
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            )}
            {cue.status === 'upcoming' && (
              <ChevronRight className="w-4 h-4 text-zinc-700" />
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// ── Cue Detail Bottom Sheet ───────────────────────────────────────────────────

interface CueSheetProps {
  cue: CueItem;
  onClose: () => void;
  onMarkComplete: (id: string) => void;
  onDelay: (id: string) => void;
}

function CueDetailSheet({ cue, onClose, onMarkComplete, onDelay }: CueSheetProps) {
  const cc = CAT[cue.category];
  const CatIcon = cc.icon;

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Scrim */}
      <motion.div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Sheet */}
      <motion.div
        className="relative w-full bg-[#0d0d12] border-t border-white/10 rounded-t-3xl pb-safe overflow-hidden"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 400, damping: 40 }}
        drag="y"
        dragConstraints={{ top: 0 }}
        dragElastic={{ top: 0, bottom: 0.4 }}
        onDragEnd={(_, info) => { if (info.offset.y > 80) onClose(); }}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-white/20" />
        </div>

        {/* Header */}
        <div className="flex items-start gap-3 px-5 pt-3 pb-4">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${cc.bg} border ${cc.border} shrink-0`}>
            <CatIcon className={`w-5 h-5 ${cc.color}`} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white font-bold text-base leading-snug">{cue.label}</p>
            <p className="text-zinc-500 text-xs mt-0.5">{cue.time} · {cue.duration} · {cc.label}</p>
          </div>
          <button onClick={onClose} className="p-2 text-zinc-500 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="border-t border-white/5" />

        {/* Details */}
        <div className="px-5 py-4 space-y-4">
          {cue.assignedTo.length > 0 && (
            <div className="flex items-start gap-3">
              <Users className="w-4 h-4 text-zinc-500 mt-0.5 shrink-0" />
              <div className="flex flex-wrap gap-1.5">
                {cue.assignedTo.map(a => (
                  <span key={a} className="text-xs font-semibold text-zinc-300 bg-white/5 border border-white/10 px-2.5 py-1 rounded-full">
                    {a}
                  </span>
                ))}
              </div>
            </div>
          )}
          {cue.audioTrack && (
            <div className="flex items-center gap-3">
              <Music className="w-4 h-4 text-purple-400 shrink-0" />
              <p className="text-sm text-purple-300">{cue.audioTrack}</p>
            </div>
          )}
          {cue.lightingCue && (
            <div className="flex items-center gap-3">
              <Lightbulb className="w-4 h-4 text-yellow-400 shrink-0" />
              <p className="text-sm text-yellow-300">{cue.lightingCue}</p>
            </div>
          )}
          {cue.notes && (
            <div className="flex items-start gap-3">
              <Info className="w-4 h-4 text-zinc-500 mt-0.5 shrink-0" />
              <p className="text-sm text-zinc-400 leading-relaxed">{cue.notes}</p>
            </div>
          )}
          {cue.delayedBy && (
            <div className="flex items-center gap-3 py-2 px-3 bg-amber-500/8 rounded-xl border border-amber-500/20">
              <Clock className="w-4 h-4 text-amber-400 shrink-0" />
              <p className="text-sm text-amber-300 font-semibold">
                Delayed +{cue.delayedBy} min by iQue
              </p>
            </div>
          )}
        </div>

        {/* Actions — thumb zone */}
        {cue.status !== 'completed' && (
          <div className="px-5 pb-6 flex gap-3">
            <button
              onClick={() => { onDelay(cue.id); onClose(); }}
              className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 font-bold text-sm active:scale-95 transition-transform"
            >
              <Clock className="w-4 h-4" />
              +15 min
            </button>
            <button
              onClick={() => { onMarkComplete(cue.id); onClose(); }}
              className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold text-sm active:scale-95 transition-transform"
            >
              <CheckCircle2 className="w-4 h-4" />
              Complete
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

// ── NOW Line ─────────────────────────────────────────────────────────────────

function NowLine() {
  return (
    <div className="relative flex items-center gap-3 py-1 pointer-events-none select-none">
      <div className="flex items-center gap-2 shrink-0">
        <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.8)] animate-pulse" />
        <span className="text-[10px] font-black uppercase tracking-[0.15em] text-indigo-400">
          Now
        </span>
      </div>
      <div className="flex-1 h-px bg-gradient-to-r from-indigo-500/60 via-indigo-500/20 to-transparent" />
    </div>
  );
}

// ── Live Progress Ring ────────────────────────────────────────────────────────

function ProgressRing({ pct, count, total }: { pct: number; count: number; total: number }) {
  const r = 30;
  const circ = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-3">
      <div className="relative w-14 h-14">
        <svg className="w-14 h-14 -rotate-90" viewBox="0 0 72 72">
          <circle cx="36" cy="36" r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="5" />
          <circle
            cx="36" cy="36" r={r} fill="none"
            stroke="#6366f1" strokeWidth="5"
            strokeDasharray={circ}
            strokeDashoffset={circ * (1 - pct / 100)}
            strokeLinecap="round"
            className="transition-all duration-700"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xs font-black text-white">{pct}%</span>
        </div>
      </div>
      <div>
        <p className="text-sm font-bold text-white">{count}/{total}</p>
        <p className="text-[10px] text-zinc-500 uppercase tracking-wider">Cues Done</p>
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function MobileLiveTimeline() {
  const {
    cues,
    activeCue,
    standbyCue,
    completedCount,
    progressPct,
    markComplete,
    delayTask,
    advanceCue,
    undoLast,
    canUndo,
    iQueWorking,
  } = useRunOfShow();

  const [selectedCue, setSelectedCue] = useState<CueItem | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Determine which cue is the "NOW" anchor
  const nowCueId = activeCue?.id ?? standbyCue?.id;

  return (
    <div className="flex flex-col h-screen bg-[#080810] text-white overflow-hidden">

      {/* ── Sticky header ──────────────────────────────────────────────────── */}
      <div className="shrink-0 px-4 pt-safe pt-4 pb-3 bg-[#080810]/90 backdrop-blur-xl border-b border-white/5 space-y-3">

        {/* Event title + progress */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-black text-white tracking-tight">Run of Show</h1>
            <p className="text-[11px] text-zinc-500 mt-0.5">Smith-Johnson Wedding · Oct 15</p>
          </div>
          <ProgressRing pct={progressPct} count={completedCount} total={cues.length} />
        </div>

        {/* Active cue banner */}
        {activeCue && (
          <div className="flex items-center gap-3 px-3.5 py-2.5 bg-indigo-500/10 border border-indigo-500/25 rounded-2xl">
            <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-black uppercase tracking-widest text-indigo-400">Live Now</p>
              <p className="text-sm font-bold text-white truncate">{activeCue.label}</p>
            </div>
            {standbyCue && (
              <div className="text-right shrink-0">
                <p className="text-[9px] text-amber-400 font-bold uppercase tracking-wider">On Deck</p>
                <p className="text-[11px] text-zinc-300 truncate max-w-[100px]">{standbyCue.label}</p>
              </div>
            )}
          </div>
        )}

        {/* iQue working indicator */}
        <AnimatePresence>
          {iQueWorking && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 px-3 py-2 bg-purple-500/10 border border-purple-500/20 rounded-xl overflow-hidden"
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-400 animate-spin" />
              <p className="text-[11px] font-bold text-purple-300">
                iQue cascading schedule delay…
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Swipe hint strip ───────────────────────────────────────────────── */}
      <div className="shrink-0 flex items-center justify-between px-5 py-1.5 bg-[#080810]">
        <div className="flex items-center gap-1.5 text-emerald-400/50">
          <CheckCircle2 className="w-3 h-3" />
          <span className="text-[9px] font-bold uppercase tracking-wide">Swipe right to complete</span>
        </div>
        <div className="flex items-center gap-1.5 text-amber-400/50">
          <span className="text-[9px] font-bold uppercase tracking-wide">Delay +15m</span>
          <Clock className="w-3 h-3" />
        </div>
      </div>

      {/* ── Timeline feed ──────────────────────────────────────────────────── */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto overscroll-contain px-4 pb-nav-safe space-y-2 pt-1"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {cues.map((cue, idx) => {
          const isNow = cue.id === nowCueId;
          const prevStatus = idx > 0 ? cues[idx - 1].status : null;
          const showNowLine = isNow || (prevStatus === 'completed' && cue.status !== 'completed');

          return (
            <React.Fragment key={cue.id}>
              {showNowLine && <NowLine />}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.025, type: 'spring', stiffness: 400, damping: 35 }}
              >
                <CueCard
                  cue={cue}
                  isNow={isNow}
                  onMarkComplete={markComplete}
                  onDelay={delayTask}
                  onTap={setSelectedCue}
                />
              </motion.div>
            </React.Fragment>
          );
        })}

        {/* Bottom breathing room */}
        <div className="h-4" />
      </div>

      {/* ── Fixed action strip (thumb zone) ───────────────────────────────── */}
      <div
        className="shrink-0 flex items-center gap-3 px-4 py-3 bg-[#0d0d14]/95 backdrop-blur-xl border-t border-white/5"
        style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}
      >
        <button
          onClick={undoLast}
          disabled={!canUndo}
          className="flex items-center justify-center w-11 h-11 rounded-2xl bg-white/5 border border-white/10 text-zinc-400 disabled:opacity-30 active:scale-90 transition-transform"
          aria-label="Undo last action"
        >
          <Undo2 className="w-4 h-4" />
        </button>

        <button
          onClick={advanceCue}
          disabled={!activeCue}
          className="flex-1 flex items-center justify-center gap-2 h-11 rounded-2xl bg-indigo-600 disabled:opacity-35 text-white font-bold text-sm active:scale-95 transition-transform shadow-lg shadow-indigo-500/25"
        >
          <SkipForward className="w-4 h-4" />
          Advance Cue
        </button>
      </div>

      {/* ── Cue detail bottom sheet ────────────────────────────────────────── */}
      <AnimatePresence>
        {selectedCue && (
          <CueDetailSheet
            cue={selectedCue}
            onClose={() => setSelectedCue(null)}
            onMarkComplete={(id) => { markComplete(id); setSelectedCue(null); }}
            onDelay={(id) => { delayTask(id); setSelectedCue(null); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
