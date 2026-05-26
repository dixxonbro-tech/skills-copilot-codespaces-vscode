'use client';

import { use, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckSquare, Circle, Clock, CheckCircle2, Plus,
  Zap, Filter, MoreVertical, Trash2, AlertCircle,
} from 'lucide-react';
import { useAppStore, type Task, type TaskStatus } from '@/lib/store';
import { LogoIcon } from '@/components/ui/LogoIcon';
import TaskModal from '@/components/tasks/TaskModal';

// ── Event-specific task template presets ─────────────────────────────────────

const EVENT_TASK_TEMPLATES: Record<string, { title: string; dueOffset: number }[]> = {
  default: [
    { title: 'Confirm venue details & AV requirements', dueOffset: -30 },
    { title: 'Send client timeline for approval', dueOffset: -21 },
    { title: 'Coordinate vendor arrival times', dueOffset: -14 },
    { title: 'Distribute day-of briefing packs', dueOffset: -7 },
    { title: 'Final headcount confirmation', dueOffset: -5 },
    { title: 'Walkthrough with venue coordinator', dueOffset: -2 },
    { title: 'Day-of equipment check', dueOffset: 0 },
    { title: 'Send post-event thank-you notes', dueOffset: 3 },
  ],
};

// ── Helpers ───────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<TaskStatus, { label: string; icon: React.ElementType; color: string; ring: string; bg: string }> = {
  'Todo':        { label: 'To Do',       icon: Circle,       color: 'text-zinc-400',   ring: 'border-zinc-700',    bg: 'bg-zinc-900' },
  'In Progress': { label: 'In Progress', icon: Clock,        color: 'text-amber-400',  ring: 'border-amber-700/40', bg: 'bg-amber-900/10' },
  'Done':        { label: 'Done',        icon: CheckCircle2, color: 'text-emerald-400', ring: 'border-emerald-700/40', bg: 'bg-emerald-900/10' },
};

const COLUMNS: TaskStatus[] = ['Todo', 'In Progress', 'Done'];

