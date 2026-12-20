'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useState } from 'react';
import { Plus, Search, Filter, Calendar, MapPin, Users, Clock, ArrowRight, MessageSquare, Globe, Crown, LayoutGrid, List, ArrowDownToLine, RefreshCw, Info } from 'lucide-react';
import EventCard, { EventData, EventType, EventStatus } from '@/components/events/EventCard';
import EventPipeline from '@/components/events/EventPipeline';
import { NewProspectModal, ImportEventsModal, type CreateEventPayload } from '@/components/events/NewProspectModal';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';
import { motion } from 'framer-motion';
import { useEvents } from '@/hooks/useEvents';

// Static fallback used only by ClientEventsView
const clientFallbackEvent: EventData = {
  id: '1', name: 'Smith-Johnson Wedding', type: 'Wedding', date: 'Oct 15, 2026', time: '4:00 PM',
  location: 'The Grand Estate, NY', clientName: 'Sarah Smith', guestCount: 150,
  status: 'Planning', budget: 45000, progress: 65,
  imageUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&q=80&w=800',
};

const eventTypes: (EventType | 'All')[] = ['All', 'Wedding', 'Corporate', 'Concert', 'Private Party'];

// ── Client Event View ─────────────────────────────────────────────────────────

function ClientEventsView() {
  const daysUntil = 177;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* My Event Header */}
      <div>
        <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-2">Your Event</p>
        <h1 className="text-3xl font-black tracking-tight text-white">{clientFallbackEvent.name}</h1>
        <p className="text-zinc-400 mt-1 text-sm">Your event account, mood boards, and collaboration — all in one place.</p>
      </div>

      {/* Event card — expanded */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        className="p-6 rounded-2xl border border-indigo-500/20 bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-transparent relative overflow-hidden">
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center text-white text-lg font-black shrink-0">SJ</div>
              <div>
                <h2 className="text-xl font-black text-white">{clientFallbackEvent.name}</h2>
                <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded">{clientFallbackEvent.status}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              {[
                { icon: Calendar, label: clientFallbackEvent.date, sub: clientFallbackEvent.time },
                { icon: MapPin, label: clientFallbackEvent.location, sub: '' },
                { icon: Users, label: `${clientFallbackEvent.guestCount} Guests`, sub: '' },
                { icon: Clock, label: `${daysUntil} Days Away`, sub: '' },
              ].map(({ icon: Icon, label, sub }) => (
                <div key={label} className="flex items-center gap-2 text-zinc-300">
                  <Icon className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                  <div>
                    <p className="font-semibold">{label}</p>
                    {sub && <p className="text-[10px] text-zinc-500">{sub}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2 shrink-0">
            <div className="text-center px-6 py-3 bg-black/30 rounded-2xl border border-white/10">
              <p className="text-4xl font-black text-indigo-400 tabular-nums">{daysUntil}</p>
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">Days Until</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Quick Access Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          { href: '/dashboard', label: 'Mood Board Studio', desc: 'Create & manage your Draft and Showcase boards', icon: Globe, color: 'indigo', badge: 'Studio' },
          { href: '/dashboard/events/1/collab', label: 'Collaboration Station', desc: 'Work together with your coordinator in real-time', icon: MessageSquare, color: 'purple', badge: 'Live' },
          { href: '/dashboard/events/1/portal', label: 'Event Portal', desc: 'Budget, billing, diary & communications', icon: Crown, color: 'amber', badge: '' },
          { href: '/dashboard/events/1/timeline', label: 'Day-of Timeline', desc: 'View and track your live event schedule', icon: Clock, color: 'rose', badge: 'Live' },
          { href: '/dashboard/documents', label: 'Contracts & Documents', desc: 'Sign, download, and manage agreements', icon: LogoIcon, color: 'emerald', badge: '' },
          { href: '/dashboard/support', label: 'Support', desc: 'Help center and live chat', icon: Search, color: 'zinc', badge: '' },
        ].map(({ href, label, desc, icon: Icon, color, badge }) => (
          <Link key={href} href={href}>
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
              className={`p-5 rounded-2xl border border-${color}-500/20 bg-${color}-500/5 hover:bg-${color}-500/10 transition-all group cursor-pointer h-full`}>
              <div className="flex items-center justify-between mb-3">
                <div className={`w-9 h-9 rounded-xl bg-${color}-500/10 border border-${color}-500/20 flex items-center justify-center`}>
                  <Icon className={`w-4 h-4 text-${color}-400`} />
                </div>
                {badge && (
                  <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 bg-${color}-500/10 border border-${color}-500/20 rounded text-${color}-400`}>{badge}</span>
                )}
              </div>
              <h3 className="text-sm font-bold text-white mb-1">{label}</h3>
              <p className="text-[11px] text-zinc-500 leading-relaxed">{desc}</p>
              <div className="flex items-center gap-1 mt-3">
                <span className={`text-[10px] font-bold text-${color}-400 group-hover:text-${color}-300`}>Open</span>
                <ArrowRight className={`w-3 h-3 text-${color}-500 group-hover:translate-x-0.5 transition-transform`} />
              </div>
            </motion.div>
          </Link>
        ))}
      </div>

      {/* Collab Station Preview */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
        className="p-6 rounded-2xl border border-purple-500/20 bg-purple-500/5 relative overflow-hidden">
        <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
              <MessageSquare className="w-6 h-6 text-purple-400" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">Collaboration Station</h3>
              <p className="text-xs text-zinc-400 mt-0.5">Your shared workspace with your coordinator — event briefs, milestones, notes, and real-time chat.</p>
              <div className="flex items-center gap-3 mt-2">
                <div className="flex -space-x-1.5">
                  {['AR', 'JL', 'SS'].map((initials, i) => (
                    <div key={i} className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-[9px] font-black text-white border border-zinc-900">
                      {initials}
                    </div>
                  ))}
                </div>
                <span className="text-[10px] font-bold text-zinc-500">3 collaborators active</span>
              </div>
            </div>
          </div>
          <Link href="/dashboard/events/1/collab"
            className="flex items-center gap-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-purple-500/20 shrink-0">
            <MessageSquare className="w-4 h-4" /> Open Collab
          </Link>
        </div>
      </motion.div>
    </div>
  );
}

// ── Standard Events Hub (Coordinator/Mastermind/DJ/Vendor) ────────────────────

function StandardEventsHub() {
  const [filter, setFilter] = useState<EventType | 'All'>('All');
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'cards' | 'list' | 'pipeline'>('pipeline');
  const [showNewProspect, setShowNewProspect] = useState(false);
  const [showImport, setShowImport] = useState(false);

  // Live Supabase data with mock fallback
  const { events: liveEvents, loading, error, createEvent } = useEvents();
  const { addToast } = useAppStore();

  // Shape live events to EventData for EventCard
  const allEvents: EventData[] = liveEvents.map(e => ({
    id: e.id,
    name: e.name,
    type: e.type as EventType,
    date: e.date,
    time: e.time,
    location: e.location,
    clientName: e.clientName,
    guestCount: e.guestCount,
    status: (['active', 'day_of'].includes(e.stage) ? 'Confirmed' : e.stage === 'completed' ? 'Completed' : 'Planning') as EventStatus,
    budget: e.budget,
    progress: 50,  // computed from tasks in future
  }));

  const filteredEvents = allEvents.filter(event => {
    const matchesFilter = filter === 'All' || event.type === filter;
    const matchesSearch = event.name.toLowerCase().includes(search.toLowerCase()) ||
                          event.clientName.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="max-w-[1800px] mx-auto space-y-6">

      {/* Live data status banner */}
      {error && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
          <Info className="w-4 h-4" /> {error}
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Event Hub</h1>
          <p className="text-zinc-400 mt-1 text-sm">
            {loading ? 'Loading events…' : `${allEvents.length} event${allEvents.length !== 1 ? 's' : ''} · Manage your full event lifecycle.`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* View Toggle */}
          <div className="flex bg-white/5 border border-white/10 rounded-lg p-0.5">
            {([['cards', LayoutGrid], ['list', List], ['pipeline', ArrowRight]] as const).map(([v, Icon]) => (
              <button
                key={v}
                onClick={() => setView(v as 'cards' | 'list' | 'pipeline')}
                title={v.charAt(0).toUpperCase() + v.slice(1) + ' view'}
                className={`p-2 rounded-md text-xs font-bold transition-all ${view === v ? 'bg-indigo-500/20 text-indigo-300' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>

          {/* Import Existing */}
          <button
            onClick={() => setShowImport(true)}
            className="flex items-center gap-2 px-3 py-2 bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10 rounded-lg text-sm font-medium transition-colors"
          >
            <ArrowDownToLine className="w-4 h-4" /> IMPORT
          </button>

          {/* New Prospect */}
          <button
            onClick={() => setShowNewProspect(true)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-bold transition-colors shadow-lg shadow-indigo-500/25"
          >
            <Plus className="w-4 h-4" /> New Prospect
          </button>
        </div>
      </div>

      {/* Search & Filters — shown in card/list modes */}
      {view !== 'pipeline' && (
        <div className="flex flex-col sm:flex-row items-center gap-4 justify-between bg-white/5 border border-white/10 p-4 rounded-xl backdrop-blur-sm">
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input type="text" placeholder="Search events or clients..." value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50" />
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-2 sm:pb-0 hide-scrollbar">
            <Filter className="w-4 h-4 text-zinc-500 mr-2 shrink-0" />
            {eventTypes.map(type => (
              <button key={type} onClick={() => setFilter(type as EventType | 'All')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  filter === type ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' : 'bg-transparent text-zinc-400 hover:text-zinc-200 border border-transparent hover:border-white/10'
                }`}>{type}</button>
            ))}
          </div>
        </div>
      )}

      {/* Cards View */}
      {view === 'cards' && (
        filteredEvents.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((event, index) => (
              <EventCard key={event.id} event={event} index={index} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center border border-white/5 rounded-2xl bg-white/[0.02]">
            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4">
              <Search className="w-8 h-8 text-zinc-500" />
            </div>
            <h3 className="text-xl font-medium text-white mb-2">No events found</h3>
            <p className="text-zinc-400 max-w-md mx-auto">Adjust your filters or create a new event.</p>
          </div>
        )
      )}

      {/* List View */}
      {view === 'list' && (
        <div className="overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0">
        <div className="rounded-xl border border-white/10 overflow-hidden min-w-[640px]">
          <table className="w-full">
            <thead className="border-b border-white/10 bg-white/3">
              <tr>
                {['Event', 'Type', 'Date', 'Client', 'Guests', 'Budget', 'Status'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-widest text-zinc-500">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredEvents.map(event => (
                <tr key={event.id} className="border-t border-white/5 hover:bg-white/3 transition-colors group cursor-pointer"
                  onClick={() => window.location.href = `/dashboard/events/${event.id}`}
                >
                  <td className="px-4 py-3 text-sm font-semibold text-white">{event.name}</td>
                  <td className="px-4 py-3 text-xs text-zinc-500">{event.type}</td>
                  <td className="px-4 py-3 text-xs text-zinc-400">{event.date}</td>
                  <td className="px-4 py-3 text-xs text-zinc-400">{event.clientName}</td>
                  <td className="px-4 py-3 text-xs text-zinc-400">{event.guestCount}</td>
                  <td className="px-4 py-3 text-xs text-zinc-400">${event.budget.toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${
                      event.status === 'Confirmed' ? 'text-violet-400 bg-violet-500/10 border-violet-500/20' :
                      event.status === 'In Progress' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' :
                      'text-blue-400 bg-blue-500/10 border-blue-500/20'
                    }`}>{event.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </div>
      )}

      {/* Pipeline View */}
      {view === 'pipeline' && <EventPipeline onViewChange={setView} />}

      {showNewProspect && (
        <NewProspectModal
          initialStage="prospect"
          onClose={() => setShowNewProspect(false)}
          onCreate={async (payload: CreateEventPayload) => {
            const created = await createEvent({ ...payload });
            if (created) {
              addToast(`✅ Created prospect "${created.name}"`, 'success');
              return true;
            }
            return false;
          }}
        />
      )}

      {showImport && (
        <ImportEventsModal
          onClose={() => setShowImport(false)}
          onImport={async (rows) => {
            let count = 0;
            for (const row of rows) {
              const created = await createEvent({ ...row });
              if (created) count++;
            }
            if (count > 0) {
              addToast(`✅ Imported ${count} event${count === 1 ? '' : 's'} into your pipeline`, 'success');
            }
            return count;
          }}
        />
      )}
    </div>
  );
}

// ── Main Export ────────────────────────────────────────────────────────────────

export default function EventsHub() {
  const { role } = useAppStore();

  if (role === 'Client') {
    return <ClientEventsView />;
  }

  return <StandardEventsHub />;
}
