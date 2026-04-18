'use client';

import { Sparkles, Plus } from 'lucide-react';
import TaskBoard from '@/components/tasks/TaskBoard';

export default function TasksPage() {
  return (
    <div className="max-w-7xl mx-auto flex flex-col h-full space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
            Task Engine
            <span className="bg-indigo-500/20 text-indigo-400 text-xs px-2 py-1 rounded border border-indigo-500/30 flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Powered by Zynn
            </span>
          </h1>
          <p className="text-zinc-400 mt-1">Manage everything on your plate. Zynn auto-generates tasks based on your event types.</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-indigo-500/25">
          <Plus className="w-4 h-4" />
          New Task
        </button>
      </div>

      <TaskBoard />
    </div>
  );
}
