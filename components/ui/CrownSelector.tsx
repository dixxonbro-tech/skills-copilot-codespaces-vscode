'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';
import { Crown, Star, CheckCircle2 } from 'lucide-react';

/**
 * CrownSelector — "The Crowning" loading/assignment animation.
 * Inspired by the Sorting Hat from Harry Potter, reimagined as
 * an event-themed Crown that "crowns" the top role picks.
 * Used by Coordinators & Staff for role assignment flows.
 */

interface CrownCandidate {
  id: string;
  name: string;
  role: string;
  initials: string;
  score: number; // 0–100 fit score
}

interface CrownSelectorProps {
  candidates: CrownCandidate[];
  eventName?: string;
  onComplete?: (selected: CrownCandidate[]) => void;
  isLoading?: boolean;
}

const CROWN_PHASES = ['Analyzing', 'Evaluating', 'Selecting', 'Crowning'] as const;

function CrownIcon({ size = 48, glowing = false }: { size?: number; glowing?: boolean }) {
  return (
    <motion.div
      className="relative"
      animate={glowing ? { scale: [1, 1.08, 1], rotate: [0, -3, 3, 0] } : {}}
      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
    >
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="crownGrad" x1="0" y1="0" x2="64" y2="64">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="50%" stopColor="#eab308" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
          <filter id="crownGlow">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g filter={glowing ? 'url(#crownGlow)' : undefined}>
          {/* Crown base */}
          <path d="M12 44 L8 20 L20 30 L32 14 L44 30 L56 20 L52 44 Z"
            fill="url(#crownGrad)" stroke="#ca8a04" strokeWidth="1.5" />
          {/* Crown band */}
          <rect x="12" y="44" width="40" height="6" rx="2" fill="#b45309" opacity="0.6" />
          {/* Jewels */}
          <circle cx="32" cy="28" r="3" fill="#ef4444" opacity="0.9" />
          <circle cx="22" cy="34" r="2.5" fill="#3b82f6" opacity="0.9" />
          <circle cx="42" cy="34" r="2.5" fill="#8b5cf6" opacity="0.9" />
          {/* Star tips */}
          <circle cx="8" cy="20" r="2" fill="#fbbf24" />
          <circle cx="32" cy="14" r="2.5" fill="#fbbf24" />
          <circle cx="56" cy="20" r="2" fill="#fbbf24" />
        </g>
      </svg>
      {glowing && (
        <>
          <motion.div
            className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full"
            animate={{ scale: [0, 1, 0], opacity: [0, 1, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, delay: 0 }}
          />
          <motion.div
            className="absolute top-0 left-0 w-2 h-2 bg-amber-300 rounded-full"
            animate={{ scale: [0, 1, 0], opacity: [0, 1, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, delay: 0.5 }}
          />
          <motion.div
            className="absolute -bottom-1 right-2 w-2 h-2 bg-yellow-500 rounded-full"
            animate={{ scale: [0, 1, 0], opacity: [0, 1, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, delay: 1.0 }}
          />
        </>
      )}
    </motion.div>
  );
}

export default function CrownSelector({
  candidates,
  eventName = 'Event',
  onComplete,
  isLoading: externalLoading,
}: CrownSelectorProps) {
  const [phase, setPhase] = useState(0);
  const [isSelecting, setIsSelecting] = useState(false);
  const [crowned, setCrowned] = useState<string[]>([]);
  const [showResults, setShowResults] = useState(false);

  const sorted = [...candidates].sort((a, b) => b.score - a.score);
  const top3 = sorted.slice(0, 3);
  const medalColors = ['from-yellow-400 to-amber-600', 'from-zinc-300 to-zinc-500', 'from-amber-600 to-orange-800'];
  const medalLabels = ['👑 1st', '🥈 2nd', '🥉 3rd'];

  const startCrowning = () => {
    setIsSelecting(true);
    setCrowned([]);
    setShowResults(false);
    setPhase(0);
  };

  useEffect(() => {
    if (!isSelecting) return;
    if (phase < CROWN_PHASES.length) {
      const timer = setTimeout(() => setPhase((p) => p + 1), 1200);
      return () => clearTimeout(timer);
    }
    // After all phases, reveal top 3 one by one
    if (phase === CROWN_PHASES.length) {
      const revealTimers = top3.map((c, i) =>
        setTimeout(() => {
          setCrowned((prev) => [...prev, c.id]);
          if (i === top3.length - 1) {
            setTimeout(() => {
              setShowResults(true);
              setIsSelecting(false);
              onComplete?.(top3);
            }, 800);
          }
        }, i * 700)
      );
      return () => revealTimers.forEach(clearTimeout);
    }
  }, [isSelecting, phase]);

  if (externalLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-4">
        <CrownIcon size={56} glowing />
        <motion.p
          className="text-sm font-bold text-amber-400"
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          Preparing The Crowning...
        </motion.p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
            <Crown className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">The Crowning</h3>
            <p className="text-[10px] text-zinc-500">Role placement for {eventName}</p>
          </div>
        </div>
        {!isSelecting && !showResults && (
          <button
            onClick={startCrowning}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-600 to-yellow-500 hover:from-amber-500 hover:to-yellow-400 text-black rounded-xl text-xs font-black uppercase tracking-tight transition-all shadow-lg shadow-amber-500/20"
          >
            <Crown className="w-3.5 h-3.5" /> Begin Crowning
          </button>
        )}
      </div>

      {/* Selecting Animation */}
      <AnimatePresence>
        {isSelecting && phase < CROWN_PHASES.length && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="flex flex-col items-center py-10 gap-5"
          >
            <CrownIcon size={64} glowing />
            <div className="flex gap-2 mt-2">
              {CROWN_PHASES.map((p, i) => (
                <div key={p} className="flex items-center gap-1.5">
                  <motion.div
                    className={`w-2 h-2 rounded-full ${i <= phase ? 'bg-amber-400' : 'bg-zinc-700'}`}
                    animate={i === phase ? { scale: [1, 1.4, 1] } : {}}
                    transition={{ duration: 0.6, repeat: Infinity }}
                  />
                  <span className={`text-[10px] font-bold uppercase tracking-widest ${i <= phase ? 'text-amber-300' : 'text-zinc-600'}`}>
                    {p}
                  </span>
                </div>
              ))}
            </div>
            <motion.p
              key={phase}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-xs text-zinc-400"
            >
              {phase === 0 && 'Scanning candidate profiles & availability...'}
              {phase === 1 && 'Matching skill sets to event requirements...'}
              {phase === 2 && 'Ranking top performers by fit score...'}
              {phase === 3 && 'Preparing the crown...'}
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Candidates List */}
      {!isSelecting && !showResults && (
        <div className="space-y-2">
          {sorted.map((c, i) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.06 }}
              className="flex items-center justify-between p-3.5 rounded-xl border border-white/10 bg-white/5 hover:border-amber-500/20 transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-[10px] font-black text-white">
                  {c.initials}
                </div>
                <div>
                  <p className="text-xs font-bold text-white">{c.name}</p>
                  <p className="text-[10px] text-zinc-500">{c.role}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-16 h-1.5 bg-black/40 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${c.score}%` }}
                    transition={{ delay: 0.3 + i * 0.1, duration: 0.6 }}
                    className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 rounded-full"
                  />
                </div>
                <span className="text-[10px] font-black text-amber-400 tabular-nums w-8 text-right">{c.score}%</span>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Crowning Reveal */}
      <AnimatePresence>
        {(crowned.length > 0 || showResults) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-3"
          >
            <div className="flex items-center gap-2 mb-2">
              <LogoIcon className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold text-amber-300 uppercase tracking-widest">The Crown&apos;s Selection</span>
            </div>
            {top3.map((c, i) => (
              <AnimatePresence key={c.id}>
                {crowned.includes(c.id) && (
                  <motion.div
                    initial={{ opacity: 0, y: 20, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ type: 'spring', damping: 15 }}
                    className={`relative p-4 rounded-2xl border overflow-hidden ${
                      i === 0
                        ? 'border-amber-500/30 bg-gradient-to-r from-amber-500/10 to-yellow-500/5'
                        : i === 1
                        ? 'border-zinc-400/20 bg-gradient-to-r from-zinc-400/10 to-zinc-300/5'
                        : 'border-orange-600/20 bg-gradient-to-r from-orange-600/10 to-amber-700/5'
                    }`}
                  >
                    {i === 0 && (
                      <motion.div
                        className="absolute inset-0 bg-gradient-to-r from-amber-500/5 to-transparent pointer-events-none"
                        animate={{ opacity: [0.3, 0.6, 0.3] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      />
                    )}
                    <div className="flex items-center justify-between relative z-10">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${medalColors[i]} flex items-center justify-center text-xs font-black text-white shadow-lg`}>
                          {c.initials}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-white">{c.name}</p>
                            <span className="text-xs">{medalLabels[i]}</span>
                          </div>
                          <p className="text-[10px] text-zinc-500">{c.role} · {c.score}% fit</p>
                        </div>
                      </div>
                      {showResults && (
                        <motion.button
                          initial={{ opacity: 0, scale: 0 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: 0.3 }}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold transition-all"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Assign
                        </motion.button>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            ))}

            {showResults && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="p-3 border border-amber-500/20 bg-amber-500/5 rounded-xl flex items-start gap-2"
              >
                <Star className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
                <p className="text-[11px] text-zinc-400">
                  <span className="text-amber-300 font-bold">The Crown has spoken.</span>{' '}
                  Top picks ranked by availability, skill match, and past event performance. Tap Assign to confirm placement.
                </p>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export type { CrownCandidate };
