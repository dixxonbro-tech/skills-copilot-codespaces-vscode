'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, Clock, CheckCircle2, Circle, Flag, AlertCircle, MessageSquare, Link as LinkIcon, Save, Trash2, Loader2 } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';

const priorityConfig = {
  high:   { icon: AlertCircle, color: 'text-rose-400',   bg: 'bg-rose-500/10',   border: 'border-rose-500/30',   label: 'High Priority'   },
  medium: { icon: Flag,        color: 'text-amber-400',  bg: 'bg-amber-500/10',  border: 'border-amber-500/30',  label: 'Medium Priority' },
  low:    { icon: Circle,      color: 'text-zinc-500',   bg: 'bg-zinc-500/10',   border: 'border-zinc-500/30',   label: 'Low Priority'    },
};

const statusConfig = {
  'Todo':        { color: 'text-zinc-400', bg: 'bg-zinc-500/10', border: 'border-zinc-500/20' },
  'In Progress': { color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
  'Done':        { color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
};

export default function TaskModal() {
  const { isTaskModalOpen, closeTaskModal, editingTask: task, addTask, updateTask, deleteTask, addToast } = useAppStore();
  const [isSaving, setIsSaving] = useState(false);
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'Todo' | 'In Progress' | 'Done'>('Todo');
  const [priority, setPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [dueDate, setDueDate] = useState('');
  const [isAiGenerated, setIsAiGenerated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      if (task && task.id !== '') {
        setTitle(task.title);
        setDescription(task.description || '');
        setStatus(task.status);
        setDueDate(task.dueDate || '');
        setIsAiGenerated(task.isAiGenerated || false);
        const rawPriority = task.priority?.toLowerCase();
        setPriority(rawPriority === 'high' || rawPriority === 'low' ? rawPriority : 'medium');
      } else {
        setTitle('');
        setDescription('');
        setStatus(task?.status || 'Todo');
        setDueDate('');
        setPriority('medium');
        setIsAiGenerated(false);
      }
    });
    return () => { cancelled = true; };
  }, [task, isTaskModalOpen]);

  const handleSave = async () => {
    if (!title.trim()) return;
    setIsSaving(true);
    const storePriority: 'High' | 'Medium' | 'Low' =
      priority === 'high' ? 'High' : priority === 'low' ? 'Low' : 'Medium';
    const newTask = {
      id: task?.id || `t_${Date.now()}`,
      title: title.trim(),
      description: description.trim(),
      status,
      dueDate: dueDate || 'No due date',
      eventId: task?.eventId,
      isAiGenerated,
      priority: storePriority,
    };

    // Persist to Supabase (non-blocking — store update happens regardless)
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const dbPayload = {
          title: newTask.title,
          description: newTask.description || null,
          status: newTask.status,
          due_date: dueDate || null,
          event_id: newTask.eventId || null,
          is_ai_generated: newTask.isAiGenerated,
          priority,
          user_id: user.id,
          updated_at: new Date().toISOString(),
        };
        if (task?.id && !task.id.startsWith('t_')) {
          // Existing DB record — update
          await supabase.from('event_tasks').update(dbPayload).eq('id', task.id);
        } else {
          // New task — insert
          const { data: inserted } = await supabase
            .from('event_tasks')
            .insert({ ...dbPayload, created_at: new Date().toISOString() })
            .select('id')
            .single();
          // Use the real DB id if we got one
          if (inserted?.id) newTask.id = inserted.id;
        }
      }
    } catch {
      // Supabase not available — continue with local state
    }

    if (task?.id) {
      updateTask(newTask);
    } else {
      addTask(newTask);
    }
    setIsSaving(false);
    closeTaskModal();
  };

  const handleDelete = async () => {
    if (!task?.id) return;
    // Remove from Supabase if it's a real DB record
    try {
      if (!task.id.startsWith('t_')) {
        await supabase.from('event_tasks').delete().eq('id', task.id);
      }
    } catch { /* non-blocking */ }
    deleteTask(task.id);
    closeTaskModal();
  };

  const inputCls = "w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/20 transition-all";
  const labelCls = "block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2";

  return (
    <AnimatePresence>
      {isTaskModalOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeTaskModal}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div className="w-full max-w-2xl bg-[#111] border border-white/10 rounded-2xl shadow-2xl shadow-black/60 pointer-events-auto overflow-hidden flex flex-col max-h-[90vh]">
              
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-white uppercase tracking-widest">
                      {task?.id ? 'Edit Task' : 'New Task'}
                    </h2>
                    {isAiGenerated && (
                      <p className="text-[10px] text-indigo-400 font-bold flex items-center gap-1 mt-0.5">
                        <LogoIcon className="w-3 h-3" /> iQue Generated
                      </p>
                    )}
                  </div>
                </div>
                <button onClick={closeTaskModal} className="p-2 hover:bg-white/10 rounded-lg transition-colors text-zinc-500 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="px-6 py-6 overflow-y-auto hide-scrollbar space-y-6">
                
                {/* Title */}
                <div>
                  <input 
                    autoFocus
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="What needs to be done?"
                    className="w-full bg-transparent border-none text-2xl font-bold text-white placeholder:text-zinc-700 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Status */}
                  <div>
                    <label className={labelCls}>Status</label>
                    <div className="flex gap-2">
                      {(['Todo', 'In Progress', 'Done'] as const).map((s) => {
                        const cfg = statusConfig[s];
                        return (
                          <button
                            key={s}
                            onClick={() => setStatus(s)}
                            className={`flex-1 py-2 rounded-xl text-[10px] font-bold border transition-all ${
                              status === s
                                ? `${cfg.bg} ${cfg.border} ${cfg.color}`
                                : 'bg-transparent border-white/10 text-zinc-500 hover:border-white/20 hover:text-zinc-300'
                            }`}
                          >
                            {s}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Priority */}
                  <div>
                    <label className={labelCls}>Priority</label>
                    <div className="flex gap-2">
                      {(['low', 'medium', 'high'] as const).map((p) => {
                        const cfg = priorityConfig[p];
                        return (
                          <button
                            key={p}
                            onClick={() => setPriority(p)}
                            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-[10px] font-bold border transition-all ${
                              priority === p
                                ? `${cfg.bg} ${cfg.border} ${cfg.color}`
                                : 'bg-transparent border-white/10 text-zinc-500 hover:border-white/20 hover:text-zinc-300'
                            }`}
                          >
                            <cfg.icon className="w-3 h-3" />
                            <span className="hidden sm:inline">{cfg.label.split(' ')[0]}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Due Date */}
                  <div>
                    <label className={labelCls}><Calendar className="w-3 h-3 inline mr-1" /> Due Date</label>
                    <input 
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  {/* Link / Related Event */}
                  <div>
                    <label className={labelCls}><LinkIcon className="w-3 h-3 inline mr-1" /> Related Event</label>
                    <button className={`${inputCls} text-left flex items-center justify-between text-zinc-400 hover:text-white`}>
                      <span>{task?.eventId ? 'Smith-Johnson Wedding' : 'Select an event...'}</span>
                    </button>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className={labelCls}><MessageSquare className="w-3 h-3 inline mr-1" /> Description & Notes</label>
                  <textarea 
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={4}
                    placeholder="Add extra details, instructions, or context here..."
                    className={`${inputCls} resize-none`}
                  />
                </div>

                {/* iQue Context Box */}
                {isAiGenerated && (
                  <div className="p-4 bg-indigo-500/5 border border-indigo-500/20 rounded-xl flex items-start gap-3">
                    <LogoIcon className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-bold text-indigo-300 mb-1">iQue Intelligence Context</h4>
                      <p className="text-[11px] text-zinc-400 leading-relaxed">
                        This task was automatically generated based on the client&apos;s email requesting a vegan option for the catering menu. It has been prioritized according to your standard SLA for food and beverage adjustments.
                      </p>
                    </div>
                  </div>
                )}

              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-white/10 shrink-0 flex items-center justify-between bg-black/20">
                {task?.id ? (
                  <button 
                    onClick={handleDelete}
                    className="flex items-center gap-1.5 px-3 py-2 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg text-xs font-bold transition-all"
                  >
                    <Trash2 className="w-4 h-4" /> Delete Task
                  </button>
                ) : <div />}

                <div className="flex items-center gap-3">
                  <button onClick={closeTaskModal} className="px-4 py-2 text-xs font-bold text-zinc-400 hover:text-white transition-colors">
                    Cancel
                  </button>
                  <button 
                    onClick={handleSave}
                    disabled={!title.trim() || isSaving}
                    className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-black transition-all shadow-lg shadow-indigo-500/20"
                  >
                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    {isSaving ? 'Saving…' : (task?.id ? 'Save Changes' : 'Create Task')}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
