'use client';

import { useAppStore } from '@/lib/store';
import TaskBoard from '@/components/tasks/TaskBoard';

export default function TasksPage() {
  const { role } = useAppStore();

  return (
    <div className="max-w-[1600px] mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">Task Management</h1>
        <p className="text-zinc-400 mt-1">Manage, prioritize, and track all your event tasks across the agency.</p>
      </div>

      <TaskBoard />
    </div>
  );
}
