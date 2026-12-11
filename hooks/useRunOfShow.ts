/**
 * hooks/useRunOfShow.ts
 *
 * Optimistic Run-of-Show hook for the mobile Live Timeline.
 *
 * Swipe-right  → markComplete  (instant UI update, background Supabase sync)
 * Swipe-left   → delayTask(15) (instant cascade, iQue background function)
 */
'use client';

import { useState, useCallback, useRef } from 'react';
import { getSupabase } from '@/lib/supabase';
import { useAppStore } from '@/lib/store';

// ── Types ─────────────────────────────────────────────────────────────────────

export type CueStatus = 'completed' | 'active' | 'standby' | 'upcoming';
export type CueCategory =
  | 'ceremony'
  | 'music'
  | 'catering'
  | 'photo'
  | 'speech'
  | 'transition'
  | 'custom';

export interface CueItem {
  id: string;
  cueNumber: string;
  time: string;
  /** Parsed minutes since midnight — used for delay math */
  minutesFromMidnight: number;
  duration: string;
  durationMinutes: number;
  label: string;
  category: CueCategory;
  assignedTo: string[];
  notes: string;
  status: CueStatus;
  audioTrack?: string;
  lightingCue?: string;
  /** Set when iQue cascades a delay */
  delayedBy?: number;
}

// ── Time helpers ──────────────────────────────────────────────────────────────

function formatMinutes(total: number): string {
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  const period = h >= 12 ? 'PM' : 'AM';
  const displayH = h % 12 === 0 ? 12 : h % 12;
  return `${displayH}:${String(m).padStart(2, '0')} ${period}`;
}

// ── Mock seed data ────────────────────────────────────────────────────────────

export const SEED_CUES: CueItem[] = [
  { id: 'cue1',  cueNumber: 'Q1',  time: '3:30 PM', minutesFromMidnight: 930,  duration: '30 min', durationMinutes: 30,  label: 'Vendor Load-In & Sound Check',  category: 'transition', assignedTo: ['All Vendors', 'DJ Marcus'],       notes: 'Confirm AV levels with venue coordinator', status: 'completed' },
  { id: 'cue2',  cueNumber: 'Q2',  time: '3:55 PM', minutesFromMidnight: 955,  duration: '5 min',  durationMinutes: 5,   label: 'Bridal Party Final Positions',  category: 'ceremony',   assignedTo: ['Coordinator', 'Photographer'],   notes: 'Check boutonnières and bouquets',           status: 'completed' },
  { id: 'cue3',  cueNumber: 'Q3',  time: '4:00 PM', minutesFromMidnight: 960,  duration: '2 min',  durationMinutes: 2,   label: 'Processional Music Starts',     category: 'music',      assignedTo: ['DJ Marcus'],                     notes: '',                                         status: 'completed', audioTrack: 'Canon in D — Pachelbel' },
  { id: 'cue4',  cueNumber: 'Q4',  time: '4:02 PM', minutesFromMidnight: 962,  duration: '25 min', durationMinutes: 25,  label: 'Ceremony',                      category: 'ceremony',   assignedTo: ['Officiant', 'Photographer'],      notes: 'Ring bearer enters at 4:08',               status: 'active' },
  { id: 'cue5',  cueNumber: 'Q5',  time: '4:27 PM', minutesFromMidnight: 987,  duration: '1 min',  durationMinutes: 1,   label: 'The Kiss & Recessional',        category: 'music',      assignedTo: ['DJ Marcus', 'Photographer'],      notes: '',                                         status: 'standby', audioTrack: 'Signed, Sealed, Delivered — Stevie Wonder' },
  { id: 'cue6',  cueNumber: 'Q6',  time: '4:30 PM', minutesFromMidnight: 990,  duration: '60 min', durationMinutes: 60,  label: 'Cocktail Hour',                 category: 'catering',   assignedTo: ['Elite Catering', 'Bartenders'],   notes: "Passed hors d'oeuvres + signature cocktails", status: 'upcoming' },
  { id: 'cue7',  cueNumber: 'Q7',  time: '5:30 PM', minutesFromMidnight: 1050, duration: '5 min',  durationMinutes: 5,   label: 'Grand Entrance Announcement',   category: 'music',      assignedTo: ['DJ Marcus', 'MC'],               notes: 'Introduce wedding party first, then couple',status: 'upcoming', audioTrack: 'Crazy in Love — Beyoncé' },
  { id: 'cue8',  cueNumber: 'Q8',  time: '5:35 PM', minutesFromMidnight: 1055, duration: '5 min',  durationMinutes: 5,   label: 'Best Man Toast',                category: 'speech',     assignedTo: ['Best Man', 'DJ Marcus'],          notes: 'Have backup mic ready',                     status: 'upcoming' },
  { id: 'cue9',  cueNumber: 'Q9',  time: '5:45 PM', minutesFromMidnight: 1065, duration: '60 min', durationMinutes: 60,  label: 'Dinner Service',                category: 'catering',   assignedTo: ['Elite Catering'],                notes: 'Table service, 3-course.',                  status: 'upcoming' },
  { id: 'cue10', cueNumber: 'Q10', time: '7:00 PM', minutesFromMidnight: 1140, duration: '5 min',  durationMinutes: 5,   label: 'First Dance',                   category: 'music',      assignedTo: ['DJ Marcus', 'Photographer'],      notes: '',                                         status: 'upcoming', audioTrack: 'Thinking Out Loud — Ed Sheeran' },
  { id: 'cue11', cueNumber: 'Q11', time: '7:10 PM', minutesFromMidnight: 1150, duration: '10 min', durationMinutes: 10,  label: 'Cake Cutting',                  category: 'ceremony',   assignedTo: ['Coordinator', 'Photographer'],   notes: 'Cake spotlight + announce.',                status: 'upcoming' },
  { id: 'cue12', cueNumber: 'Q12', time: '7:30 PM', minutesFromMidnight: 1170, duration: '120 min',durationMinutes: 120, label: 'Open Dance Floor',              category: 'music',      assignedTo: ['DJ Marcus'],                     notes: 'Follow must-play list.',                    status: 'upcoming' },
  { id: 'cue13', cueNumber: 'Q13', time: '9:45 PM', minutesFromMidnight: 1305, duration: '15 min', durationMinutes: 15,  label: 'Sparkler Send-Off',             category: 'transition', assignedTo: ['Coordinator', 'All Staff'],       notes: 'Distribute sparklers at 9:30.',             status: 'upcoming' },
];

