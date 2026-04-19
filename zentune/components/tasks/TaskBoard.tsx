'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Circle, Clock, Sparkles, ChevronDown } from 'lucide-react';

export type TaskStatus = 'Todo' | 'In Progress' | 'Done';

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  dueDate: string;
  eventId?: string;
  isAiGenerated: boolean;
}

const initialTasks: Task[] = [
  { id: 't1', title: 'Finalize catering menu', description: 'Get final approval from Sarah on the vegan options.', status: 'Todo', dueDate: 'Oct 10, 2026', eventId: '1', isAiGenerated: true },
  { id: 't2', title: 'Book AV equipment', status: 'In Progress', dueDate: 'Nov 01, 2026', eventId: '2', isAiGenerated: true },
  { id: 't3', title: 'Send out invitations', status: 'Done', dueDate: 'Sep 15, 2026', eventId: '1', isAiGenerated: false },
  { id: 't4', title: 'Confirm security detail', description: 'Coordinate with local PD for the festival perimeter.', status: 'Todo', dueDate: 'Jul 01, 2026', eventId: '3', isAiGenerated: true },
];

const columns: { title: TaskStatus; icon: React.ElementType; color: string; bg: string }[] = [
  { title: 'Todo',        icon: Circle,       color: 'text-zinc-400',   bg: 'bg-zinc-500/10 border-zinc-500/20' },
  { title: 'In Progress', icon: Clock,        color: 'text-amber-400',  bg: 'bg-amber-500/10 border-amber-500/20' },
  { title: 'Done',        icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
];

function TaskCard({ task, onMove }: { task: Task; onMove: (id: string, status: TaskStatus) => void }) {
  const [open, setOpen] = useState(false);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className="bg-white/5 border border-white/10 rounded-xl overflow-hidden active:scale-[0.98] transition-transform"
    >
      <div
        className="flex items-start gap-3 p-4 cursor-pointer"
        onClick={() => setOpen(!open)}
      >
        <div className="mt-0.5 shrink-0">
          {task.status === 'Done'
            ? <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            : task.status === 'In Progress'
              ? <Clock className="w-5 h-5 text-amber-400" />
              : <Circle className="w-5 h-5 text-zinc-500" />
          }
        </div>
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-medium leading-snug ${task.status === 'Done' ? 'line-through text-zinc-500' : 'text-white'}`}>
            {task.title}
          </p>
          <div className="flex items-center gap-2 mt-1.5">
            <span className="text-xs text-zinc-500">{task.dueDate}</span>
            {task.isAiGenerated && (
              <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded">
                <Sparkles className="w-2.5 h-2.5" /> Zynn
              </span>
            )}
          </div>
        </div>
        <ChevronDown className={`w-4 h-4 text-zinc-500 shrink-0 transition-transform mt-0.5 ${open ? 'rotate-180' : ''}`} />
      </div>

      {open && (
        <div className="px-4 pb-4 pt-0 border-t border-white/5">
          {task.description && (
            <p className="text-xs text-zinc-400 mb-3 pt-3">{task.description}</p>
          )}
          <div className="flex gap-2 flex-wrap">
            {columns.filter(c => c.title !== task.status).map(c => (
              <button
                key={c.title}
                onClick={() => onMove(task.id, c.title)}
                className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors ${c.bg} ${c.color}`}
              >
                Move to {c.title}
              </button>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}

export default function TaskBoard() {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [activeCol, setActiveCol] = useState<TaskStatus>('Todo');

  const moveTask = (taskId: string, newStatus: TaskStatus) => {
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
  };

  // ── Mobile: single-column with tab switcher
  // ── Desktop: 3-column kanban
  return (
    <>
      {/* Desktop kanban */}
      <div className="hidden md:flex gap-6 h-[calc(100vh-13rem)] overflow-x-auto pb-4">
        {columns.map(col => (
          <div key={col.title} className="flex-1 min-w-[300px] flex flex-col bg-black/20 border border-white/5 rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-4 px-1">
              <col.icon className={`w-5 h-5 ${col.color}`} />
              <h2 className="font-semibold text-white text-sm">{col.title}</h2>
              <span className="bg-white/10 text-zinc-400 text-xs px-2 py-0.5 rounded-full ml-auto">
                {tasks.filter(t => t.status === col.title).length}
              </span>
            </div>
            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              <AnimatePresence>
                {tasks.filter(t => t.status === col.title).map(task => (
                  <TaskCard key={task.id} task={task} onMove={moveTask} />
                ))}
              </AnimatePresence>
            </div>
          </div>
        ))}
      </div>

      {/* Mobile: tab + vertical list */}
      <div className="md:hidden flex flex-col gap-4">
        {/* Tab switcher */}
        <div className="flex bg-white/5 rounded-xl p-1 gap-1">
          {columns.map(col => {
            const count = tasks.filter(t => t.status === col.title).length;
            return (
              <button
                key={col.title}
                onClick={() => setActiveCol(col.title)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  activeCol === col.title
                    ? 'bg-[#0a0a0a] text-white shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <col.icon className={`w-4 h-4 ${activeCol === col.title ? col.color : 'text-zinc-600'}`} />
                <span className="hidden xs:inline">{col.title}</span>
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${activeCol === col.title ? 'bg-indigo-500/20 text-indigo-400' : 'bg-white/10 text-zinc-500'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Task list */}
        <div className="space-y-3">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeCol}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}
              className="space-y-3"
            >
              {tasks.filter(t => t.status === activeCol).length === 0 ? (
                <div className="py-12 text-center border border-white/5 rounded-xl">
                  <p className="text-zinc-500 text-sm">No tasks in {activeCol}</p>
                </div>
              ) : (
                tasks.filter(t => t.status === activeCol).map(task => (
                  <TaskCard key={task.id} task={task} onMove={moveTask} />
                ))
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </>
  );
}
