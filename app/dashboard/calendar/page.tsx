'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion, AnimatePresence } from 'framer-motion';
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Clock, MapPin, Users, Link2, CheckCircle2, RefreshCw, ExternalLink, Calendar as CalIcon, Filter, Eye } from 'lucide-react';
import { useState, useMemo, useEffect, useCallback } from 'react';
import { useAppStore } from '@/lib/store';
import { useEvents } from '@/hooks/useEvents';
import { NewProspectModal, type CreateEventPayload } from '@/components/events/NewProspectModal';
import DashboardSectionHeader from '@/components/ui/DashboardSectionHeader';
import CalendarSyncModal, { type CalendarProviderId, type ProviderSyncState } from '@/components/calendar/CalendarSyncModal';
import { supabase } from '@/lib/supabase';
import { isDemoModeClient } from '@/lib/demo-data';

// ── Types ────────────────────────────────────────────────────────────────────

type EventColor = 'indigo' | 'rose' | 'emerald' | 'amber' | 'purple' | 'sky';

interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string;
  endTime: string;
  location: string;
  color: EventColor;
  category: 'event' | 'meeting' | 'deadline' | 'personal';
  synced: boolean;
}

// ── Color Config ─────────────────────────────────────────────────────────────

const COLOR_MAP: Record<EventColor, { bg: string; border: string; text: string; dot: string }> = {
  indigo:  { bg: 'bg-indigo-500/15',  border: 'border-indigo-500/30',  text: 'text-indigo-300',  dot: 'bg-indigo-500' },
  rose:    { bg: 'bg-rose-500/15',    border: 'border-rose-500/30',    text: 'text-rose-300',    dot: 'bg-rose-500' },
  emerald: { bg: 'bg-emerald-500/15', border: 'border-emerald-500/30', text: 'text-emerald-300', dot: 'bg-emerald-500' },
  amber:   { bg: 'bg-amber-500/15',   border: 'border-amber-500/30',   text: 'text-amber-300',   dot: 'bg-amber-500' },
  purple:  { bg: 'bg-purple-500/15',  border: 'border-purple-500/30',  text: 'text-purple-300',  dot: 'bg-purple-500' },
  sky:     { bg: 'bg-sky-500/15',     border: 'border-sky-500/30',     text: 'text-sky-300',     dot: 'bg-sky-500' },
};

// Mock data removed

// ── Helpers ──────────────────────────────────────────────────────────────────

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