export default function EventTasksPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { tasks, addTask, updateTask, deleteTask, openTaskModal, addToast, role } = useAppStore();
  const [showTemplates, setShowTemplates] = useState(false);
  const [filterStatus, setFilterStatus] = useState<TaskStatus | 'All'>('All');
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  // Filter tasks to this event only
  const eventTasks = tasks.filter(t => t.eventId === id);
  const filteredTasks = filterStatus === 'All'
    ? eventTasks
    : eventTasks.filter(t => t.status === filterStatus);

  const completion = eventTasks.length > 0
    ? Math.round((eventTasks.filter(t => t.status === 'Done').length / eventTasks.length) * 100)
    : 0;

  const moveTask = (task: Task, newStatus: TaskStatus) => {
    updateTask({ ...task, status: newStatus });
  };

  const handleAddTemplate = () => {
    const templates = EVENT_TASK_TEMPLATES.default;
    templates.forEach((tpl, i) => {
      addTask({
        id: `tpl-${id}-${Date.now()}-${i}`,
        title: tpl.title,
        status: 'Todo',
        dueDate: 'Event Date',
        eventId: id,
        isAiGenerated: true,
      });
    });
    setShowTemplates(false);
    addToast(`✅ Added ${templates.length} task templates for this event.`, 'success');
  };

  const handleDeleteTask = (taskId: string) => {
    deleteTask(taskId);
    setActiveMenu(null);
    addToast('Task removed.', 'info');
  };

  const canEdit = role === 'Mastermind' || role === 'Coordinator';

  return (
    <>
      <TaskModal />

      <div className="max-w-[1600px] mx-auto space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <CheckSquare className="w-6 h-6 text-indigo-400" />
              Event Tasks
            </h2>
            <p className="text-sm text-zinc-500 mt-0.5">
              {eventTasks.length} task{eventTasks.length !== 1 ? 's' : ''} for this event
              {eventTasks.length > 0 && ` · ${completion}% complete`}
            </p>
          </div>

          {canEdit && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowTemplates(prev => !prev)}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 text-indigo-400 rounded-xl text-sm font-bold transition-all"
              >
                <LogoIcon className="w-4 h-4" /> Templates
              </button>
              <button
                onClick={() => openTaskModal(null, 'Todo')}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20"
              >
                <Plus className="w-4 h-4" /> Add Task
              </button>
            </div>
          )}
        </div>

        {/* Progress Bar */}
        {eventTasks.length > 0 && (
          <div className="p-4 rounded-2xl border border-white/10 bg-white/3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400 font-semibold">Event Completion</span>
              <span className={`font-black ${completion === 100 ? 'text-emerald-400' : completion >= 50 ? 'text-amber-400' : 'text-zinc-400'}`}>
                {completion}%
              </span>
            </div>
            <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
              <motion.div
                className={`h-full rounded-full ${completion === 100 ? 'bg-emerald-500' : 'bg-indigo-500'}`}
                initial={{ width: 0 }}
                animate={{ width: `${completion}%` }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
              />
            </div>
            <div className="flex items-center gap-4 text-[10px] text-zinc-600">
              {COLUMNS.map(col => (
                <span key={col}>
                  <span className={STATUS_CONFIG[col].color}>{eventTasks.filter(t => t.status === col).length}</span> {col}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Zynn AI Task Template Banner */}
        <AnimatePresence>
          {showTemplates && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="p-5 rounded-2xl border border-indigo-500/20 bg-indigo-500/5">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
                    <LogoIcon className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white">Zynn AI Task Templates</p>
                    <p className="text-xs text-zinc-400 mt-0.5 mb-3">
                      Auto-populate this event with {EVENT_TASK_TEMPLATES.default.length} pre-built production tasks, organized by timeline milestone.
                    </p>
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {EVENT_TASK_TEMPLATES.default.slice(0, 5).map(tpl => (
                        <span key={tpl.title} className="text-[10px] px-2 py-1 rounded-lg bg-white/5 border border-white/10 text-zinc-400">
                          {tpl.title.length > 35 ? tpl.title.slice(0, 35) + '…' : tpl.title}
                        </span>
                      ))}
                      {EVENT_TASK_TEMPLATES.default.length > 5 && (
                        <span className="text-[10px] px-2 py-1 rounded-lg bg-white/5 border border-white/10 text-zinc-500">
                          +{EVENT_TASK_TEMPLATES.default.length - 5} more
                        </span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={handleAddTemplate}
                        className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all"
                      >
                        <Zap className="w-3 h-3" /> Apply Templates
                      </button>
                      <button
                        onClick={() => setShowTemplates(false)}
                        className="px-4 py-2 text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Filter Bar */}
        {eventTasks.length > 0 && (
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-zinc-600" />
            {(['All', ...COLUMNS] as const).map(col => (
              <button
                key={col}
                onClick={() => setFilterStatus(col)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                  filterStatus === col
                    ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300'
                    : 'bg-transparent border-white/10 text-zinc-500 hover:border-white/20 hover:text-zinc-400'
                }`}
              >
                {col === 'All' ? `All (${eventTasks.length})` : `${col} (${eventTasks.filter(t => t.status === col).length})`}
              </button>
            ))}
          </div>
        )}

        {/* Kanban Columns */}
        {eventTasks.length === 0 ? (
          /* Empty state */
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-24 text-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-4">
              <CheckSquare className="w-7 h-7 text-zinc-600" />
            </div>
            <h3 className="text-base font-bold text-white mb-1">No tasks yet</h3>
            <p className="text-sm text-zinc-500 max-w-xs mb-6">
              Add tasks manually or let Zynn AI generate a production checklist for this event.
            </p>
            {canEdit && (
              <div className="flex gap-3">
                <button
                  onClick={() => setShowTemplates(true)}
                  className="flex items-center gap-2 px-5 py-2.5 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 text-indigo-400 rounded-xl text-sm font-bold transition-all"
                >
                  <LogoIcon className="w-4 h-4" /> Use Templates
                </button>
                <button
                  onClick={() => openTaskModal(null, 'Todo')}
                  className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all"
                >
                  <Plus className="w-4 h-4" /> Add First Task
                </button>
              </div>
            )}
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {COLUMNS.map(col => {
              const cfg = STATUS_CONFIG[col];
              const colTasks = filteredTasks.filter(t => t.status === col);
              const Icon = cfg.icon;

              return (
                <div key={col} className={`flex flex-col rounded-2xl border ${cfg.ring} ${cfg.bg} p-4 min-h-[300px]`}>
                  {/* Column Header */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Icon className={`w-4 h-4 ${cfg.color}`} />
                      <span className="text-sm font-bold text-white">{cfg.label}</span>
                      <span className="bg-white/10 text-zinc-400 text-xs px-2 py-0.5 rounded-full tabular-nums">
                        {eventTasks.filter(t => t.status === col).length}
                      </span>
                    </div>
                    {canEdit && (
                      <button
                        onClick={() => openTaskModal(null, col)}
                        className="p-1.5 hover:bg-white/10 text-zinc-500 hover:text-white rounded-lg transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Task Cards */}
                  <div className="flex-1 space-y-3">
                    <AnimatePresence>
                      {colTasks.map(task => (
                        <motion.div
                          key={task.id}
                          layout
                          initial={{ opacity: 0, scale: 0.96 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.96 }}
                          className="relative bg-white/5 border border-white/10 rounded-xl p-4 hover:bg-white/8 transition-all group"
                        >
                          {/* Task menu */}
                          {canEdit && (
                            <div className="absolute top-3 right-3">
                              <button
                                onClick={() => setActiveMenu(activeMenu === task.id ? null : task.id)}
                                className="p-1 text-zinc-600 hover:text-zinc-300 opacity-0 group-hover:opacity-100 transition-opacity rounded"
                              >
                                <MoreVertical className="w-3.5 h-3.5" />
                              </button>
                              <AnimatePresence>
                                {activeMenu === task.id && (
                                  <motion.div
                                    initial={{ opacity: 0, scale: 0.9, y: -4 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.9, y: -4 }}
                                    className="absolute right-0 top-7 w-36 bg-[#111] border border-white/10 rounded-xl shadow-2xl overflow-hidden z-10"
                                  >
                                    {COLUMNS.filter(c => c !== col).map(c => (
                                      <button
                                        key={c}
                                        onClick={() => { moveTask(task, c); setActiveMenu(null); }}
                                        className="w-full text-left px-3 py-2 text-xs text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
                                      >
                                        Move to {c}
                                      </button>
                                    ))}
                                    <div className="border-t border-white/5" />
                                    <button
                                      onClick={() => { openTaskModal(task); setActiveMenu(null); }}
                                      className="w-full text-left px-3 py-2 text-xs text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
                                    >
                                      Edit task
                                    </button>
                                    <button
                                      onClick={() => handleDeleteTask(task.id)}
                                      className="w-full text-left px-3 py-2 text-xs text-red-400 hover:text-red-300 hover:bg-red-500/5 transition-colors"
                                    >
                                      Delete
                                    </button>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          )}

                          <div className="pr-6">
                            <h3 className="text-sm font-semibold text-white leading-snug">{task.title}</h3>
                            {task.description && (
                              <p className="text-xs text-zinc-500 mt-1 line-clamp-2">{task.description}</p>
                            )}
                          </div>

                          <div className="flex items-center justify-between mt-3">
                            <div className="flex items-center gap-1.5">
                              {task.isAiGenerated && (
                                <span className="flex items-center gap-1 bg-indigo-500/10 text-indigo-400 text-[9px] uppercase tracking-wider font-black px-1.5 py-0.5 rounded border border-indigo-500/20">
                                  <LogoIcon className="w-2.5 h-2.5" /> Zynn
                                </span>
                              )}
                            </div>
                            {task.dueDate && (
                              <span className="flex items-center gap-1 text-[10px] text-zinc-600">
                                <AlertCircle className="w-3 h-3" />
                                {task.dueDate}
                              </span>
                            )}
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>

                    {colTasks.length === 0 && filterStatus !== 'All' && (
                      <div className="flex flex-col items-center justify-center py-8 text-center opacity-40">
                        <Icon className={`w-5 h-5 ${cfg.color} mb-2`} />
                        <p className="text-xs text-zinc-600">No tasks here</p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
