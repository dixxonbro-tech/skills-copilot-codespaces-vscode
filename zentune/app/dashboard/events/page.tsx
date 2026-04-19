'use client';

import { useState } from 'react';
import { Plus, Search, Filter, LayoutGrid, Kanban, Calendar, User } from 'lucide-react';
import { motion } from 'framer-motion';
import EventCard, { EventData, EventType } from '@/components/events/EventCard';
import { EventSetupWizard } from '@/components/events/EventSetupWizard';
import { toast } from 'sonner';

const columns = [
  { id: 'Lead', title: 'Leads', color: '#8B5CF6' },
  { id: 'Planning', title: 'Active Planning', color: '#10B981' },
  { id: 'Confirmed', title: 'Confirmed', color: '#10B981' },
  { id: 'In Progress', title: 'Live / In Progress', color: '#F59E0B' },
  { id: 'Completed', title: 'Completed', color: '#6B7280' }
] as const;

// Mock Data
const mockEvents: EventData[] = [
  {
    id: '1',
    name: 'Smith-Johnson Wedding',
    type: 'Wedding',
    date: 'Oct 15, 2026',
    time: '4:00 PM',
    location: 'The Grand Estate, NY',
    clientName: 'Sarah Smith',
    guestCount: 150,
    status: 'Planning',
    budget: 45000,
  },
  {
    id: '2',
    name: 'TechCorp Annual Summit',
    type: 'Corporate',
    date: 'Nov 02, 2026',
    time: '9:00 AM',
    location: 'Moscone Center, SF',
    clientName: 'TechCorp Inc.',
    guestCount: 800,
    status: 'Confirmed',
    budget: 120000,
  },
  {
    id: '3',
    name: 'Summer Vibes Festival',
    type: 'Concert',
    date: 'Jul 20, 2026',
    time: '12:00 PM',
    location: 'Golden Gate Park',
    clientName: 'LiveMusic Productions',
    guestCount: 5000,
    status: 'In Progress',
    budget: 250000,
  },
  {
    id: '4',
    name: 'Davis Anniversary Gala',
    type: 'Private Party',
    date: 'Sep 05, 2026',
    time: '7:00 PM',
    location: 'Ritz Carlton, Chicago',
    clientName: 'Michael Davis',
    guestCount: 75,
    status: 'Planning',
    budget: 15000,
  },
];

const eventTypes: (EventType | 'All')[] = ['All', 'Wedding', 'Corporate', 'Concert', 'Private Party'];

export default function EventsHub() {
  const [filter, setFilter] = useState<EventType | 'All'>('All');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'ledger'>('grid');
  const [isWizardOpen, setIsWizardOpen] = useState(false);

  const filteredEvents = mockEvents.filter(event => {
    const matchesFilter = filter === 'All' || event.type === filter;
    const matchesSearch = event.name.toLowerCase().includes(search.toLowerCase()) || 
                          event.clientName.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Event Hub</h1>
          <p className="text-zinc-400 mt-1">Manage and track all your upcoming events.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex bg-white/5 border border-white/10 rounded-lg p-1 mr-2">
            <button 
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition-all ${viewMode === 'grid' ? 'bg-indigo-600 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setViewMode('ledger')}
              className={`p-1.5 rounded-md transition-all ${viewMode === 'ledger' ? 'bg-indigo-600 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              <Kanban className="w-4 h-4" />
            </button>
          </div>
          <button 
            onClick={() => setIsWizardOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-indigo-500/25"
          >
            <Plus className="w-4 h-4" />
            Create Event
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row items-center gap-4 justify-between bg-white/5 border border-white/10 p-4 rounded-xl backdrop-blur-sm">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input 
            type="text" 
            placeholder="Search events or clients..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-black/40 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          />
        </div>
        
        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-2 sm:pb-0 hide-scrollbar">
          <Filter className="w-4 h-4 text-zinc-500 mr-2 shrink-0" />
          {eventTypes.map(type => (
            <button
              key={type}
              onClick={() => setFilter(type as any)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                filter === type 
                  ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' 
                  : 'bg-transparent text-zinc-400 hover:text-zinc-200 border border-transparent hover:border-white/10'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {viewMode === 'grid' ? (
        filteredEvents.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((event, index) => (
              <EventCard key={event.id} event={event} index={index} />
            ))}
          </div>
        ) : (
          <EmptyState />
        )
      ) : (
        /* Kanban Board (Ledger) */
        <div className="overflow-x-auto pb-4 custom-scrollbar">
          <div className="flex gap-6 min-w-max min-h-[500px]">
            {columns.map((column, columnIndex) => {
              const columnEvents = filteredEvents.filter(e => e.status === column.id);
              
              return (
                <div key={column.id} className="w-80 flex flex-col">
                  {/* Column Header */}
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-zinc-200 font-medium text-sm flex items-center gap-2">
                        {column.title}
                        <span className="px-1.5 py-0.5 bg-white/5 text-zinc-500 text-[10px] rounded-md border border-white/5">
                          {columnEvents.length}
                        </span>
                      </h3>
                    </div>
                    <div className="h-0.5 rounded-full" style={{ backgroundColor: column.color, opacity: 0.5 }} />
                  </div>

                  {/* Cards */}
                  <div className="flex-1 space-y-3">
                    {columnEvents.map((event, eventIndex) => (
                      <motion.div
                        key={event.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: eventIndex * 0.05 }}
                        whileHover={{ scale: 1.02, y: -2 }}
                        className="bg-[#121212] border border-white/10 p-4 rounded-xl hover:border-indigo-500/30 transition-all cursor-move group shadow-lg"
                      >
                        <div className="flex justify-between items-start mb-3">
                          <h4 className="text-white font-medium text-sm leading-tight group-hover:text-indigo-400 transition-colors">
                            {event.name}
                          </h4>
                        </div>
                        
                        <div className="space-y-1.5 mb-4">
                          <div className="flex items-center gap-2 text-[11px] text-zinc-500">
                            <Calendar className="w-3 h-3" />
                            <span>{event.date}</span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-zinc-500">
                            <User className="w-3 h-3" />
                            <span>{event.clientName}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-white/5">
                          <span className="text-[10px] font-mono text-zinc-400">${event.budget?.toLocaleString()}</span>
                          <div className="w-6 h-6 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-[10px] text-indigo-400 font-bold">
                            {event.clientName.split(' ').map(n => n[0]).join('')}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                    
                    <button 
                      onClick={() => setIsWizardOpen(true)}
                      className="w-full py-2 border border-dashed border-white/5 hover:border-white/10 rounded-lg text-[11px] text-zinc-600 hover:text-zinc-400 transition-all flex items-center justify-center gap-2 group"
                    >
                      <Plus className="w-3 h-3 group-hover:scale-110 transition-transform" />
                      Add to {column.title}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <EventSetupWizard 
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        importedEvents={[{ name: 'New Event', date: new Date().toISOString() }]}
        onComplete={() => {
          setIsWizardOpen(false);
          // Refresh events here
        }}
      />
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center border border-white/5 rounded-2xl bg-white/[0.02]">
      <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4">
        <Search className="w-8 h-8 text-zinc-500" />
      </div>
      <h3 className="text-xl font-medium text-white mb-2">No events found</h3>
      <p className="text-zinc-400 max-w-md mx-auto">
        We couldn't find any events matching your current filters. Try adjusting your search or create a new event.
      </p>
    </div>
  );
}