function formatDate(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

// ── Sync Status Component ────────────────────────────────────────────────────

const INITIAL_CALENDAR_STATES: Record<CalendarProviderId, ProviderSyncState> = {
  google: {
    provider: 'google',
    enabled: true,
    syncMode: 'two_way',
    calendarId: 'primary',
    accountLabel: 'coordinator@gmail.com',
    includeTentative: true,
    conflictBlocking: true,
    lastSyncedAt: null,
  },
  microsoft: {
    provider: 'microsoft',
    enabled: false,
    syncMode: 'one_way_push',
    calendarId: 'Calendar',
    accountLabel: 'ops@outlook.com',
    includeTentative: false,
    conflictBlocking: true,
    lastSyncedAt: null,
  },
  apple: {
    provider: 'apple',
    enabled: false,
    syncMode: 'one_time',
    calendarId: 'Events',
    accountLabel: 'planner@icloud.com',
    includeTentative: true,
    conflictBlocking: true,
    lastSyncedAt: null,
  },
};

function syncModeBadge(mode: ProviderSyncState['syncMode']) {
  if (mode === 'two_way') return '2-Way';
  if (mode === 'one_way_push') return '1-Way Push';
  if (mode === 'one_way_pull') return '1-Way Pull';
  return '1-Time';
}

function SyncPanel({
  states,
  onOpenModal,
  onSyncAll,
}: {
  states: Record<CalendarProviderId, ProviderSyncState>;
  onOpenModal: (p: CalendarProviderId) => void;
  onSyncAll: () => Promise<void>;
}) {
  const [syncing, setSyncing] = useState(false);

  const handleSync = async () => {
    setSyncing(true);
    await onSyncAll();
    setSyncing(false);
  };

  const rows: { id: CalendarProviderId; name: string; icon: string }[] = [
    { id: 'google', name: 'Google Calendar', icon: 'G' },
    { id: 'microsoft', name: 'Microsoft 365 / Outlook', icon: '⊞' },
    { id: 'apple', name: 'Apple Calendar', icon: '' },
  ];

  return (
    <div className="p-4 border border-white/10 rounded-2xl bg-[#0b0b10] space-y-3">
      <h3 className="text-xs font-black text-white uppercase tracking-widest flex items-center gap-2">
        <Link2 className="w-3.5 h-3.5 text-indigo-400" /> Calendar Sync Modes
      </h3>
      <div className="space-y-2">
        {rows.map((cal) => {
          const st = states[cal.id];
          return (
            <div key={cal.id} className="flex items-center justify-between p-2.5 bg-black/40 rounded-xl border border-white/10 gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-xs font-black text-zinc-200 shrink-0">
                  {cal.icon}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{cal.name}</p>
                  <p className="text-[10px] text-zinc-500">
                    {st.enabled ? `Active • ${syncModeBadge(st.syncMode)}` : `Paused • ${syncModeBadge(st.syncMode)}`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => onOpenModal(cal.id)}
                className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border transition-all shrink-0 ${
                  st.enabled
                    ? 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25 hover:bg-emerald-500/20'
                    : 'text-indigo-300 bg-indigo-500/10 border-indigo-500/25 hover:bg-indigo-500/20'
                }`}
              >
                {st.enabled ? 'Configure' : 'Connect'}
              </button>
            </div>
          );
        })}
      </div>
      <button
        onClick={() => void handleSync()}
        disabled={syncing}
        className="w-full flex items-center justify-center gap-2 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
        {syncing ? 'Syncing…' : 'Sync Connected Calendars'}
      </button>
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────

export default function CalendarPage() {
  const { addToast } = useAppStore();
  const [currentMonth, setCurrentMonth] = useState(9); // October = 9 (0-indexed)
  const [currentYear, setCurrentYear]   = useState(2026);
  const [selectedDate, setSelectedDate] = useState<string | null>('2026-10-15');
  const { events: hookEvents, createEvent } = useEvents();
  const [showAddModal, setShowAddModal] = useState(false);
  const [catFilter, setCatFilter]       = useState<CalendarEvent['category'] | 'all'>('all');
  const [view, setView]                 = useState<'month' | 'list'>('month');
  const [calStates, setCalStates]       = useState<Record<CalendarProviderId, ProviderSyncState>>(INITIAL_CALENDAR_STATES);
  const [icsFeedUrl, setIcsFeedUrl]     = useState<string | null>(null);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [syncModalProvider, setSyncModalProvider] = useState<CalendarProviderId>('google');

  const loadCalStates = useCallback(async () => {
    const isDemo = isDemoModeClient();
    const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
    if (isDemo || !session?.access_token) {
      if (typeof window !== 'undefined') {
        try {
          const saved = localStorage.getItem('upque_demo_calendar_sync');
          if (saved) setCalStates(JSON.parse(saved) as Record<CalendarProviderId, ProviderSyncState>);
        } catch { /* ignore */ }
      }
      return;
    }
    try {
      const res = await fetch('/api/calendar/sync', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.icsFeedUrl) setIcsFeedUrl(data.icsFeedUrl);
      if (data.providers) {
        setCalStates((prev) => ({
          google: { ...prev.google, ...(data.providers.google ?? {}), provider: 'google' },
          microsoft: { ...prev.microsoft, ...(data.providers.microsoft ?? {}), provider: 'microsoft' },
          apple: { ...prev.apple, ...(data.providers.apple ?? {}), provider: 'apple' },
        }));
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      if (active) await loadCalStates();
    })();
    return () => { active = false; };
  }, [loadCalStates]);

  const handleSyncAllCalendars = async () => {
    const isDemo = isDemoModeClient();
    const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
    if (isDemo || !session?.access_token) {
      await new Promise((r) => setTimeout(r, 600));
      addToast('Connected calendars synced in Demo Sandbox!', 'success');
      return;
    }
    const enabledProviders = (['google', 'microsoft', 'apple'] as const).filter((p) => calStates[p].enabled);
    const res = await fetch('/api/calendar/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({
        action: 'sync',
        providers: enabledProviders.length > 0 ? enabledProviders : ['google'],
      }),
    });
    if (res.ok) {
      addToast('All enabled calendars synced cleanly!', 'success');
    } else {
      addToast('Could not complete calendar sync.', 'error');
    }
  };

  const EVENTS = useMemo(() => {
    const COLORS: EventColor[] = ['indigo', 'rose', 'emerald', 'amber', 'purple', 'sky'];
    return hookEvents.map((e, i) => ({
      id: e.id, title: e.name, date: e.date, time: e.time || '12:00 PM', endTime: '',
      location: e.location || '', color: COLORS[i % COLORS.length],
      category: 'event' as const, synced: true,
    }));
  }, [hookEvents]);

  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDay    = getFirstDayOfMonth(currentYear, currentMonth);

  const filteredEvents = EVENTS.filter(e => catFilter === 'all' || e.category === catFilter);

  const eventsThisMonth = filteredEvents.filter(e => {
    const d = new Date(e.date);
    return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
  });

  const selectedEvents = selectedDate
    ? filteredEvents.filter(e => e.date === selectedDate)
    : [];

  const prevMonth = () => {
    if (currentMonth === 0) { setCurrentMonth(11); setCurrentYear(y => y - 1); }
    else setCurrentMonth(m => m - 1);
  };

  const nextMonth = () => {
    if (currentMonth === 11) { setCurrentMonth(0); setCurrentYear(y => y + 1); }
    else setCurrentMonth(m => m + 1);
  };

  // Build calendar grid
  const calendarCells = useMemo(() => {
    const cells: { day: number; isCurrentMonth: boolean; date: string }[] = [];
    // Previous month padding
    const prevMonthDays = getDaysInMonth(currentYear, currentMonth - 1);
    for (let i = firstDay - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const m = currentMonth === 0 ? 11 : currentMonth - 1;
      const y = currentMonth === 0 ? currentYear - 1 : currentYear;
      cells.push({ day: d, isCurrentMonth: false, date: formatDate(y, m, d) });
    }
    // Current month
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, isCurrentMonth: true, date: formatDate(currentYear, currentMonth, d) });
    }
    // Next month padding
    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d++) {
      const m = currentMonth === 11 ? 0 : currentMonth + 1;
      const y = currentMonth === 11 ? currentYear + 1 : currentYear;
      cells.push({ day: d, isCurrentMonth: false, date: formatDate(y, m, d) });
    }
    return cells;
  }, [currentYear, currentMonth, daysInMonth, firstDay]);

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="max-w-7xl mx-auto space-y-4 pb-10">
      <DashboardSectionHeader
        icon={CalendarDays}
        iconColor="text-indigo-400"
        title="Calendar"
        subtitle="Multi-event schedule with external workspace sync."
        actions={
          <>
            <div className="flex bg-[#0b0b10] border border-white/10 rounded-lg p-0.5">
              <button onClick={() => setView('month')}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${view === 'month' ? 'bg-indigo-600/25 border border-indigo-400/50 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}>
                Month
              </button>
              <button onClick={() => setView('list')}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${view === 'list' ? 'bg-indigo-600/25 border border-indigo-400/50 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}>
                List
              </button>
            </div>
            <button onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all shadow-lg shadow-indigo-500/20">
              <Plus className="w-3.5 h-3.5" /> Add Event
            </button>
          </>
        }
        tabs={(['all', 'event', 'meeting', 'deadline', 'personal'] as const).map((c) => ({
          id: c,
          label: c === 'all' ? `All (${EVENTS.length})` : c.charAt(0).toUpperCase() + c.slice(1),
        }))}
        activeTab={catFilter}
        onTabChange={setCatFilter}
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Calendar Grid */}
        <div className="lg:col-span-3 space-y-4">
          {view === 'month' ? (
            <div className="border border-white/10 rounded-2xl bg-white/5 overflow-hidden">
              {/* Month Navigation */}
              <div className="flex items-center justify-between p-4 border-b border-white/5">
                <button onClick={prevMonth} className="p-2 hover:bg-white/5 rounded-lg transition-colors text-zinc-400"><ChevronLeft className="w-5 h-5" /></button>
                <h2 className="text-lg font-bold text-white">{MONTHS[currentMonth]} {currentYear}</h2>
                <button onClick={nextMonth} className="p-2 hover:bg-white/5 rounded-lg transition-colors text-zinc-400"><ChevronRight className="w-5 h-5" /></button>
              </div>
              {/* Day headers */}
              <div className="grid grid-cols-7 border-b border-white/5">
                {DAYS.map(d => (
                  <div key={d} className="py-2 text-center text-[10px] font-bold text-zinc-600 uppercase tracking-widest">{d}</div>
                ))}
              </div>
              {/* Calendar cells */}
              <div className="grid grid-cols-7">
                {calendarCells.map((cell, i) => {
                  const cellEvents = filteredEvents.filter(e => e.date === cell.date);
                  const isSelected = selectedDate === cell.date;
                  const isToday = cell.date === today;

                  return (
                    <button key={i} onClick={() => setSelectedDate(cell.date)}
                      className={`relative min-h-[80px] p-1.5 border-b border-r border-white/5 text-left transition-all hover:bg-white/[0.03] ${
                        !cell.isCurrentMonth ? 'opacity-30' : ''
                      } ${isSelected ? 'bg-indigo-500/10 ring-1 ring-indigo-500/30' : ''}`}>
                      <span className={`text-[11px] font-bold block mb-1 ${
                        isToday ? 'w-6 h-6 rounded-full bg-indigo-500 text-white flex items-center justify-center' :
                        isSelected ? 'text-indigo-300' : 'text-zinc-400'
                      }`}>
                        {cell.day}
                      </span>
                      <div className="space-y-0.5">
                        {cellEvents.slice(0, 2).map(ev => {
                          const cm = COLOR_MAP[ev.color];
                          return (
                            <div key={ev.id} className={`text-[8px] font-bold truncate px-1 py-0.5 rounded ${cm.bg} ${cm.text}`}>
                              {ev.title}
                            </div>
                          );
                        })}
                        {cellEvents.length > 2 && (
                          <span className="text-[8px] text-zinc-600 font-bold">+{cellEvents.length - 2} more</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* List View */
            <div className="space-y-2">
              {eventsThisMonth.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time)).map((ev, i) => {
                const cm = COLOR_MAP[ev.color];
                return (
                  <motion.div key={ev.id}
                    initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                    className={`flex items-center gap-4 p-4 rounded-xl border ${cm.border} ${cm.bg} hover:brightness-110 transition-all cursor-pointer`}
                    onClick={() => setSelectedDate(ev.date)}>
                    <div className={`w-1 h-10 rounded-full ${cm.dot} shrink-0`} />
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-bold ${cm.text} truncate`}>{ev.title}</p>
                      <div className="flex items-center gap-2 mt-0.5 text-[10px] text-zinc-500">
                        <span>{new Date(ev.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                        <span>·</span>
                        <span>{ev.time} – {ev.endTime}</span>
                        {ev.location && <><span>·</span><span>{ev.location}</span></>}
                      </div>
                    </div>
                    {ev.synced && (
                      <span className="text-[8px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full shrink-0">Synced</span>
                    )}
                  </motion.div>
                );
              })}
              {eventsThisMonth.length === 0 && (
                <div className="text-center py-16 text-zinc-600 text-sm">No events this month.</div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Selected Date Events */}
          <div className="p-5 border border-white/10 rounded-2xl bg-white/5 space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <CalIcon className="w-4 h-4 text-indigo-400" />
              {selectedDate
                ? new Date(selectedDate + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
                : 'Select a date'}
            </h3>
            {selectedEvents.length > 0 ? (
              <div className="space-y-2">
                {selectedEvents.map(ev => {
                  const cm = COLOR_MAP[ev.color];
                  return (
                    <div key={ev.id} className={`p-3 rounded-xl border ${cm.border} ${cm.bg} space-y-1`}>
                      <p className={`text-xs font-bold ${cm.text}`}>{ev.title}</p>
                      <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                        <Clock className="w-3 h-3" /> {ev.time} – {ev.endTime}
                      </div>
                      {ev.location && (
                        <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                          <MapPin className="w-3 h-3" /> {ev.location}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-zinc-600">No events on this date.</p>
            )}
          </div>

          {/* Upcoming */}
          <div className="p-5 border border-white/10 rounded-2xl bg-white/5 space-y-3">
            <h3 className="text-sm font-bold text-white uppercase tracking-widest">Upcoming</h3>
            {EVENTS
              .filter(e => e.date >= (today || '2026-09-01'))
              .sort((a, b) => a.date.localeCompare(b.date))
              .slice(0, 4)
              .map(ev => {
                const cm = COLOR_MAP[ev.color];
                return (
                  <div key={ev.id} className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer hover:text-white transition-colors"
                    onClick={() => { setSelectedDate(ev.date); const d = new Date(ev.date); setCurrentMonth(d.getMonth()); setCurrentYear(d.getFullYear()); }}>
                    <div className={`w-2 h-2 rounded-full ${cm.dot} shrink-0`} />
                    <span className="truncate flex-1">{ev.title}</span>
                    <span className="text-[9px] text-zinc-600 shrink-0">{new Date(ev.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                  </div>
                );
              })}
          </div>

          {/* Sync Panel */}
          <SyncPanel
            states={calStates}
            onOpenModal={(p) => {
              setSyncModalProvider(p);
              setSyncModalOpen(true);
            }}
            onSyncAll={handleSyncAllCalendars}
          />
        </div>
      </div>

      <CalendarSyncModal
        key={`${syncModalProvider}-${syncModalOpen}`}
        open={syncModalOpen}
        initialProvider={syncModalProvider}
        states={calStates}
        icsFeedUrl={icsFeedUrl}
        onClose={() => setSyncModalOpen(false)}
        onSaved={(next, nextIcs) => {
          setCalStates((prev) => {
            const updated = { ...prev, [next.provider]: next };
            if (typeof window !== 'undefined') {
              try {
                localStorage.setItem('upque_demo_calendar_sync', JSON.stringify(updated));
              } catch { /* ignore */ }
            }
            return updated;
          });
          if (nextIcs) setIcsFeedUrl(nextIcs);
        }}
      />

      {showAddModal && (
        <NewProspectModal
          initialStage="prospect"
          onClose={() => setShowAddModal(false)}
          onCreate={async (payload: CreateEventPayload) => {
            const created = await createEvent({ ...payload });
            if (created) {
              addToast(`✅ Added "${created.name}" to your calendar & pipeline`, 'success');
              return true;
            }
            return false;
          }}
        />
      )}
    </div>
  );
}
