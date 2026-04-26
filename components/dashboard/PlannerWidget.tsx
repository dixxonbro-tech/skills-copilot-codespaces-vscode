'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft, ChevronRight, Plus, X, Clock, Calendar,
  CheckCircle2, Circle, GripVertical, Flag, AlertCircle
} from 'lucide-react';

// ── Types ────────────────────────────────────────────────────────────────────

interface DayEvent {
  id: string;
  time: string;
  endTime?: string;
  label: string;
  type: 'appointment' | 'event' | 'blocked' | 'available';
  color: 'indigo' | 'rose' | 'amber' | 'emerald' | 'zinc';
}

interface DayTask {
  id: string;
  label: string;
  done: boolean;
  priority: 'high' | 'medium' | 'low';
  eventRef?: string;
}

interface DayData {
  label: string;
  date: number;
  dayName: string;
  events: DayEvent[];
  tasks: DayTask[];
}

// ── Mock week data (March 16–22, 2026) ───────────────────────────────────────

const WEEK_DATA: DayData[] = [
  {
    label: 'MON', date: 16, dayName: 'Monday',
    events: [
      { id: 'e1', time: '9:00 AM',   endTime: '9:30 AM',  label: 'Consultation — Wedding Reed',   type: 'appointment', color: 'indigo' },
      { id: 'e2', time: '12:30 PM',  endTime: '3:00 PM',  label: 'Personal — Not Available / Busy', type: 'blocked',    color: 'zinc'   },
      { id: 'e3', time: '3:00 PM',   endTime: '3:30 AM',  label: 'Available',                     type: 'available',   color: 'emerald'},
      { id: 'e4', time: '5:00 PM',   label: 'Edison Corporate Event Setup',                       type: 'event',       color: 'rose'   },
    ],
    tasks: [
      { id: 't1', label: 'Call Wilson wedding cake caterer',        done: true,  priority: 'high'   },
      { id: 't2', label: 'Draft contract for Emily — new employee', done: false, priority: 'high'   },
      { id: 't3', label: "Work on Trevor's Birthday Timeline",      done: false, priority: 'medium' },
      { id: 't4', label: 'Complete budget plan for Allison Wedding', done: false, priority: 'low'   },
    ],
  },
  {
    label: 'TUE', date: 17, dayName: 'Tuesday',
    events: [
      { id: 'e5', time: '10:00 AM', label: 'Vendor check-in — Bloom Florals', type: 'appointment', color: 'indigo' },
      { id: 'e6', time: '2:00 PM',  label: 'TechCorp Site Walk',              type: 'event',       color: 'rose'   },
    ],
    tasks: [
      { id: 't5', label: 'Review floor plan update — Grand Estate', done: false, priority: 'high'   },
      { id: 't6', label: 'Send AV specs to TechCorp team',          done: false, priority: 'medium' },
    ],
  },
  {
    label: 'WED', date: 18, dayName: 'Wednesday',
    events: [
      { id: 'e7', time: '11:00 AM', label: 'Staff briefing — Smith Wedding', type: 'appointment', color: 'indigo' },
    ],
    tasks: [
      { id: 't7', label: 'Finalize Davis Gala catering menu',     done: false, priority: 'medium' },
      { id: 't8', label: 'Upload mood board for Allison Wedding',  done: true,  priority: 'low'    },
    ],
  },
  {
    label: 'THU', date: 19, dayName: 'Thursday',
    events: [],
    tasks: [
      { id: 't9',  label: 'Invoice TechCorp for deposit',  done: false, priority: 'high'   },
      { id: 't10', label: 'Confirm photo assistant booking', done: false, priority: 'medium' },
    ],
  },
  {
    label: 'FRI', date: 20, dayName: 'Friday',
    events: [
      { id: 'e8', time: '3:00 PM', label: 'Client call — Davis Anniversary', type: 'appointment', color: 'indigo' },
    ],
    tasks: [
      { id: 't11', label: 'Send weekend vendor reminders', done: false, priority: 'high' },
    ],
  },
  {
    label: 'SAT', date: 21, dayName: 'Saturday',
    events: [
      { id: 'e9', time: 'All Day', label: 'Reed Consultation Event Day', type: 'event', color: 'rose' },
    ],
    tasks: [],
  },
  {
    label: 'SUN', date: 22, dayName: 'Sunday',
    events: [],
    tasks: [
      { id: 't12', label: 'Weekly debrief & next-week prep', done: false, priority: 'low' },
    ],
  },
];

const priorityConfig = {
  high:   { icon: AlertCircle, color: 'text-rose-400',   bg: 'bg-rose-500/10',   border: 'border-rose-500/20',   label: 'High'   },
  medium: { icon: Flag,        color: 'text-amber-400',  bg: 'bg-amber-500/10',  border: 'border-amber-500/20',  label: 'Medium' },
  low:    { icon: Circle,      color: 'text-zinc-500',   bg: 'bg-zinc-500/10',   border: 'border-zinc-500/20',   label: 'Low'    },
};