// ── Supabase sync (fire-and-forget) ──────────────────────────────────────────

async function syncCueStatus(cueId: string, status: CueStatus): Promise<void> {
  try {
    const sb = getSupabase();
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return;
    await sb
      .from('run_of_show_cues')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', cueId);
  } catch (e) {
    console.warn('[useRunOfShow] sync failed — offline or table missing', e);
  }
}

async function syncCueTime(cueId: string, newTime: string): Promise<void> {
  try {
    const sb = getSupabase();
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return;
    await sb
      .from('run_of_show_cues')
      .update({ time: newTime, updated_at: new Date().toISOString() })
      .eq('id', cueId);
  } catch (e) {
    console.warn('[useRunOfShow] time sync failed', e);
  }
}

/** iQ background function — cascade delay down the schedule */
async function iQueCascadeDelay(
  affectedIds: string[],
  delayMinutes: number,
  eventId?: string | null
): Promise<void> {
  if (!eventId) return;
  console.info(`[iQ] Cascading +${delayMinutes}min to ${affectedIds.length} cues`);
  try {
    const sb = getSupabase();
    const { data: { session } } = await sb.auth.getSession();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
    await fetch('/api/iQue/cascade-delay', {
      method: 'POST',
      headers,
      body: JSON.stringify({ cueIds: affectedIds, delayMinutes, eventId }),
    });
  } catch {
    // Silently swallow in dev / offline mode
  }
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export interface UseRunOfShowReturn {
  cues: CueItem[];
  activeCue: CueItem | undefined;
  standbyCue: CueItem | undefined;
  completedCount: number;
  progressPct: number;
  markComplete: (id: string) => void;
  delayTask: (id: string, minutes?: number) => void;
  advanceCue: () => void;
  undoLast: () => void;
  canUndo: boolean;
  iQueWorking: boolean;
}

export function useRunOfShow(initialCues: CueItem[] = SEED_CUES): UseRunOfShowReturn {
  const { addToast } = useAppStore();
  const [cues, setCues] = useState<CueItem[]>(initialCues);
  const [iQueWorking, setIQueWorking] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  // Up to 10-step undo history
  const historyRef = useRef<CueItem[][]>([]);

  const snapshot = useCallback((current: CueItem[]) => {
    historyRef.current = [...historyRef.current.slice(-9), [...current]];
    setCanUndo(true);
  }, []);

  // ── markComplete (swipe-right) ────────────────────────────────────────────
  const markComplete = useCallback(
    (id: string) => {
      setCues(prev => {
        snapshot(prev);
        const updated = prev.map(c =>
          c.id === id ? { ...c, status: 'completed' as CueStatus } : c
        );
        // If the completed cue was 'active', promote standby → active
        const wasActive = prev.find(c => c.id === id)?.status === 'active';
        if (wasActive) {
          const sIdx = updated.findIndex(c => c.status === 'standby');
          if (sIdx >= 0) {
            updated[sIdx] = { ...updated[sIdx], status: 'active' };
            const nextIdx = updated.findIndex((c, i) => i > sIdx && c.status === 'upcoming');
            if (nextIdx >= 0) updated[nextIdx] = { ...updated[nextIdx], status: 'standby' };
          }
        }
        return updated;
      });
      syncCueStatus(id, 'completed');
      addToast('✓ Cue marked complete', 'success');
    },
    [addToast, snapshot]
  );

  // ── delayTask (swipe-left) → iQue cascade ──────────────────────────────
  const delayTask = useCallback(
    (id: string, minutes: number = 15) => {
      setIQueWorking(true);

      let affectedIds: string[] = [];

      setCues(prev => {
        snapshot(prev);
        const targetIdx = prev.findIndex(c => c.id === id);
        if (targetIdx === -1) return prev;

        affectedIds = prev.slice(targetIdx).map(c => c.id);

        return prev.map((c, i) => {
          if (i < targetIdx) return c;
          const newMins = c.minutesFromMidnight + minutes;
          const newTime = formatMinutes(newMins);
          syncCueTime(c.id, newTime);
          return {
            ...c,
            minutesFromMidnight: newMins,
            time: newTime,
            delayedBy: (c.delayedBy ?? 0) + minutes,
          };
        });
      });

      const eventId = useAppStore.getState().activeEventId;
      iQueCascadeDelay(affectedIds, minutes, eventId).finally(() => setIQueWorking(false));
      addToast(`⏱ iQue cascading +${minutes}min delay`, 'info');
    },
    [addToast, snapshot]
  );

  // ── advanceCue ────────────────────────────────────────────────────────────
  const advanceCue = useCallback(() => {
    setCues(prev => {
      snapshot(prev);
      const aIdx = prev.findIndex(c => c.status === 'active');
      const sIdx = prev.findIndex(c => c.status === 'standby');
      return prev.map((c, i) => {
        if (i === aIdx) return { ...c, status: 'completed' as CueStatus };
        if (i === sIdx) return { ...c, status: 'active' as CueStatus };
        if (sIdx >= 0 && i === sIdx + 1 && c.status === 'upcoming') return { ...c, status: 'standby' as CueStatus };
        return c;
      });
    });
    addToast('⏭ Advanced to next cue', 'success');
  }, [addToast, snapshot]);

  // ── undoLast ──────────────────────────────────────────────────────────────
  const undoLast = useCallback(() => {
    const h = historyRef.current;
    if (h.length === 0) return;
    setCues(h[h.length - 1]);
    historyRef.current = h.slice(0, -1);
    setCanUndo(historyRef.current.length > 0);
    addToast('↩ Undone', 'info');
  }, [addToast]);

  const activeCue     = cues.find(c => c.status === 'active');
  const standbyCue    = cues.find(c => c.status === 'standby');
  const completedCount = cues.filter(c => c.status === 'completed').length;
  const progressPct   = Math.round((completedCount / cues.length) * 100);

  return {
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
  };
}
