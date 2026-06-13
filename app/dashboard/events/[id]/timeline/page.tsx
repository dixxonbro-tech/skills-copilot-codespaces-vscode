'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Clock, AlertTriangle, CheckCircle2, Radio, Send, RefreshCw, ChevronDown, ChevronUp, Camera, Music, UtensilsCrossed, Truck, Wifi, WifiOff, Lock, Unlock } from 'lucide-react';
import Link from 'next/link';
import { useState, use, useEffect, useCallback } from 'react';
import { useAppStore } from '@/lib/store';

// ─── Types ───────────────────────────────────────────────────────────────────

type VendorKey = 'coordinator' | 'photographer' | 'dj' | 'catering' | 'florist';

interface StaffTask {
  id: string;
  label: string;
  vendorKey: VendorKey;
  timeStr: string; // "HH:MM"
}

interface StaffGroup {
  id: string;
  label: string;
  timeStr: string;
  tasks: StaffTask[];
  isProtected: boolean;
}

interface ClientAction {
  id: string;
  timeStr: string;
  label: string;
  bold: boolean;
  vendorKey?: VendorKey;         // colour-codes the text
  subItems?: { label: string; vendorKey: VendorKey }[];
}

// ─── Vendor colour map ────────────────────────────────────────────────────────

const VENDOR_COLORS: Record<VendorKey, { text: string; dot: string; bg: string; name: string }> = {
  coordinator: { text: 'text-blue-400',    dot: 'bg-blue-500',    bg: 'bg-blue-500/10',    name: 'Coordinator' },
  photographer: { text: 'text-rose-400',   dot: 'bg-rose-500',    bg: 'bg-rose-500/10',    name: 'Photography' },
  dj:           { text: 'text-indigo-400', dot: 'bg-indigo-500',  bg: 'bg-indigo-500/10',  name: 'DJ / Audio' },
  catering:     { text: 'text-emerald-400',dot: 'bg-emerald-500', bg: 'bg-emerald-500/10', name: 'Catering' },
  florist:      { text: 'text-purple-400', dot: 'bg-purple-500',  bg: 'bg-purple-500/10',  name: 'Florals' },
};

// ─── Timeline Data ────────────────────────────────────────────────────────────

const STAFF_GROUPS: StaffGroup[] = [
  {
    id: 'sg1', label: 'Event Set Up', timeStr: '12:00', isProtected: false,
    tasks: [
      { id: 't1', label: 'Load florals & décor', vendorKey: 'florist',      timeStr: '12:10' },
      { id: 't2', label: 'AV & sound check',     vendorKey: 'dj',           timeStr: '12:25' },
      { id: 't3', label: 'Catering load-in',     vendorKey: 'catering',     timeStr: '12:40' },
    ],
  },
  {
    id: 'sg2', label: 'Bridal Prep Coverage', timeStr: '13:00', isProtected: false,
    tasks: [
      { id: 't4', label: 'Photographer in bridal suite', vendorKey: 'photographer', timeStr: '13:00' },
      { id: 't5', label: 'Coordinate groomsmen lineup',  vendorKey: 'coordinator',  timeStr: '13:20' },
    ],
  },
  {
    id: 'sg3', label: 'Ceremony Ready', timeStr: '15:30', isProtected: true,
    tasks: [
      { id: 't6', label: 'DJ cue processional music', vendorKey: 'dj',          timeStr: '15:30' },
      { id: 't7', label: 'Seat all guests',           vendorKey: 'coordinator',  timeStr: '15:45' },
      { id: 't8', label: 'Photographer in position',  vendorKey: 'photographer', timeStr: '15:50' },
    ],
  },
  {
    id: 'sg4', label: 'Cocktail Hour Setup', timeStr: '17:00', isProtected: false,
    tasks: [
      { id: 't9',  label: 'Pass apps begin',     vendorKey: 'catering',    timeStr: '17:00' },
      { id: 't10', label: 'DJ ambient set',       vendorKey: 'dj',          timeStr: '17:05' },
      { id: 't11', label: 'Portrait session',     vendorKey: 'photographer',timeStr: '17:00' },
    ],
  },
  {
    id: 'sg5', label: 'Dinner & Reception', timeStr: '18:30', isProtected: true,
    tasks: [
      { id: 't12', label: 'Grand entrance cue',   vendorKey: 'dj',         timeStr: '18:30' },
      { id: 't13', label: 'Dinner service begin',  vendorKey: 'catering',   timeStr: '19:00' },
      { id: 't14', label: 'First dance + speeches',vendorKey: 'dj',         timeStr: '20:00' },
    ],
  },
];