const eventColorMap: Record<DayEvent['color'], { dot: string; bg: string; border: string; text: string }> = {
  indigo:  { dot: 'bg-indigo-500',  bg: 'bg-indigo-500/10',  border: 'border-indigo-500/20',  text: 'text-indigo-300'  },
  rose:    { dot: 'bg-rose-500',    bg: 'bg-rose-500/10',    border: 'border-rose-500/20',    text: 'text-rose-300'    },
  amber:   { dot: 'bg-amber-500',   bg: 'bg-amber-500/10',   border: 'border-amber-500/20',   text: 'text-amber-300'   },
  emerald: { dot: 'bg-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-300' },
  zinc:    { dot: 'bg-zinc-600',    bg: 'bg-zinc-500/10',    border: 'border-zinc-700/40',    text: 'text-zinc-400'    },
};

// ── Sub-components ────────────────────────────────────────────────────────────

function AddTaskModal({
  onAdd,
  onClose,
}: {
  onAdd: (label: string, priority: DayTask['priority']) => void;
  onClose: () => void;
}) {
  const [label, setLabel] = useState('');
  const [priority, setPriority] = useState<DayTask['priority']>('medium');

  const submit = () => {
    if (!label.trim()) return;
    onAdd(label.trim(), priority);
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="absolute inset-x-0 top-0 z-10 p-4 bg-zinc-900 border border-white/10 rounded-xl shadow-xl"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-bold text-white uppercase tracking-widest">New Task</span>
        <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>
      <input
        autoFocus
        type="text"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && submit()}
        placeholder="Task description..."
        className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 mb-3"
      />
      <div className="flex items-center gap-2 mb-3">
        {(['high', 'medium', 'low'] as const).map((p) => {
          const cfg = priorityConfig[p];
          return (
            <button
              key={p}
              onClick={() => setPriority(p)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                priority === p ? `${cfg.bg} ${cfg.border} ${cfg.color}` : 'bg-transparent border-white/10 text-zinc-500 hover:border-white/20'
              }`}
            >
              <cfg.icon className="w-3 h-3" />
              {cfg.label}
            </button>
          );
        })}
      </div>
      <button
        onClick={submit}
        className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all"
      >
        Add Task
      </button>
    </motion.div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function PlannerWidget() {
  const [selectedDay, setSelectedDay] = useState(0); // default Monday
  const [tasks, setTasks] = useState<Record<number, DayTask[]>>(
    Object.fromEntries(WEEK_DATA.map((d, i) => [i, d.tasks]))
  );
  const [showAddTask, setShowAddTask] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0);

  const day = WEEK_DATA[selectedDay];
  const dayTasks = tasks[selectedDay] || [];

  // Sort by priority (high → medium → low), then done at the bottom
  const sortedTasks = [...dayTasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    const order = { high: 0, medium: 1, low: 2 };
    return order[a.priority] - order[b.priority];
  });

  const toggleTask = (taskId: string) => {
    setTasks((prev) => ({
      ...prev,
      [selectedDay]: prev[selectedDay].map((t) =>
        t.id === taskId ? { ...t, done: !t.done } : t
      ),
    }));
  };

  const addTask = (label: string, priority: DayTask['priority']) => {
    const newTask: DayTask = {
      id: `task-${Date.now()}`,
      label,
      priority,
      done: false,
    };
    setTasks((prev) => ({
      ...prev,
      [selectedDay]: [...(prev[selectedDay] || []), newTask],
    }));
  };

  const pendingCount = dayTasks.filter((t) => !t.done).length;

  return (
    <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-indigo-400" />
            <h2 className="text-base font-bold text-white">Weekly Planner</h2>
            <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest px-2 py-0.5 bg-white/5 border border-white/10 rounded-full ml-1">
              Mar 16–22, 2026
            </span>
          </div>
          <p className="text-[10px] text-zinc-500 mt-0.5 ml-6">Organized by priority — not time constraint</p>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setWeekOffset((o) => o - 1)}
            className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-500 hover:text-white transition-all"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setWeekOffset((o) => o + 1)}
            className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-500 hover:text-white transition-all"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Day selector */}
      <div className="flex gap-1.5 mb-5 overflow-x-auto hide-scrollbar pb-1">
        {WEEK_DATA.map((d, i) => {
          const hasUrgent = (tasks[i] || []).some((t) => t.priority === 'high' && !t.done);
          const isSelected = selectedDay === i;
          return (
            <button
              key={i}
              onClick={() => setSelectedDay(i)}
              className={`flex-shrink-0 flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-all border relative ${
                isSelected
                  ? 'bg-indigo-500/15 border-indigo-500/30 text-white'
                  : 'border-transparent hover:bg-white/5 text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <span className="text-[9px] font-black uppercase tracking-widest">{d.label}</span>
              <span className={`text-base font-black tabular-nums ${isSelected ? 'text-indigo-300' : ''}`}>
                {d.date}
              </span>
              {/* Activity indicators */}
              <div className="flex gap-0.5 mt-0.5">
                {d.events.length > 0 && (
                  <div className={`w-1 h-1 rounded-full ${isSelected ? 'bg-rose-400' : 'bg-rose-500/60'}`} />
                )}
                {(tasks[i] || []).filter(t => !t.done).length > 0 && (
                  <div className={`w-1 h-1 rounded-full ${hasUrgent ? 'bg-amber-400' : isSelected ? 'bg-indigo-400' : 'bg-indigo-500/60'}`} />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main two-column view */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Left — My Day (Appointments / Events) */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Clock className="w-3.5 h-3.5 text-zinc-500" />
            <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
              My Day · Appointments &amp; Events
            </span>
          </div>
          <div className="space-y-2">
            {day.events.length === 0 ? (
              <div className="py-8 flex flex-col items-center justify-center border border-dashed border-white/10 rounded-xl text-center">
                <Calendar className="w-5 h-5 text-zinc-600 mb-2" />
                <p className="text-[11px] text-zinc-600">No appointments for {day.dayName}</p>
              </div>
            ) : (
              day.events.map((ev) => {
                const c = eventColorMap[ev.color];
                return (
                  <motion.div
                    key={ev.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={`flex items-start gap-3 p-3 rounded-xl border ${c.bg} ${c.border} group`}
                  >
                    <div className={`w-2 h-2 rounded-full mt-1 shrink-0 ${c.dot}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-[10px] font-black tabular-nums ${c.text}`}>{ev.time}</span>
                        {ev.endTime && (
                          <span className="text-[10px] text-zinc-600">→ {ev.endTime}</span>
                        )}
                        {ev.type === 'blocked' && (
                          <span className="text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 bg-zinc-700/60 border border-zinc-600/30 text-zinc-400 rounded">
                            Blocked
                          </span>
                        )}
                        {ev.type === 'available' && (
                          <span className="text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded">
                            Available
                          </span>
                        )}
                      </div>
                      <p className={`text-xs font-semibold mt-0.5 truncate ${ev.type === 'blocked' ? 'text-zinc-500 italic' : 'text-zinc-200'}`}>
                        {ev.label}
                      </p>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>

        {/* Right — Task List */}
        <div className="relative">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-zinc-500" />
              <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                Task List
              </span>
              {pendingCount > 0 && (
                <span className="text-[9px] font-black text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded-full">
                  {pendingCount} open
                </span>
              )}
            </div>
            <button
              onClick={() => setShowAddTask(true)}
              className="flex items-center gap-1 px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-black transition-all"
            >
              <Plus className="w-3 h-3" /> Task
            </button>
          </div>

          <AnimatePresence>
            {showAddTask && (
              <AddTaskModal
                onAdd={addTask}
                onClose={() => setShowAddTask(false)}
              />
            )}
          </AnimatePresence>

          <div className="space-y-1.5">
            {sortedTasks.length === 0 ? (
              <div className="py-8 flex flex-col items-center justify-center border border-dashed border-white/10 rounded-xl text-center">
                <CheckCircle2 className="w-5 h-5 text-zinc-600 mb-2" />
                <p className="text-[11px] text-zinc-600">No tasks for {day.dayName}</p>
                <button
                  onClick={() => setShowAddTask(true)}
                  className="mt-2 text-[10px] text-indigo-400 hover:text-indigo-300 font-bold flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Add one
                </button>
              </div>
            ) : (
              sortedTasks.map((task) => {
                const pcfg = priorityConfig[task.priority];
                return (
                  <motion.div
                    key={task.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border transition-all group ${
                      task.done
                        ? 'border-white/5 bg-black/10 opacity-50'
                        : `${pcfg.border} ${pcfg.bg}`
                    }`}
                  >
                    <GripVertical className="w-3 h-3 text-zinc-700 shrink-0 cursor-grab" />
                    <button
                      onClick={() => toggleTask(task.id)}
                      className={`w-4 h-4 rounded-full border shrink-0 flex items-center justify-center transition-all ${
                        task.done
                          ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                          : `border-zinc-600 hover:${pcfg.border}`
                      }`}
                    >
                      {task.done && <CheckCircle2 className="w-2.5 h-2.5" />}
                    </button>
                    <span
                      className={`flex-1 text-xs font-medium min-w-0 truncate ${
                        task.done ? 'line-through text-zinc-600' : 'text-zinc-200'
                      }`}
                    >
                      {task.label}
                    </span>
                    {!task.done && (
                      <pcfg.icon className={`w-3 h-3 shrink-0 ${pcfg.color}`} />
                    )}
                  </motion.div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
