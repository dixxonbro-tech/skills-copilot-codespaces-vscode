'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Circle, Clock, MoreVertical, Plus } from 'lucide-react';
import TaskModal from './TaskModal';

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
  { id: 't1', title: 'Finalize catering menu', description: 'Need to get final approval from Sarah on the vegan options.', status: 'Todo', dueDate: 'Oct 10, 2026', eventId: '1', isAiGenerated: true },
  { id: 't2', title: 'Book AV equipment', status: 'In Progress', dueDate: 'Nov 01, 2026', eventId: '2', isAiGenerated: true },
  { id: 't3', title: 'Send out invitations', status: 'Done', dueDate: 'Sep 15, 2026', eventId: '1', isAiGenerated: false },
  { id: 't4', title: 'Confirm security detail', description: 'Coordinate with local PD for the festival perimeter.', status: 'Todo', dueDate: 'Jul 01, 2026', eventId: '3', isAiGenerated: true },
];

export default function TaskBoard() {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const columns: { title: TaskStatus; icon: any; color: string }[] = [
    { title: 'Todo', icon: Circle, color: 'text-zinc-400' },
    { title: 'In Progress', icon: Clock, color: 'text-amber-400' },
    { title: 'Done', icon: CheckCircle2, color: 'text-emerald-400' },
  ];

  const moveTask = (taskId: string, newStatus: TaskStatus) => {
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
  };

  const handleSaveTask = (task: Task) => {
    setTasks(prev => {
      const exists = prev.find(t => t.id === task.id);
      if (exists) return prev.map(t => t.id === task.id ? task : t);
      return [...prev, task];
    });
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks(prev => prev.filter(t => t.id !== taskId));
  };

  const openNewTaskModal = (status: TaskStatus = 'Todo') => {
    setEditingTask({ id: '', title: '', status, dueDate: '', isAiGenerated: false });
    setModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setModalOpen(true);
  };

  return (
    <div className="flex gap-6 h-[calc(100vh-12rem)] overflow-x-auto hide-scrollbar pb-4">
      {columns.map(col => (
        <div key={col.title} className="flex-1 min-w-[320px] flex flex-col bg-black/20 border border-white/5 rounded-2xl p-4">
          <div className="flex items-center justify-between mb-4 px-2">
            <div className="flex items-center gap-2">
              <col.icon className={`w-5 h-5 ${col.color}`} />
              <h2 className="font-semibold text-white">{col.title}</h2>
              <span className="bg-white/10 text-zinc-400 text-xs px-2 py-0.5 rounded-full">
                {tasks.filter(t => t.status === col.title).length}
              </span>
            </div>
            <button 
              onClick={() => openNewTaskModal(col.title)}
              className="p-1 hover:bg-white/10 text-zinc-400 hover:text-white rounded transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 hide-scrollbar px-1">
            <AnimatePresence>
              {tasks.filter(t => t.status === col.title).map(task => (
                <motion.div
                  key={task.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  onClick={() => openEditModal(task)}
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

                  {/* Quick move actions for demo purposes */}
                  <div className="hidden group-hover:flex items-center justify-end gap-2 mt-3 pt-3 border-t border-white/5">
                    {col.title !== 'Todo' && (
                      <button onClick={() => moveTask(task.id, 'Todo')} className="text-xs text-zinc-500 hover:text-white">Todo</button>
                    )}
                    {col.title !== 'In Progress' && (
                      <button onClick={() => moveTask(task.id, 'In Progress')} className="text-xs text-amber-500 hover:text-amber-400">Progress</button>
                    )}
                    {col.title !== 'Done' && (
                      <button onClick={() => moveTask(task.id, 'Done')} className="text-xs text-emerald-500 hover:text-emerald-400">Done</button>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      ))}
      <TaskModal 
        open={modalOpen} 
        onClose={() => setModalOpen(false)} 
        task={editingTask?.id ? editingTask : null}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
      />
    </div>
  );
}
