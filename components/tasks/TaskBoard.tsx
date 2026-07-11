'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Circle, Clock, MoreVertical, Plus, ChevronDown } from 'lucide-react';
import TaskModal from './TaskModal';

import { useAppStore, type Task, type TaskStatus } from '@/lib/store';

// Detect mobile via CSS media query — avoids layout thrash on SSR
function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);
  if (typeof window !== 'undefined') {
    const query = window.matchMedia('(max-width: 767px)');
    if (isMobile !== query.matches) setIsMobile(query.matches);
  }
  return isMobile;
}

const COLUMNS: { title: TaskStatus; icon: React.ElementType; color: string; border: string; label: string }[] = [
  { title: 'Todo',        icon: Circle,       color: 'text-zinc-400',   border: 'border-zinc-700/50',    label: 'To Do'      },
  { title: 'In Progress', icon: Clock,        color: 'text-amber-400',  border: 'border-amber-500/30',   label: 'In Progress' },
  { title: 'Done',        icon: CheckCircle2, color: 'text-emerald-400',border: 'border-emerald-500/30', label: 'Done'       },
];

/* ── Shared task card ─────────────────────────────────────────────────────── */
function TaskCard({ task, moveTask, colTitle }: {
  task: Task;
  colTitle: TaskStatus;
  moveTask: (t: Task, s: TaskStatus) => void;
}) {
  const { openTaskModal } = useAppStore();

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      onClick={() => openTaskModal(task)}
      className="bg-white/5 border border-white/10 rounded-xl p-4 hover:bg-white/10 transition-colors group cursor-pointer"
    >
      <div className="flex justify-between items-start mb-2">
        <h3 className="font-medium text-white text-sm leading-tight pr-4">{task.title}</h3>
        <button className="text-zinc-500 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity">
          <MoreVertical className="w-4 h-4" />
        </button>
      </div>

      {task.description && (
        <p className="text-xs text-zinc-400 mb-3 line-clamp-2">{task.description}</p>
      )}

      <div className="flex items-center justify-between mt-4">
        <div className="flex items-center gap-2">
          {task.isAiGenerated && (
            <div className="flex items-center gap-1 bg-indigo-500/10 text-indigo-400 text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded">
              <LogoIcon className="w-3 h-3" /> Zynn
            </div>
          )}
        </div>
        <span className="text-xs text-zinc-500 font-medium">{task.dueDate}</span>
      </div>

      {/* Quick-move row — visible on hover (desktop) or always on mobile */}
      <div className="flex items-center justify-end gap-2 mt-3 pt-3 border-t border-white/5 md:hidden group-hover:flex md:group-hover:flex">
        {colTitle !== 'Todo' && (
          <button
            onClick={(e) => { e.stopPropagation(); moveTask(task, 'Todo'); }}
            className="text-xs text-zinc-500 hover:text-white px-2 py-1 rounded-md hover:bg-white/10 transition-colors"
          >
            → To Do
          </button>
        )}
        {colTitle !== 'In Progress' && (
          <button
            onClick={(e) => { e.stopPropagation(); moveTask(task, 'In Progress'); }}
            className="text-xs text-amber-500 hover:text-amber-400 px-2 py-1 rounded-md hover:bg-amber-500/10 transition-colors"
          >
            → Progress
          </button>
        )}
        {colTitle !== 'Done' && (
          <button
            onClick={(e) => { e.stopPropagation(); moveTask(task, 'Done'); }}
            className="text-xs text-emerald-500 hover:text-emerald-400 px-2 py-1 rounded-md hover:bg-emerald-500/10 transition-colors"
          >
            → Done
          </button>
        )}
      </div>
    </motion.div>
  );
}

/* ── Mobile accordion column ──────────────────────────────────────────────── */
function MobileColumn({
  col, tasks, moveTask, openTaskModal,
}: {
  col: typeof COLUMNS[number];
  tasks: Task[];
  moveTask: (t: Task, s: TaskStatus) => void;
  openTaskModal: (task?: Task | null, status?: TaskStatus) => void;
}) {
  const [open, setOpen] = useState(col.title !== 'Done'); // Done starts collapsed

  return (
    <div className={`rounded-2xl border ${col.border} bg-black/20 overflow-hidden`}>
      {/* Accordion header */}
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-4 py-3.5"
      >
        <div className="flex items-center gap-2.5">
          <col.icon className={`w-4 h-4 ${col.color}`} />
          <span className="font-semibold text-white text-sm">{col.label}</span>
          <span className="bg-white/10 text-zinc-400 text-xs px-2 py-0.5 rounded-full">
            {tasks.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => { e.stopPropagation(); openTaskModal(null, col.title); }}
            className="p-1 hover:bg-white/10 text-zinc-400 hover:text-white rounded transition-colors"
            aria-label={`Add task to ${col.label}`}
          >
            <Plus className="w-4 h-4" />
          </button>
          <ChevronDown className={`w-4 h-4 text-zinc-500 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {/* Collapsible card list */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-3 space-y-2.5">
              <AnimatePresence>
                {tasks.length === 0 ? (
                  <p className="text-xs text-zinc-600 text-center py-4">No tasks here yet.</p>
                ) : (
                  tasks.map(task => (
                    <TaskCard key={task.id} task={task} colTitle={col.title} moveTask={moveTask} />
                  ))
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── Root export ──────────────────────────────────────────────────────────── */
export default function TaskBoard() {
  const { tasks, updateTask, openTaskModal } = useAppStore();

  const moveTask = (task: Task, newStatus: TaskStatus) => {
    updateTask({ ...task, status: newStatus });
  };

  return (
    <>
      {/* ── Desktop: horizontal Kanban ─────────────────────────────────── */}
      <div className="hidden md:flex gap-6 h-[calc(100vh-12rem)] overflow-x-auto hide-scrollbar pb-4">
        {COLUMNS.map(col => (
          <div key={col.title} className={`flex-1 min-w-[300px] flex flex-col bg-black/20 border ${col.border} rounded-2xl p-4`}>
            <div className="flex items-center justify-between mb-4 px-2">
              <div className="flex items-center gap-2">
                <col.icon className={`w-5 h-5 ${col.color}`} />
                <h2 className="font-semibold text-white">{col.label}</h2>
                <span className="bg-white/10 text-zinc-400 text-xs px-2 py-0.5 rounded-full">
                  {tasks.filter(t => t.status === col.title).length}
                </span>
              </div>
              <button
                onClick={() => openTaskModal(null, col.title)}
                className="p-1 hover:bg-white/10 text-zinc-400 hover:text-white rounded transition-colors"
                aria-label={`Add task to ${col.label}`}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 hide-scrollbar px-1">
              <AnimatePresence>
                {tasks.filter(t => t.status === col.title).map(task => (
                  <TaskCard key={task.id} task={task} colTitle={col.title} moveTask={moveTask} />
                ))}
              </AnimatePresence>
            </div>
          </div>
        ))}
      </div>

      {/* ── Mobile: vertical collapsible accordions ────────────────────── */}
      <div className="md:hidden space-y-3">
        {COLUMNS.map(col => (
          <MobileColumn
            key={col.title}
            col={col}
            tasks={tasks.filter(t => t.status === col.title)}
            moveTask={moveTask}
            openTaskModal={openTaskModal}
          />
        ))}
      </div>
    </>
  );
}
