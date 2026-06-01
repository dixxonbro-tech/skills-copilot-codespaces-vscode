'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion, AnimatePresence } from 'framer-motion';
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Clock, MapPin, Users, Link2, CheckCircle2, RefreshCw, ExternalLink, Calendar as CalIcon, Filter, Eye } from 'lucide-react';
import { useState, useMemo } from 'react';
import { useAppStore } from '@/lib/store';
import { useEvents } from '@/hooks/useEvents';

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

// ── Rich Mock Fallback ────────────────────────────────────────────────────────────

const MOCK_EVENTS: CalendarEvent[] = [
  { id: 'e1',  title: 'Smith-Johnson Wedding',         date: '2026-10-15', time: '4:00 PM',  endTime: '10:30 PM', location: 'The Grand Estate, NY',   color: 'indigo',  category: 'event',    synced: true },
  { id: 'e2',  title: 'TechCorp Annual Summit',        date: '2026-11-08', time: '9:00 AM',  endTime: '6:00 PM',  location: 'Convention Center, NYC', color: 'rose',    category: 'event',    synced: true },
  { id: 'e3',  title: 'Davis Anniversary Gala',        date: '2026-09-20', time: '7:00 PM',  endTime: '11:00 PM', location: 'The Roosevelt Hotel',    color: 'emerald', category: 'event',    synced: true },
  { id: 'e4',  title: 'Vendor Meet: Bloom Florals',    date: '2026-10-02', time: '10:00 AM', endTime: '11:00 AM', location: 'Zoom',                   color: 'amber',   category: 'meeting',  synced: false },
  { id: 'e5',  title: 'Floral Deposit Due',            date: '2026-10-05', time: '5:00 PM',  endTime: '5:00 PM',  location: '',                       color: 'rose',    category: 'deadline', synced: false },
  { id: 'e6',  title: 'Venue Walk-Through',            date: '2026-10-08', time: '2:00 PM',  endTime: '4:00 PM',  location: 'The Grand Estate, NY',   color: 'indigo',  category: 'meeting',  synced: true },
  { id: 'e7',  title: 'Cake Tasting w/ Client',        date: '2026-10-10', time: '11:00 AM', endTime: '12:30 PM', location: 'Sweet Surrender Bakery', color: 'purple',  category: 'meeting',  synced: false },
  { id: 'e8',  title: 'Final Payment — Smith Wedding',  date: '2026-10-08', time: '12:00 PM', endTime: '12:00 PM', location: '',                       color: 'amber',   category: 'deadline', synced: false },
  { id: 'e9',  title: 'Winter Gala Consultation',      date: '2026-10-22', time: '3:00 PM',  endTime: '4:30 PM',  location: 'Office',                 color: 'sky',     category: 'meeting',  synced: true },
  { id: 'e10', title: 'Summer Vibes Festival',         date: '2026-12-05', time: '12:00 PM', endTime: '10:00 PM', location: 'Central Park Pavilion',  color: 'purple',  category: 'event',    synced: true },
];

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

function SyncPanel({ onSync }: { onSync: () => void }) {
  const [syncing, setSyncing] = useState(false);

  const handleSync = async () => {
    setSyncing(true);
    await new Promise(r => setTimeout(r, 2000));
    setSyncing(false);
    onSync();
  };

  return (
    <div className="p-5 border border-white/10 rounded-2xl bg-white/5 space-y-4">
      <h3 className="text-sm font-bold text-white uppercase tracking-widest flex items-center gap-2">
        <Link2 className="w-4 h-4 text-indigo-400" /> Calendar Integrations
      </h3>
      <div className="space-y-2">
        {[
          { name: 'Google Calendar', connected: true, icon: '📅', count: 6 },
          { name: 'Outlook Calendar', connected: false, icon: '📧', count: 0 },
          { name: 'Apple Calendar', connected: false, icon: '🍎', count: 0 },
        ].map(cal => (
          <div key={cal.name} className="flex items-center justify-between p-3 bg-black/30 rounded-xl border border-white/5">
            <div className="flex items-center gap-3">
              <span className="text-lg">{cal.icon}</span>
              <div>
                <p className="text-xs font-bold text-white">{cal.name}</p>
                {cal.connected && <p className="text-[9px] text-zinc-500">{cal.count} events synced</p>}
              </div>
            </div>
            {cal.connected ? (
              <span className="text-[9px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full flex items-center gap-1">
                <CheckCircle2 className="w-2.5 h-2.5" /> Connected
              </span>
            ) : (
              <button className="text-[10px] font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-lg hover:bg-indigo-500/20 transition-all">
                Connect
              </button>
            )}
          </div>
        ))}
      </div>
      <button onClick={handleSync} disabled={syncing}
        className="w-full flex items-center justify-center gap-2 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all">
        <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
        {syncing ? 'Syncing…' : 'Sync All Calendars'}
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
  const { events: hookEvents, usingMockData } = useEvents();
  const [catFilter, setCatFilter]       = useState<CalendarEvent['category'] | 'all'>('all');
  const [view, setView]                 = useState<'month' | 'list'>('month');

  const EVENTS = useMemo(() => {
    if (usingMockData) return MOCK_EVENTS;
    const COLORS: EventColor[] = ['indigo', 'rose', 'emerald', 'amber', 'purple', 'sky'];
    return hookEvents.map((e, i) => ({
      id: e.id, title: e.name, date: e.date, time: e.time || '12:00 PM', endTime: '',
      location: e.location || '', color: COLORS[i % COLORS.length],
      category: 'event' as const, synced: true,
    }));
  }, [hookEvents, usingMockData]);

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
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
            <CalendarDays className="w-8 h-8 text-indigo-400" />
            Calendar
          </h1>
          <p className="text-zinc-400 mt-1">Multi-event view with calendar sync.</p>
        </div>
        <div className="flex gap-2">
          <div className="flex bg-white/5 border border-white/10 rounded-lg p-0.5">
            <button onClick={() => setView('month')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${view === 'month' ? 'bg-indigo-500/20 text-indigo-300' : 'text-zinc-500'}`}>
              Month
            </button>
            <button onClick={() => setView('list')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${view === 'list' ? 'bg-indigo-500/20 text-indigo-300' : 'text-zinc-500'}`}>
              List
            </button>
          </div>
          <button onClick={() => addToast('New event form opened.', 'info')}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20">
            <Plus className="w-4 h-4" /> Add Event
          </button>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-2">
        <Filter className="w-4 h-4 text-zinc-500 shrink-0" />
        {(['all', 'event', 'meeting', 'deadline', 'personal'] as const).map(c => (
          <button key={c} onClick={() => setCatFilter(c)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize border transition-all ${
              catFilter === c ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300' : 'border-white/10 text-zinc-500 hover:border-white/20'
            }`}>
            {c === 'all' ? `All (${EVENTS.length})` : c}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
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
          <SyncPanel onSync={() => addToast('📅 All calendars synced successfully!', 'success')} />
        </div>
      </div>
    </div>
  );
}
