'use client';

import { CheckSquare } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import TaskBoard from '@/components/tasks/TaskBoard';
import DashboardSectionHeader from '@/components/ui/DashboardSectionHeader';

export default function TasksPage() {
  const { role } = useAppStore();

  return (
    <div className="max-w-7xl mx-auto space-y-4 pb-10">
      <DashboardSectionHeader
        icon={CheckSquare}
        iconColor="text-indigo-400"
        title="Task Management"
        subtitle="Manage, prioritize, and track event deliverables across your team."
        badge={role}
      />

      <TaskBoard />
    </div>
  );
}
