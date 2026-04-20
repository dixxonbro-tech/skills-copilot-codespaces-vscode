'use client';

import { useState } from 'react';
import { Plus, Search, Filter } from 'lucide-react';
import EventCard, { EventData, EventType } from '@/components/events/EventCard';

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
        <button className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-indigo-500/25">
          <Plus className="w-4 h-4" />
          Create Event
        </button>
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

      {/* Grid */}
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
            We couldn't find any events matching your current filters. Try adjusting your search or create a new event.
          </p>
        </div>
      )}
    </div>
  );
}
