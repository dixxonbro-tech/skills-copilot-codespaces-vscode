'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Circle, Clock, AlertTriangle, ChevronDown, Phone, MessageSquare, User, MapPin, Zap } from 'lucide-react';
import { toast } from 'sonner';

type BlockStatus = 'upcoming' | 'active' | 'done' | 'alert';

interface StaffContact {
  name: string;
  role: string;
  phone: string;
}

interface TimelineBlock {
  id: string;
  time: string;
  endTime?: string;
  title: string;
  detail?: string;
  location?: string;
  status: BlockStatus;
  owner?: string;
  staff?: StaffContact[];
  notes?: string;
}

const STATUS_CONFIG: Record<BlockStatus, { icon: React.ElementType; color: string; bg: string; label: string }> = {
  done:     { icon: CheckCircle2,   color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30', label: 'Done' },
  active:   { icon: Zap,           color: 'text-indigo-400',  bg: 'bg-indigo-500/10 border-indigo-500/30',   label: 'Now' },
  upcoming: { icon: Circle,        color: 'text-zinc-400',    bg: 'bg-white/5 border-white/10',              label: 'Up Next' },
  alert:    { icon: AlertTriangle, color: 'text-amber-400',   bg: 'bg-amber-500/10 border-amber-500/30',     label: 'Action Needed' },
};

const TIMELINE: TimelineBlock[] = [
  {
    id: 'b1', time: '10:00 AM', endTime: '11:00 AM',
    title: 'Venue Setup — Main Hall',
    detail: 'Tables, linens, centrepieces. Confirm with venue coordinator.',
    location: 'Main Hall, Floor 1',
    status: 'done',
    owner: 'Maria S.',
    staff: [
      { name: 'Maria Santos', role: 'Setup Lead', phone: '555-0101' },
      { name: 'James Kim', role: 'Décor', phone: '555-0102' },
    ],
  },
  {
    id: 'b2', time: '12:00 PM', endTime: '1:00 PM',
    title: 'Catering Arrival & Kitchen Check',
    detail: 'Gourmet Canvas team arrives. Verify headcount and dietary list.',
    location: 'Service Entrance, Rear',
    status: 'done',
    owner: 'Tony R.',
    staff: [{ name: 'Tony Rivera', role: 'Catering Liaison', phone: '555-0103' }],
  },
  {
    id: 'b3', time: '2:00 PM', endTime: '2:30 PM',
    title: 'Bridal Party Hair & Makeup',
    detail: 'Suite 204. Photographer arrives at 2:15 for getting-ready shots.',
    location: 'Suite 204',
    status: 'active',
    owner: 'You',
    staff: [
      { name: 'Alex Chen', role: 'Lead Photographer', phone: '555-0104' },
    ],
    notes: '⚠️ Bride running 10 min late — adjust ceremony start to 5:10 PM',
  },
  {
    id: 'b4', time: '3:30 PM', endTime: '3:45 PM',
    title: 'Ceremony Rehearsal Walkthrough',
    detail: 'Quick run with officiant. Confirm mic placement and processional music.',
    location: 'Garden Terrace',
    status: 'upcoming',
    staff: [
      { name: 'DJ Matrix', role: 'Sound & Music', phone: '555-0105' },
    ],
  },
  {
    id: 'b5', time: '5:00 PM',
    title: '🎊 Ceremony Begins',
    detail: 'Guests seated by 4:45. Processional starts on your cue.',
    location: 'Garden Terrace',
    status: 'upcoming',
    owner: 'All Staff',
  },
  {
    id: 'b6', time: '6:00 PM', endTime: '7:00 PM',
    title: 'Cocktail Hour',
    detail: 'Canapes service begins. DJ sets ambient playlist.',
    location: 'Foyer & Terrace',
    status: 'upcoming',
    staff: [
      { name: 'DJ Matrix', role: 'Sound & Music', phone: '555-0105' },
      { name: 'Tony Rivera', role: 'Catering Liaison', phone: '555-0103' },
    ],
  },
  {
    id: 'b7', time: '7:00 PM', endTime: '10:00 PM',
    title: 'Reception & Dinner Service',
    detail: 'First dance at 7:15. Toasts at 8:00. Cake cutting at 9:30.',
    location: 'Grand Ballroom',
    status: 'upcoming',
    owner: 'All Staff',
    notes: 'DJ playlist: Romantic → Upbeat after toasts',
  },
  {
    id: 'b8', time: '10:00 PM',
    title: 'Send-Off & Breakdown',
    detail: 'Sparkler exit. Vendor breakdown begins immediately after.',
    location: 'Main Entrance',
    status: 'upcoming',
    staff: [
      { name: 'Maria Santos', role: 'Breakdown Lead', phone: '555-0101' },
    ],
  },
];

function TimelineBlock({ block, isLast }: { block: TimelineBlock; isLast: boolean }) {
  const [expanded, setExpanded] = useState(block.status === 'active' || block.status === 'alert');
  const cfg = STATUS_CONFIG[block.status];
  const Icon = cfg.icon;

  const handleCall = (phone: string, name: string) => {
    toast.success(`Calling ${name}…`, { description: phone });
  };

  const handleText = (phone: string, name: string) => {
    toast.success(`Opening message to ${name}…`, { description: phone });
  };

  return (
    <div className="flex gap-3">
      {/* Timeline spine */}
      <div className="flex flex-col items-center shrink-0 w-10">
        <div className={`w-9 h-9 rounded-full border-2 flex items-center justify-center ${cfg.bg} shrink-0`}>
          <Icon className={`w-4 h-4 ${cfg.color}`} />
        </div>
        {!isLast && <div className="w-0.5 flex-1 bg-white/10 mt-1 mb-1 min-h-[20px]" />}
      </div>

      {/* Card */}
      <div className={`flex-1 mb-3 rounded-2xl border overflow-hidden ${cfg.bg}`}>
        {/* Header row — always visible */}
        <button
          className="w-full text-left p-4 flex items-start gap-3 active:bg-white/5 transition-colors"
          onClick={() => setExpanded(!expanded)}
        >
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className={`text-[10px] font-bold uppercase tracking-widest ${cfg.color}`}>{cfg.label}</span>
              {block.notes && <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0" />}
            </div>
            <div className="flex items-baseline gap-2 mb-1">
              <span className="text-xs font-mono text-zinc-400 shrink-0">{block.time}{block.endTime ? ` – ${block.endTime}` : ''}</span>
            </div>
            <h3 className={`font-semibold text-base leading-snug ${block.status === 'done' ? 'text-zinc-500' : 'text-white'}`}>
              {block.title}
            </h3>
            {block.location && (
              <p className="text-xs text-zinc-500 mt-1 flex items-center gap-1">
                <MapPin className="w-3 h-3 shrink-0" />{block.location}
              </p>
            )}
          </div>
          <ChevronDown className={`w-4 h-4 text-zinc-500 shrink-0 mt-1 transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </button>

        {/* Expanded details */}
        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="px-4 pb-4 space-y-3 border-t border-white/10 pt-3">
                {block.detail && (
                  <p className="text-sm text-zinc-300 leading-relaxed">{block.detail}</p>
                )}

                {block.notes && (
                  <div className="flex items-start gap-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <p className="text-sm text-amber-200">{block.notes}</p>
                  </div>
                )}

                {block.owner && (
                  <div className="flex items-center gap-2 text-sm text-zinc-400">
                    <User className="w-4 h-4 text-zinc-500" />
                    <span>Owner: <span className="text-zinc-200 font-medium">{block.owner}</span></span>
                  </div>
                )}

                {block.staff && block.staff.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Staff on this block</p>
                    {block.staff.map((s) => (
                      <div key={s.phone} className="flex items-center gap-3 p-3 bg-black/30 rounded-xl">
                        <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                          <User className="w-4 h-4 text-zinc-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-white truncate">{s.name}</p>
                          <p className="text-xs text-zinc-500">{s.role}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleCall(s.phone, s.name)}
                            className="w-9 h-9 rounded-full bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400 active:scale-95 transition-transform"
                            aria-label={`Call ${s.name}`}
                          >
                            <Phone className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleText(s.phone, s.name)}
                            className="w-9 h-9 rounded-full bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center text-indigo-400 active:scale-95 transition-transform"
                            aria-label={`Text ${s.name}`}
                          >
                            <MessageSquare className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Quick status update */}
                {block.status !== 'done' && (
                  <button
                    onClick={() => {
                      toast.success(`"${block.title}" marked as done`);
                    }}
                    className="w-full py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-medium flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Mark as Done
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function DayOfTimeline() {
  const eventName = 'Smith-Johnson Wedding';
  const eventDate = 'Saturday, October 15, 2026';
  const activeCount = TIMELINE.filter(b => b.status === 'active').length;
  const alertCount = TIMELINE.filter(b => b.status === 'alert').length;
  const doneCount = TIMELINE.filter(b => b.status === 'done').length;

  return (
    <div className="max-w-2xl mx-auto pb-8">
      {/* Sticky event header */}
      <div className="sticky top-0 z-20 bg-[#0a0a0a]/95 backdrop-blur-md border-b border-white/10 mb-6 -mx-4 md:-mx-8 px-4 md:px-8 py-4">
        <h1 className="text-lg font-bold text-white">{eventName}</h1>
        <div className="flex items-center gap-4 mt-1">
          <p className="text-sm text-zinc-400">{eventDate}</p>
          <div className="flex items-center gap-3">
            {doneCount > 0 && <span className="text-xs text-emerald-400 font-medium">{doneCount} done</span>}
            {activeCount > 0 && <span className="text-xs text-indigo-400 font-medium animate-pulse">{activeCount} active</span>}
            {alertCount > 0 && <span className="text-xs text-amber-400 font-medium">{alertCount} alert</span>}
          </div>
        </div>
      </div>

      {/* Timeline blocks */}
      <div className="space-y-0">
        {TIMELINE.map((block, i) => (
          <TimelineBlock key={block.id} block={block} isLast={i === TIMELINE.length - 1} />
        ))}
      </div>
    </div>
  );
}