const CLIENT_ACTIONS: ClientAction[] = [
  { id: 'ca1', timeStr: '13:00', label: 'Client Arrives', bold: true },
  { id: 'ca2', timeStr: '13:05', label: 'Getting Ready', bold: false,
    subItems: [
      { label: 'Bridesmaids Makeup', vendorKey: 'photographer' },
      { label: 'Groomsmen Dress',    vendorKey: 'coordinator'  },
    ],
  },
  { id: 'ca3', timeStr: '13:30', label: 'Client Debrief', bold: false, vendorKey: 'coordinator' },
  { id: 'ca4', timeStr: '15:30', label: 'Ceremony Begins', bold: true },
  { id: 'ca5', timeStr: '16:45', label: 'Ceremony Concludes', bold: true },
  { id: 'ca6', timeStr: '17:00', label: 'Cocktail Hour', bold: false,
    subItems: [
      { label: 'Portrait Session',   vendorKey: 'photographer' },
      { label: 'Mingle & Canapes',   vendorKey: 'catering'    },
    ],
  },
  { id: 'ca7', timeStr: '18:30', label: 'Grand Entrance', bold: true },
  { id: 'ca8', timeStr: '20:00', label: 'First Dance', bold: true, vendorKey: 'dj' },
  { id: 'ca9', timeStr: '21:00', label: 'Open Dancing', bold: false, vendorKey: 'dj' },
  { id: 'ca10',timeStr: '23:00', label: 'Grand Exit',   bold: true  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function parseTime(str: string) {
  const [h, m] = str.split(':').map(Number);
  return h * 60 + m;
}

function formatDisplay(str: string) {
  const [h, m] = str.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hr = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return `${hr}:${String(m).padStart(2, '0')}${ampm}`;
}

/** traffic-light state for a given cue time vs now */
function cueState(timeStr: string, nowMins: number, delayMins = 0): 'done' | 'live' | 'next' | 'upcoming' {
  const t = parseTime(timeStr) + delayMins;
  if (nowMins > t + 15) return 'done';
  if (nowMins >= t)     return 'live';
  if (nowMins >= t - 15)return 'next';
  return 'upcoming';
}

const TrafficDot = ({ state }: { state: ReturnType<typeof cueState> }) => {
  const cls =
    state === 'done'     ? 'bg-zinc-600' :
    state === 'live'     ? 'bg-green-500 shadow-[0_0_8px_#22c55e] animate-pulse' :
    state === 'next'     ? 'bg-yellow-400 shadow-[0_0_6px_#facc15]' :
                           'border-2 border-zinc-600 bg-transparent';
  return <div className={`w-3.5 h-3.5 rounded-full shrink-0 ${cls}`} />;
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function EventTimelinePage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const eventId = resolvedParams.id;
  const { addToast, isOnline } = useAppStore();

  // Clock — updates every 30 s in real usage; for demo, starts at 13:10
  const [nowMins, setNowMins] = useState(13 * 60 + 10);
  const [delayMins, setDelayMins] = useState(0);
  const [delayVendor, setDelayVendor] = useState<VendorKey | null>(null);
  const [showDelayPanel, setShowDelayPanel] = useState(false);
  const [alertsSent, setAlertsSent] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNowMins(m => m + 1), 4000);
    return () => clearInterval(id);
  }, []);

  const nowDisplay = (() => {
    const h = Math.floor(nowMins / 60);
    const m = nowMins % 60;
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hr = h > 12 ? h - 12 : h === 0 ? 12 : h;
    return `${hr}:${String(m).padStart(2, '0')} ${ampm}`;
  })();

  const triggerDelay = (vk: VendorKey) => {
    setDelayVendor(vk);
    setShowDelayPanel(true);
    setAlertsSent(false);
  };

  const pushAlerts = () => {
    setAlertsSent(true);
    addToast(`🚨 ${VENDOR_COLORS[delayVendor!].name} delay (+${delayMins}m) sent to all vendors`, 'warning');
  };

  const resetDelay = () => {
    setDelayVendor(null);
    setDelayMins(0);
    setShowDelayPanel(false);
    setAlertsSent(false);
    addToast('Timeline restored. Vendors re-notified.', 'success');
  };

  const affectedVendorDelay = (vk: VendorKey) =>
    delayVendor === vk && alertsSent ? delayMins : 0;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-24">

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <Link href={`/dashboard/events/${eventId}`}
            className="p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors text-zinc-400">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                {isOnline ? 'Live Sync Active' : 'Offline Mode'}
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white uppercase">Day of Timeline</h1>
            <p className="text-sm font-semibold text-indigo-400 italic">Smith-Johnson Wedding</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 bg-black/40 border border-white/10 rounded-xl flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-400" />
            <span className="text-lg font-black text-white tabular-nums">{nowDisplay}</span>
          </div>
          <button onClick={() => addToast('Snapshot saved for offline use.', 'info')}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10 rounded-xl text-xs font-bold transition-all">
            {isOnline ? <Wifi className="w-4 h-4 text-emerald-400" /> : <WifiOff className="w-4 h-4 text-red-400" />}
            Save Snapshot
          </button>
        </div>
      </div>

      {/* ── Vendor Legend ───────────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-2 px-1">
        {(Object.entries(VENDOR_COLORS) as [VendorKey, typeof VENDOR_COLORS[VendorKey]][]).map(([key, c]) => (
          <button key={key} onClick={() => triggerDelay(key)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${c.bg} border border-white/10 text-xs font-bold ${c.text} hover:opacity-80 transition-opacity`}>
            <div className={`w-2 h-2 rounded-full ${c.dot}`} />
            {c.name}
          </button>
        ))}
        <span className="text-[10px] text-zinc-600 self-center ml-1 italic">Click a vendor to mark delayed</span>
      </div>

      {/* ── Cascade Delay Panel ─────────────────────────────────────────── */}
      <AnimatePresence>
        {showDelayPanel && delayVendor && (
          <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="p-5 bg-amber-500/10 border border-amber-500/30 rounded-2xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center shrink-0 animate-pulse">
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                </div>
                <div>
                  <p className="text-sm font-bold text-amber-100">Cascade Delay Alert</p>
                  <p className="text-xs text-amber-500/80 mt-0.5">
                    <span className={`font-bold ${VENDOR_COLORS[delayVendor].text}`}>{VENDOR_COLORS[delayVendor].name}</span> is running late.
                    All unprotected cues assigned to them will shift +{delayMins} min.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex flex-col items-center gap-1">
                  <span className="text-[9px] text-amber-500/60 font-bold uppercase tracking-widest">Delay (mins)</span>
                  <div className="flex items-center gap-2">
                    <button onClick={() => setDelayMins(m => Math.max(5, m - 5))}
                      className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors flex items-center justify-center">
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    <span className="text-2xl font-black text-amber-300 tabular-nums w-10 text-center">{delayMins}</span>
                    <button onClick={() => setDelayMins(m => m + 5)}
                      className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors flex items-center justify-center">
                      <ChevronUp className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {alertsSent ? (
                  <button onClick={resetDelay}
                    className="flex items-center gap-2 px-5 py-2.5 bg-emerald-500 text-black rounded-xl font-black text-xs transition-all hover:bg-emerald-400">
                    <RefreshCw className="w-3.5 h-3.5" /> Restore
                  </button>
                ) : (
                  <button onClick={pushAlerts}
                    className="flex items-center gap-2 px-5 py-2.5 bg-amber-500 text-black rounded-xl font-black text-xs transition-all hover:bg-amber-400 shadow-lg shadow-amber-500/30">
                    <Radio className="w-3.5 h-3.5" /> Alert All Vendors
                  </button>
                )}
                <button onClick={() => { setShowDelayPanel(false); setDelayVendor(null); }}
                  className="text-zinc-500 hover:text-zinc-300 text-xs font-bold transition-colors">✕</button>
              </div>
            </div>

            {alertsSent && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3 pt-3 border-t border-amber-500/20 flex flex-wrap gap-2">
                {Object.values(VENDOR_COLORS).map(c => (
                  <div key={c.name} className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    <span className="text-[10px] font-bold text-emerald-300">{c.name}</span>
                  </div>
                ))}
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Unified Center-Rail Timeline ────────────────────────────────── */}
      <div className="relative border border-white/10 rounded-2xl overflow-hidden bg-[#0d0d0d]">

        {/* Column Headers */}
        <div className="grid grid-cols-[1fr_80px_1fr] border-b border-white/10 bg-white/[0.02]">
          <div className="px-6 py-4">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-zinc-400">Staff Actions</p>
          </div>
          <div className="px-2 py-4 flex items-center justify-center border-x border-white/10">
            <p className="text-[9px] font-black uppercase tracking-widest text-indigo-400">Timeline</p>
          </div>
          <div className="px-6 py-4 text-right">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-zinc-400">Event Schedule</p>
          </div>
        </div>

        {/* Timeline Body */}
        <div className="relative py-6">
          {/* Center rail line */}
          <div className="absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-[2px] bg-gradient-to-b from-indigo-500/40 via-white/10 to-zinc-800/20" />

          {(() => {
            // Merge all time points from both columns into a sorted unique list
            const allTimes = new Map<string, { staffGroup?: typeof STAFF_GROUPS[0]; clientActions: typeof CLIENT_ACTIONS }>();

            STAFF_GROUPS.forEach(sg => {
              if (!allTimes.has(sg.timeStr)) allTimes.set(sg.timeStr, { clientActions: [] });
              allTimes.get(sg.timeStr)!.staffGroup = sg;
            });

            CLIENT_ACTIONS.forEach(ca => {
              if (!allTimes.has(ca.timeStr)) allTimes.set(ca.timeStr, { clientActions: [] });
              allTimes.get(ca.timeStr)!.clientActions.push(ca);
            });

            const sorted = [...allTimes.entries()].sort((a, b) => parseTime(a[0]) - parseTime(b[0]));

            return sorted.map(([timeStr, data], idx) => {
              const state = cueState(timeStr, nowMins, 0);
              const isLive = state === 'live';
              const isNext = state === 'next';
              const isDone = state === 'done';

              return (
                <motion.div
                  key={timeStr + idx}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: idx * 0.04 }}
                  className={`relative grid grid-cols-[1fr_80px_1fr] ${idx > 0 ? 'mt-6' : ''}`}
                >
                  {/* LEFT — Staff Actions */}
                  <div className="px-6 flex flex-col justify-center">
                    {data.staffGroup ? (
                      <div className={isDone ? 'opacity-40' : ''}>
                        {data.staffGroup.tasks.map((task) => {
                          const delay = delayVendor === task.vendorKey && alertsSent ? delayMins : 0;
                          const taskState = cueState(task.timeStr, nowMins, delay);
                          const taskDone = taskState === 'done';
                          const vc = VENDOR_COLORS[task.vendorKey];

                          return (
                            <div key={task.id} className="flex items-center gap-2 py-1">
                              <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${vc.dot}`} />
                              <span className={`text-xs font-semibold flex-1 ${taskDone ? 'line-through text-zinc-600' : vc.text}`}>
                                {task.label}
                              </span>
                              <span className={`text-[10px] tabular-nums font-bold shrink-0 ${taskDone ? 'text-zinc-700' : 'text-zinc-500'}`}>
                                {delay > 0 && <span className="text-amber-400">+{delay}m </span>}
                                {formatDisplay(task.timeStr)}
                              </span>
                              {taskDone && <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div />
                    )}
                  </div>

                  {/* CENTER — Timeline Node */}
                  <div className="flex flex-col items-center justify-center relative z-10">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${
                      isLive ? 'bg-green-500/20 border-green-500 shadow-[0_0_16px_#22c55e]' :
                      isNext ? 'bg-yellow-500/10 border-yellow-500/50' :
                      isDone ? 'bg-zinc-800 border-zinc-700' :
                      'bg-zinc-900 border-white/10'
                    }`}>
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : isLive ? (
                        <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
                      ) : (
                        <Clock className={`w-4 h-4 ${isNext ? 'text-yellow-400' : 'text-zinc-600'}`} />
                      )}
                    </div>
                    <span className={`text-[10px] font-black tabular-nums mt-1 ${
                      isLive ? 'text-green-400' :
                      isNext ? 'text-yellow-400' :
                      isDone ? 'text-zinc-600' : 'text-zinc-500'
                    }`}>
                      {formatDisplay(timeStr)}
                    </span>
                    {isLive && (
                      <span className="text-[8px] font-black uppercase bg-green-500 text-black px-1.5 py-0.5 rounded-full mt-1 animate-pulse">
                        LIVE
                      </span>
                    )}
                  </div>

                  {/* RIGHT — Event Schedule */}
                  <div className="px-6 flex flex-col justify-center">
                    {data.clientActions.length > 0 ? (
                      data.clientActions.map((ca) => {
                        const delay = (ca.vendorKey && delayVendor === ca.vendorKey && alertsSent) ? delayMins : 0;
                        const caState = cueState(ca.timeStr, nowMins, delay);

                        return (
                          <div key={ca.id} className={caState === 'done' ? 'opacity-40' : ''}>
                            <div className="flex items-center gap-2">
                              <TrafficDot state={caState} />
                              <span className={`text-sm ${
                                ca.bold ? 'font-black text-white' : 'font-medium text-zinc-300'
                              } ${ca.vendorKey ? VENDOR_COLORS[ca.vendorKey].text : ''} ${
                                caState === 'done' ? 'line-through' : ''
                              }`}>
                                {ca.label}
                              </span>
                            </div>
                            {ca.subItems && (
                              <div className="mt-1 pl-5 space-y-0.5">
                                {ca.subItems.map((sub, si) => (
                                  <p key={si} className={`text-xs font-semibold ${VENDOR_COLORS[sub.vendorKey].text}`}>
                                    {sub.label}
                                  </p>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })
                    ) : data.staffGroup ? (
                      /* Show occurrence title on the right when it's a staff group with no matching client action */
                      <div className={isDone ? 'opacity-40' : ''}>
                        <div className="flex items-center gap-2">
                          <TrafficDot state={state} />
                          <span className={`text-sm font-black ${isDone ? 'line-through text-zinc-600' : 'text-white'}`}>
                            {data.staffGroup.label}
                          </span>
                          {data.staffGroup.isProtected && (
                            <Lock className="w-3 h-3 text-zinc-600" />
                          )}
                        </div>
                      </div>
                    ) : <div />}
                  </div>
                </motion.div>
              );
            });
          })()}
        </div>
      </div>

      {/* ── Zynn Footer Intelligence ────────────────────────────────────── */}
      <div className="p-5 border border-indigo-500/20 rounded-2xl bg-indigo-500/5 flex items-start gap-3">
        <LogoIcon className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
        <p className="text-xs text-zinc-400 leading-relaxed">
          <span className="text-indigo-300 font-bold">Zynn Intelligence: </span>
          Current time is <span className="font-bold text-white">{nowDisplay}</span>.
          {nowMins < parseTime('15:30') ? (
            <> All ceremony cues are <span className="text-emerald-400 font-bold">on schedule</span>. No action required.</>
          ) : (
            <> Ceremony window is active. Monitor photographer position and DJ cue readiness.</>
          )}
          {' '}Traffic-light indicators update automatically every 30 seconds.
        </p>
      </div>
    </div>
  );
}
