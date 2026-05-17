'use client';

import { motion } from 'framer-motion';
import { Calendar, Users, ArrowRight, Radio, Edit3, ListOrdered } from 'lucide-react';
import Link from 'next/link';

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

const STATUS_STYLES: Record<EventStatus, { badge: string; bar: string }> = {
  'Planning':    { badge: 'bg-blue-500/10 text-blue-400 border-blue-500/20',     bar: 'bg-blue-500'    },
  'Confirmed':   { badge: 'bg-violet-500/10 text-violet-400 border-violet-500/20', bar: 'bg-violet-500' },
  'In Progress': { badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', bar: 'bg-emerald-500' },
  'Completed':   { badge: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20',     bar: 'bg-zinc-500'    },
};

export default function EventCard({ event, index }: EventCardProps) {
  const styles = STATUS_STYLES[event.status];
  const base = `/dashboard/events/${event.id}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      className="group relative rounded-2xl border border-white/10 bg-[#0d0d14] hover:border-indigo-500/30 transition-all overflow-hidden"
    >
      {/* Cover image */}
      <div className="h-40 w-full relative overflow-hidden">
        <img
          src={event.imageUrl || 'https://images.unsplash.com/photo-1511556532299-8f662fc26c06?auto=format&fit=crop&q=80&w=800'}
          alt={event.name}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0d0d14] via-black/40 to-transparent" />

        {/* Type + Status badges */}
        <div className="absolute top-3 left-3 right-3 flex justify-between items-center">
          <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-md bg-black/60 backdrop-blur-sm border border-white/10 text-zinc-300">
            {event.type}
          </span>
          <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-full border backdrop-blur-sm ${styles.badge}`}>
            {event.status}
          </span>
        </div>
      </div>

      <div className="p-5">
        {/* Name + client */}
        <h3 className="text-base font-black text-white group-hover:text-indigo-300 transition-colors leading-tight mb-0.5">
          {event.name}
        </h3>
        <p className="text-[11px] text-zinc-500 mb-4">{event.clientName}</p>

        {/* Meta */}
        <div className="flex items-center gap-4 text-[11px] text-zinc-500 mb-4">
          <span className="flex items-center gap-1.5">
            <Calendar className="w-3 h-3 text-zinc-600" /> {event.date}
          </span>
          <span className="flex items-center gap-1.5">
            <Users className="w-3 h-3 text-zinc-600" /> {event.guestCount.toLocaleString()}
          </span>
        </div>

        {/* Progress */}
        {(event.progress ?? 0) > 0 && (
          <div className="mb-5">
            <div className="flex justify-between text-[9px] text-zinc-600 mb-1">
              <span>Progress</span>
              <span>{event.progress}%</span>
            </div>
            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${event.progress ?? 0}%` }}
                transition={{ duration: 0.8, delay: 0.15 + index * 0.05 }}
                className={`h-full rounded-full ${styles.bar}`}
              />
            </div>
          </div>
        )}

        {/* CTAs — Open Workspace is the hero action */}
        <div className="space-y-2">
          <Link
            href={base}
            className="flex items-center justify-between w-full px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[13px] font-bold transition-all shadow-lg shadow-indigo-500/20 group/cta"
          >
            <span>Open Workspace</span>
            <ArrowRight className="w-4 h-4 group-hover/cta:translate-x-0.5 transition-transform" />
          </Link>

          {/* Quick-access secondary actions */}
          <div className="grid grid-cols-3 gap-1.5">
            <Link
              href={`${base}/timeline`}
              className="flex items-center justify-center gap-1.5 py-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 rounded-lg text-[10px] font-bold transition-all"
            >
              <Radio className="w-3 h-3" /> Live
            </Link>
            <Link
              href={`${base}/run-of-show`}
              className="flex items-center justify-center gap-1.5 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 hover:text-white rounded-lg text-[10px] font-bold transition-all"
            >
              <ListOrdered className="w-3 h-3" /> ROS
            </Link>
            <Link
              href={`${base}/editor`}
              className="flex items-center justify-center gap-1.5 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 hover:text-white rounded-lg text-[10px] font-bold transition-all"
            >
              <Edit3 className="w-3 h-3" /> Edit
            </Link>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
