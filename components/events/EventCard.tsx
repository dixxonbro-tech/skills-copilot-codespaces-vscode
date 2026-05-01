import { motion } from 'framer-motion';
import { Calendar, MapPin, Users, MoreHorizontal, Clock } from 'lucide-react';

export type EventStatus = 'Planning' | 'Confirmed' | 'In Progress' | 'Completed';
export type EventType = 'Wedding' | 'Corporate' | 'Concert' | 'Private Party';

export interface EventData {
  id: string;
  name: string;
  type: EventType;
  date: string;
  time: string;
  location: string;
  clientName: string;
  guestCount: number;
  status: EventStatus;
  budget: number;
  imageUrl?: string;
  progress?: number;
}

interface EventCardProps {
  event: EventData;
  index: number;
}

const statusColors: Record<EventStatus, string> = {
  'Planning': 'bg-blue-500/80 text-white border-blue-500',
  'Confirmed': 'bg-emerald-500/80 text-white border-emerald-500',
  'In Progress': 'bg-purple-500/80 text-white border-purple-500',
  'Completed': 'bg-zinc-500/80 text-white border-zinc-500',
};

const progressBarColors: Record<EventStatus, string> = {
  'Planning': 'bg-blue-500',
  'Confirmed': 'bg-emerald-500',
  'In Progress': 'bg-purple-500',
  'Completed': 'bg-zinc-500',
};

export default function EventCard({ event, index }: EventCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="group relative rounded-2xl border border-white/10 bg-black/40 hover:bg-white/5 transition-colors overflow-hidden backdrop-blur-sm"
    >
      {/* Image Header */}
      <div className="h-36 w-full relative">
        <img 
          src={event.imageUrl || 'https://images.unsplash.com/photo-1511556532299-8f662fc26c06?auto=format&fit=crop&q=80&w=800'} 
          alt={event.name}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
        
        {/* Badges overlay */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-start">
          <span className="text-xs font-medium px-2 py-1 rounded-md bg-black/50 backdrop-blur-md border border-white/10 text-white">
            {event.type}
          </span>
          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full border ${statusColors[event.status]} backdrop-blur-md shadow-lg`}>
            {event.status}
          </span>
        </div>
      </div>

      <div className="p-5">
        <div className="flex justify-between items-start mb-4">
          <h3 className="text-lg font-bold text-white group-hover:text-indigo-400 transition-colors leading-tight pr-4">
            {event.name}
          </h3>
          <button className="p-1 hover:bg-white/10 rounded-full transition-colors text-zinc-400 hover:text-white shrink-0 -mt-1 -mr-1">
            <MoreHorizontal className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-4 text-xs text-zinc-400 mb-6">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-zinc-500" />
            <span>{event.date}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-zinc-500" />
            <span>{event.guestCount} Reg</span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${event.progress || 0}%` }}
              transition={{ duration: 1, delay: 0.2 }}
              className={`h-full rounded-full shadow-[0_0_10px_currentColor] ${progressBarColors[event.status] || 'bg-indigo-500'}`}
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
