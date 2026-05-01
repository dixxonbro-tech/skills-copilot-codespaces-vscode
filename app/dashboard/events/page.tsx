'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useState } from 'react';
import { Plus, Search, Filter, Calendar, MapPin, Users, Clock, ArrowRight, MessageSquare, Globe, Crown, DollarSign } from 'lucide-react';
import EventCard, { EventData, EventType } from '@/components/events/EventCard';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';
import { motion } from 'framer-motion';

// Mock Data — full roster for coordinators/masterminds
const mockEvents: EventData[] = [
  { id: '1', name: 'Smith-Johnson Wedding', type: 'Wedding', date: 'Oct 15, 2026', time: '4:00 PM', location: 'The Grand Estate, NY', clientName: 'Sarah Smith', guestCount: 150, status: 'Planning', budget: 45000, progress: 65, imageUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&q=80&w=800' },
  { id: '2', name: 'TechCorp Annual Summit', type: 'Corporate', date: 'Nov 02, 2026', time: '9:00 AM', location: 'Moscone Center, SF', clientName: 'TechCorp Inc.', guestCount: 800, status: 'Confirmed', budget: 120000, progress: 85, imageUrl: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&q=80&w=800' },
  { id: '3', name: 'Summer Vibes Festival', type: 'Concert', date: 'Jul 20, 2026', time: '12:00 PM', location: 'Golden Gate Park', clientName: 'LiveMusic Productions', guestCount: 5000, status: 'In Progress', budget: 250000, progress: 45, imageUrl: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&q=80&w=800' },
  { id: '4', name: 'Davis Anniversary Gala', type: 'Private Party', date: 'Sep 05, 2026', time: '7:00 PM', location: 'Ritz Carlton, Chicago', clientName: 'Michael Davis', guestCount: 75, status: 'Planning', budget: 15000, progress: 15, imageUrl: 'https://images.unsplash.com/photo-1530103862676-de8892b12fa6?auto=format&fit=crop&q=80&w=800' },
];

// Client only sees their single event
const clientEvent = mockEvents[0];

const eventTypes: (EventType | 'All')[] = ['All', 'Wedding', 'Corporate', 'Concert', 'Private Party'];

// ── Client Event View ─────────────────────────────────────────────────────────

function ClientEventsView() {
  const daysUntil = 177;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* My Event Header */}
      <div>
        <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-2">Your Event</p>
        <h1 className="text-3xl font-black tracking-tight text-white">{clientEvent.name}</h1>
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
                <h2 className="text-xl font-black text-white">{clientEvent.name}</h2>
                <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded">{clientEvent.status}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              {[
                { icon: Calendar, label: clientEvent.date, sub: clientEvent.time },
                { icon: MapPin, label: clientEvent.location, sub: '' },
                { icon: Users, label: `${clientEvent.guestCount} Guests`, sub: '' },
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

// ── Pipeline Stages (Kanban from Zyntune2 EventsLedger) ───────────────────────

type PipelineStage = 'lead' | 'onboarding' | 'active' | 'finalizing' | 'completed';

const PIPELINE_COLUMNS: { id: PipelineStage; title: string; color: string }[] = [
  { id: 'lead',        title: 'Lead',            color: '#8B5CF6' },
  { id: 'onboarding',  title: 'Onboarding',      color: '#3B82F6' },
  { id: 'active',      title: 'Active Planning',  color: '#10B981' },
  { id: 'finalizing',  title: 'Finalizing',      color: '#F59E0B' },
  { id: 'completed',   title: 'Completed',       color: '#6B7280' },
];

interface PipelineEvent {
  id: string;
  name: string;
  date: string;
  clientName: string;
  clientAvatar: string;
  progress: number;
  stage: PipelineStage;
  budget: number;
}

const pipelineEvents: PipelineEvent[] = [
  { id: '1', name: 'Smith-Johnson Wedding',   date: 'Oct 15, 2026', clientName: 'Sarah Smith',     clientAvatar: 'SS', progress: 65, stage: 'active',     budget: 45000 },
  { id: '2', name: 'TechCorp Annual Summit',  date: 'Nov 02, 2026', clientName: 'TechCorp Inc.',   clientAvatar: 'TC', progress: 85, stage: 'finalizing', budget: 120000 },
  { id: '3', name: 'Summer Vibes Festival',   date: 'Jul 20, 2026', clientName: 'LiveMusic Prod.', clientAvatar: 'LM', progress: 45, stage: 'active',     budget: 250000 },
  { id: '4', name: 'Davis Anniversary Gala',  date: 'Sep 05, 2026', clientName: 'Michael Davis',   clientAvatar: 'MD', progress: 15, stage: 'lead',       budget: 15000 },
  { id: '5', name: 'Martinez Quinceañera',    date: 'Jul 08, 2026', clientName: 'Sofia Martinez',  clientAvatar: 'SM', progress: 20, stage: 'lead',       budget: 8000 },
  { id: '6', name: 'Wilson Corporate Summit', date: 'Aug 15, 2026', clientName: 'James Wilson',    clientAvatar: 'JW', progress: 30, stage: 'onboarding', budget: 35000 },
  { id: '7', name: 'Thompson Baby Shower',    date: 'May 12, 2026', clientName: 'Emma Thompson',   clientAvatar: 'ET', progress: 100, stage: 'completed', budget: 5000 },
];

// ── Pipeline Kanban View ──────────────────────────────────────────────────────

function PipelineKanban() {
  return (
    <div className="flex gap-4 h-[calc(100vh-16rem)] overflow-x-auto overflow-y-hidden pb-4 hide-scrollbar">
      {PIPELINE_COLUMNS.map((col, ci) => {
        const colEvents = pipelineEvents.filter(e => e.stage === col.id);
        return (
          <motion.div
            key={col.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: ci * 0.08 }}
            className="min-w-[270px] flex-1 flex flex-col"
          >
            {/* Column Header */}
            <div className="mb-3">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold text-white">{col.title}</h3>
                <span className="px-2 py-0.5 bg-white/10 text-zinc-400 text-[10px] font-bold rounded-full">
                  {colEvents.length}
                </span>
              </div>
              <div className="h-1 rounded-full" style={{ backgroundColor: col.color }} />
            </div>

            {/* Cards */}
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 hide-scrollbar">
              {colEvents.map((event, ei) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: ci * 0.08 + ei * 0.04 }}
                  whileHover={{ scale: 1.02, y: -2 }}
                  className="bg-white/5 rounded-xl p-4 border border-white/10 hover:border-white/20 cursor-pointer transition-all shadow-lg hover:shadow-xl"
                >
                  <div className="flex items-start justify-between mb-3">
                    <h4 className="text-sm font-bold text-white leading-tight flex-1 pr-2">{event.name}</h4>
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-black text-white shrink-0"
                      style={{ background: `linear-gradient(135deg, ${col.color}, ${col.color}cc)` }}
                    >
                      {event.clientAvatar}
                    </div>
                  </div>
                  <div className="space-y-1.5 mb-3">
                    <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                      <Calendar className="w-3 h-3" /><span>{event.date}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                      <Users className="w-3 h-3" /><span>{event.clientName}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                      <DollarSign className="w-3 h-3" />
                      <span className="font-bold text-zinc-400">${event.budget.toLocaleString()}</span>
                    </div>
                  </div>
                  {/* Progress */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[9px] text-zinc-600 uppercase tracking-widest font-bold">Progress</span>
                      <span className="text-[10px] text-white font-bold">{event.progress}%</span>
                    </div>
                    <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${event.progress}%` }}
                        transition={{ delay: ci * 0.1 + ei * 0.05 + 0.3, duration: 0.6 }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: col.color }}
                      />
                    </div>
                  </div>
                </motion.div>
              ))}
              {col.id !== 'completed' && (
                <button className="w-full py-3 border-2 border-dashed border-white/10 hover:border-white/20 rounded-xl text-zinc-600 hover:text-zinc-400 transition-all text-xs flex items-center justify-center gap-1.5">
                  <Plus className="w-3 h-3" /> Add Event
                </button>
              )}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

// ── Standard Events Hub (Coordinator/Mastermind/DJ/Vendor) ────────────────────

function StandardEventsHub() {
  const [filter, setFilter] = useState<EventType | 'All'>('All');
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'grid' | 'pipeline'>('grid');

  const filteredEvents = mockEvents.filter(event => {
    const matchesFilter = filter === 'All' || event.type === filter;
    const matchesSearch = event.name.toLowerCase().includes(search.toLowerCase()) ||
                          event.clientName.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Event Hub</h1>
          <p className="text-zinc-400 mt-1">Manage and track all your upcoming events.</p>
        </div>
        <div className="flex items-center gap-3">
          {/* View Toggle */}
          <div className="flex bg-white/5 border border-white/10 rounded-lg p-0.5">
            <button onClick={() => setView('grid')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${view === 'grid' ? 'bg-indigo-500/20 text-indigo-300' : 'text-zinc-500'}`}>
              Cards
            </button>
            <button onClick={() => setView('pipeline')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${view === 'pipeline' ? 'bg-indigo-500/20 text-indigo-300' : 'text-zinc-500'}`}>
              Pipeline
            </button>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-indigo-500/25">
            <Plus className="w-4 h-4" /> Create Event
          </button>
        </div>
      </div>

      {/* Pipeline Kanban View */}
      {view === 'pipeline' ? (
        <PipelineKanban />
      ) : (
        <>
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

          {filteredEvents.length > 0 ? (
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
              <p className="text-zinc-400 max-w-md mx-auto">
                We couldn&apos;t find any events matching your current filters. Try adjusting your search or create a new event.
              </p>
            </div>
          )}
        </>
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
