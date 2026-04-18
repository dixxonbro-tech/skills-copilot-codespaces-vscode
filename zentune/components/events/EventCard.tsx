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
}

interface EventCardProps {
  event: EventData;
  index: number;
}

const statusColors: Record<EventStatus, string> = {
  'Planning': 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  'Confirmed': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  'In Progress': 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  'Completed': 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20',
};

export default function EventCard({ event, index }: EventCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="group relative rounded-2xl border border-white/10 bg-black/40 hover:bg-white/5 transition-colors p-6 backdrop-blur-sm"
    >
      <div className="flex justify-between items-start mb-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-medium text-zinc-400 px-2 py-1 rounded bg-white/5 border border-white/10">
              {event.type}
            </span>
            <span className={`text-xs font-medium px-2 py-1 rounded border ${statusColors[event.status]}`}>
              {event.status}
            </span>
          </div>
          <h3 className="text-xl font-semibold text-white group-hover:text-indigo-400 transition-colors">
            {event.name}
          </h3>
          <p className="text-sm text-zinc-500 mt-1">Client: {event.clientName}</p>
        </div>
        <button className="p-2 hover:bg-white/10 rounded-full transition-colors text-zinc-400 hover:text-white">
          <MoreHorizontal className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 mt-6">
        <div className="flex items-center gap-2 text-sm text-zinc-400">
          <Calendar className="w-4 h-4 text-zinc-500" />
          <span>{event.date}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-zinc-400">
          <Clock className="w-4 h-4 text-zinc-500" />
          <span>{event.time}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-zinc-400">
          <MapPin className="w-4 h-4 text-zinc-500" />
          <span className="truncate">{event.location}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-zinc-400">
          <Users className="w-4 h-4 text-zinc-500" />
          <span>{event.guestCount} Guests</span>
        </div>
      </div>
    </motion.div>
  );
}
