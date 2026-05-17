'use client';

/**
 * /dashboard/events/[id]  — Event Workspace Overview
 *
 * The "home base" tab of the event workspace.
 * Shows a at-a-glance summary and quick-access cards for each
 * workspace tool. All deep features (Timeline, ROS, Floor Plan, etc.)
 * live in their own tabs via the workspace layout tab bar.
 */

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion } from 'framer-motion';
import {
  Calendar, Clock, MapPin, DollarSign, ListTodo, Edit3, Check,
  Bot, AlertTriangle, Users, Copy, Download, TrendingUp, TrendingDown,
  Radio, ListOrdered, LayoutGrid, MessageSquare, Globe, CheckSquare,
  Users2, ArrowRight, Star, Mail, Phone, ExternalLink,
} from 'lucide-react';
import Link from 'next/link';
import { use, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AssignedStaffList from '@/components/events/AssignedStaffList';
import { useAppStore } from '@/lib/store';
import { exportTimelinePDF } from '@/lib/pdf';

// Quick-access workspace tools shown as cards on the overview
const WORKSPACE_TOOLS = [
  {
    slug: 'timeline',
    label: 'Live Timeline',
    desc: 'Track the real-time day-of schedule with auto-completion',
    icon: Radio,
    color: 'rose',
    badge: 'LIVE',
  },
  {
    slug: 'run-of-show',
    label: 'Run of Show',
    desc: 'Full cue-sheet with drag-and-drop ordering and audio cues',
    icon: ListOrdered,
    color: 'orange',
    badge: 'ROS',
  },
  {
    slug: 'editor',
    label: 'Timeline Editor',
    desc: 'Build and edit the event schedule block by block',
    icon: Edit3,
    color: 'indigo',
  },
  {
    slug: 'floor-plan',
    label: 'Floor Plan',
    desc: 'Interactive venue layout with table and element management',
    icon: LayoutGrid,
    color: 'purple',
  },
  {
    slug: 'guests',
    label: 'Guest List',
    desc: 'RSVPs, meal selections, headcount vs. capacity',
    icon: Users,
    color: 'blue',
  },
  {
    slug: 'vendors',
    label: 'Vendors',
    desc: 'Confirmed vendors, contracts, contacts, and status',
    icon: Users2,
    color: 'amber',
  },
  {
    slug: 'tasks',
    label: 'Tasks',
    desc: 'Open action items scoped to this event',
    icon: CheckSquare,
    color: 'emerald',
  },
  {
    slug: 'collab',
    label: 'Collab Station',
    desc: 'Shared workspace with client — notes, milestones, chat',
    icon: MessageSquare,
    color: 'violet',
  },
  {
    slug: 'portal',
    label: 'Client Portal',
    desc: 'Budget, billing, diary and client-facing communications',
    icon: Globe,
    color: 'teal',
  },
] as const;

const COLOR_MAP: Record<string, { border: string; bg: string; icon: string; badge: string; text: string }> = {
  rose:    { border: 'border-rose-500/20',    bg: 'bg-rose-500/5',    icon: 'text-rose-400',    badge: 'bg-rose-500/20 text-rose-400 border-rose-500/30',    text: 'text-rose-400'    },
  orange:  { border: 'border-orange-500/20',  bg: 'bg-orange-500/5',  icon: 'text-orange-400',  badge: 'bg-orange-500/20 text-orange-400 border-orange-500/30', text: 'text-orange-400'  },
  indigo:  { border: 'border-indigo-500/20',  bg: 'bg-indigo-500/5',  icon: 'text-indigo-400',  badge: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30', text: 'text-indigo-400'  },
  purple:  { border: 'border-purple-500/20',  bg: 'bg-purple-500/5',  icon: 'text-purple-400',  badge: 'bg-purple-500/20 text-purple-400 border-purple-500/30', text: 'text-purple-400'  },
  blue:    { border: 'border-blue-500/20',    bg: 'bg-blue-500/5',    icon: 'text-blue-400',    badge: 'bg-blue-500/20 text-blue-400 border-blue-500/30',    text: 'text-blue-400'    },
  amber:   { border: 'border-amber-500/20',   bg: 'bg-amber-500/5',   icon: 'text-amber-400',   badge: 'bg-amber-500/20 text-amber-400 border-amber-500/30',   text: 'text-amber-400'   },
  emerald: { border: 'border-emerald-500/20', bg: 'bg-emerald-500/5', icon: 'text-emerald-400', badge: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',text: 'text-emerald-400'},
  violet:  { border: 'border-violet-500/20',  bg: 'bg-violet-500/5',  icon: 'text-violet-400',  badge: 'bg-violet-500/20 text-violet-400 border-violet-500/30', text: 'text-violet-400'  },
  teal:    { border: 'border-teal-500/20',    bg: 'bg-teal-500/5',    icon: 'text-teal-400',    badge: 'bg-teal-500/20 text-teal-400 border-teal-500/30',    text: 'text-teal-400'    },
};

const mockEvent = {
  name: 'Smith-Johnson Wedding',
  type: 'Wedding',
  status: 'In Progress',
  date: 'Oct 15, 2026',
  time: '4:00 PM',
  location: 'The Grand Estate, NY',
  budget: '$45,000',
  spent: '$12,500',
  spentPct: 27.8,
};

export default function EventOverview({ params }: { params: Promise<{ id: string }> }) {
  const { id: eventId } = use(params);
  const { addToast, role } = useAppStore();
  const router = useRouter();

  // Clients always land on their portal
  useEffect(() => {
    if (role === 'Client') router.replace(`/dashboard/events/${eventId}/portal`);
  }, [role, eventId, router]);

  if (role === 'Client') {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3 text-zinc-400">
          <LogoIcon className="w-5 h-5 text-indigo-400 animate-spin" />
          <span className="text-sm font-medium">Redirecting to your Event Portal…</span>
        </div>
      </div>
    );
  }

  const handleExportPDF = () => {
    exportTimelinePDF({
      eventName: mockEvent.name,
      eventDate: 'October 15, 2026',
      venue: mockEvent.location,
      coordinator: 'Sarah J.',
      items: [
        { time: '2:00 PM', label: 'Vendor Load-In Begins',    assignedTo: 'All Vendors',      status: 'done'     },
        { time: '3:30 PM', label: 'Ceremony Rehearsal',       assignedTo: 'Coordinator Team', status: 'done'     },
        { time: '4:00 PM', label: 'Ceremony Begins',          assignedTo: 'DJ Marcus',        status: 'active', notes: 'Processional: "Can\'t Help Falling in Love"' },
        { time: '4:30 PM', label: 'Cocktail Hour',            assignedTo: 'Elite Catering',   status: 'upcoming' },
        { time: '5:30 PM', label: 'Reception Grand Entrance', assignedTo: 'DJ Marcus',        status: 'upcoming' },
        { time: '6:00 PM', label: 'Dinner Service',           assignedTo: 'Elite Catering',   status: 'upcoming' },
        { time: '7:00 PM', label: 'First Dance',              assignedTo: 'DJ Marcus',        status: 'upcoming', notes: '"Thinking Out Loud" - Ed Sheeran' },
        { time: '7:30 PM', label: 'Cake Cutting',             assignedTo: 'Coordinator',      status: 'upcoming' },
        { time: '10:00 PM',label: 'Last Song & Send-Off',     assignedTo: 'DJ Marcus',        status: 'upcoming' },
      ],
    });
    addToast('📄 Timeline PDF opened for print/save.', 'info');
  };

  const handleClone = () => {
    addToast('✨ Event cloned as template!', 'success');
    setTimeout(() => router.push('/dashboard/events'), 1200);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-20">

      {/* ── Top actions ──────────────────────────────────────────────────── */}
      <div className="flex items-center justify-end gap-3 -mt-2">
        <button
          onClick={handleExportPDF}
          className="flex items-center gap-2 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 hover:text-white rounded-lg text-xs font-bold transition-all"
        >
          <Download className="w-3.5 h-3.5" /> Export PDF
        </button>
        <button
          onClick={handleClone}
          className="flex items-center gap-2 px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 hover:text-white rounded-lg text-xs font-bold transition-all"
        >
          <Copy className="w-3.5 h-3.5" /> Clone as Template
        </button>
        <Link
          href={`/dashboard/events/${eventId}/editor`}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all shadow-lg shadow-indigo-500/25"
        >
          <Edit3 className="w-3.5 h-3.5" /> Edit Event
        </Link>
      </div>

      {/* ── Key details strip ────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-6 border border-white/10 rounded-2xl bg-white/[0.03] backdrop-blur-sm"
      >
        {[
          { icon: Calendar, label: 'Date',     value: mockEvent.date },
          { icon: Clock,    label: 'Time',     value: mockEvent.time },
          { icon: MapPin,   label: 'Venue',    value: mockEvent.location },
          { icon: Users,    label: 'Capacity', value: '150 guests' },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label}>
            <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest mb-1 flex items-center gap-1">
              <Icon className="w-3 h-3" /> {label}
            </p>
            <p className="text-white text-sm font-semibold truncate">{value}</p>
          </div>
        ))}
      </motion.div>

      {/* ── Main grid ────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Left: workspace tools grid + tasks ──────────────────────────── */}
        <div className="lg:col-span-2 space-y-8">

          {/* Workspace tools */}
          <div>
            <h2 className="text-[11px] font-black text-zinc-500 uppercase tracking-widest mb-4">Workspace Tools</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {WORKSPACE_TOOLS.map((tool, i) => {
                const c = COLOR_MAP[tool.color];
                return (
                  <motion.div
                    key={tool.slug}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                  >
                    <Link
                      href={`/dashboard/events/${eventId}/${tool.slug}`}
                      className={`group flex flex-col p-4 rounded-xl border ${c.border} ${c.bg} hover:brightness-125 transition-all h-full`}
                    >
                      <div className="flex items-center justify-between mb-2.5">
                        <tool.icon className={`w-4 h-4 ${c.icon}`} />
                        {'badge' in tool && (
                          <span className={`text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border animate-pulse ${c.badge}`}>
                            {tool.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[13px] font-bold text-white mb-1">{tool.label}</p>
                      <p className="text-[10px] text-zinc-500 leading-relaxed flex-1">{tool.desc}</p>
                      <div className={`flex items-center gap-1 mt-3 text-[10px] font-bold ${c.text} group-hover:gap-2 transition-all`}>
                        Open <ArrowRight className="w-3 h-3" />
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Open tasks */}
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="p-6 border border-white/10 rounded-2xl bg-white/[0.03] backdrop-blur-sm"
          >
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ListTodo className="w-4 h-4 text-indigo-400" /> Open Tasks
              </h3>
              <Link
                href={`/dashboard/events/${eventId}/tasks`}
                className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors"
              >
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="space-y-2.5">
              {[
                { label: 'Confirm floor plan layout with Grand Estate', due: 'Today',   urgent: true  },
                { label: 'Finalize catering menu selections',           due: 'Oct 10',  urgent: true  },
                { label: 'Send vendor arrival schedule to all parties', due: 'Oct 12',  urgent: false },
                { label: 'Review headcount with Elite Catering',        due: 'Oct 13',  urgent: false },
              ].map((task, i) => (
                <div key={i} className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                  task.urgent ? 'border-amber-500/20 bg-amber-500/5' : 'border-white/5 bg-black/20'
                }`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${task.urgent ? 'bg-amber-400' : 'bg-zinc-600'}`} />
                    <p className={`text-xs font-medium ${task.urgent ? 'text-amber-100' : 'text-zinc-300'}`}>{task.label}</p>
                  </div>
                  <span className={`text-[10px] font-bold shrink-0 ml-3 ${task.urgent ? 'text-amber-400' : 'text-zinc-500'}`}>{task.due}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Planning triage (Zynn) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
            className="p-6 border border-white/10 rounded-2xl bg-white/[0.03] backdrop-blur-sm"
          >
            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-5">
              <Bot className="w-4 h-4 text-purple-400" /> Zynn Triage Log
            </h3>
            <div className="space-y-3">
              {[
                { type: 'Venue',    action: 'Floor plan update requested by coordinator', pct: 98, status: 'Synced'           },
                { type: 'Catering', action: 'Menu revision for dietary restrictions',      pct: 92, status: 'Pending Approval'  },
                { type: 'Timeline', action: 'Shift "First Dance" +15 mins due to delay',  pct: 85, status: 'Flagged for Review' },
              ].map((item) => (
                <div key={item.type}
                  className="group flex items-center justify-between p-3.5 bg-black/30 rounded-xl border border-white/5 hover:border-indigo-500/20 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      item.status === 'Synced'           ? 'bg-emerald-500/10' :
                      item.status === 'Pending Approval' ? 'bg-purple-500/10'  : 'bg-amber-500/10'
                    }`}>
                      {item.status === 'Synced'           ? <Check       className="w-4 h-4 text-emerald-400" /> :
                       item.status === 'Pending Approval' ? <LogoIcon    className="w-4 h-4 text-purple-400"  /> :
                                                            <AlertTriangle className="w-4 h-4 text-amber-400" />}
                    </div>
                    <div>
                      <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">{item.type} · {item.pct}% match</p>
                      <p className="text-xs font-medium text-white mt-0.5">{item.action}</p>
                    </div>
                  </div>
                  <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border shrink-0 ml-3 ${
                    item.status === 'Synced'           ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' :
                    item.status === 'Pending Approval' ? 'text-purple-400 bg-purple-500/10 border-purple-500/20'   :
                                                         'text-amber-400 bg-amber-500/10 border-amber-500/20'
                  }`}>{item.status}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Right: budget + staff + Zynn insight ───────────────────────── */}
        <div className="space-y-6">

          {/* Budget */}
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="p-6 border border-white/10 rounded-2xl bg-white/[0.03] backdrop-blur-sm"
          >
            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-5">
              <DollarSign className="w-4 h-4 text-emerald-400" /> Budget
            </h3>
            <div className="grid grid-cols-2 gap-3 mb-5">
              {[
                { label: 'Total Budget', value: mockEvent.budget,  icon: DollarSign,  color: 'text-white'        },
                { label: 'Spent',        value: mockEvent.spent,   icon: TrendingDown, color: 'text-emerald-400'  },
              ].map(({ label, value, icon: Icon, color }) => (
                <div key={label} className="p-3 bg-black/30 rounded-xl border border-white/5">
                  <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-1">{label}</p>
                  <p className={`text-lg font-black ${color}`}>{value}</p>
                </div>
              ))}
            </div>
            <div className="mb-2">
              <div className="flex justify-between text-[10px] text-zinc-500 mb-1.5">
                <span>Utilization</span>
                <span className="text-emerald-400 font-bold">{mockEvent.spentPct}%</span>
              </div>
              <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden border border-white/5">
                <div className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all"
                  style={{ width: `${mockEvent.spentPct}%` }} />
              </div>
            </div>
            <p className="text-[10px] text-zinc-600">$32,500 remaining</p>
          </motion.div>

          {/* Assigned staff */}
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          >
            <AssignedStaffList />
          </motion.div>

          {/* Top vendor statuses */}
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="p-6 border border-white/10 rounded-2xl bg-white/[0.03] backdrop-blur-sm"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Users2 className="w-4 h-4 text-amber-400" /> Vendors
              </h3>
              <Link href={`/dashboard/events/${eventId}/vendors`}
                className="text-[10px] font-bold text-zinc-500 hover:text-zinc-300 flex items-center gap-1 transition-colors">
                All <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="space-y-2">
              {[
                { name: 'The Grand Estate', role: 'Venue',     status: 'Confirmed',    rating: 5 },
                { name: 'Elite Catering Co.', role: 'Caterer', status: 'Deposit Paid', rating: 4 },
                { name: 'DJ Marcus',          role: 'DJ',      status: 'Confirmed',    rating: 5 },
                { name: 'Bloom Florals',       role: 'Florals', status: 'Confirmed',    rating: 4 },
              ].map((v) => (
                <div key={v.name} className="flex items-center justify-between p-2.5 bg-black/20 rounded-xl border border-white/5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                      <span className="text-[9px] font-black text-amber-400">{v.name[0]}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{v.name}</p>
                      <p className="text-[9px] text-zinc-600">{v.role}</p>
                    </div>
                  </div>
                  <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded border shrink-0 ml-2 ${
                    v.status === 'Confirmed'    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' :
                    v.status === 'Deposit Paid' ? 'text-blue-400 bg-blue-500/10 border-blue-500/20'         :
                                                  'text-amber-400 bg-amber-500/10 border-amber-500/20'
                  }`}>{v.status}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Zynn AI insight */}
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
            className="p-5 border border-indigo-500/20 rounded-2xl bg-indigo-500/5"
          >
            <div className="flex items-center gap-2 mb-3">
              <LogoIcon className="w-4 h-4 text-indigo-400" />
              <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Zynn AI</span>
            </div>
            <p className="text-[12px] text-zinc-400 leading-relaxed">
              Current spend is tracking <span className="text-emerald-400 font-bold">12% below</span> comparable weddings at this stage.
              Catering deposit due Sep 15 — early payment saves <span className="text-indigo-300 font-bold">3%</span>.
              Sweet Layers Bakery hasn&apos;t responded — follow up by Oct 5.
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
