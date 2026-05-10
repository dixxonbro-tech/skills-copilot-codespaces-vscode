'use client';

import { useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/lib/store';
import type { Task, TaskStatus } from '@/lib/store';

/**
 * useTaskHydration
 *
 * Fetches tasks from Supabase `event_tasks` table on mount and
 * populates the Zustand store. Only runs once per session using
 * a ref guard to avoid hydrating on every re-render.
 *
 * Falls back silently if the table doesn't exist yet (graceful degradation).
 */
export function useTaskHydration() {
  const { setTasks, tasks } = useAppStore();
  const hydratedRef = useRef(false);

  useEffect(() => {
    // Only hydrate once and only if we still have the hardcoded seed tasks
    // (i.e. no real DB tasks have been loaded yet)
    if (hydratedRef.current) return;
    hydratedRef.current = true;

    const hydrate = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return; // Not authenticated — keep mock tasks

        const { data, error } = await supabase
          .from('event_tasks')
          .select('id, title, description, status, due_date, event_id, is_ai_generated, priority')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(100);

        if (error || !data || data.length === 0) {
          // Table doesn't exist or no tasks — keep default seed tasks
          return;
        }

        // Map DB snake_case → Zustand camelCase
        const hydrated: Task[] = data.map((row) => ({
          id: row.id,
          title: row.title,
          description: row.description ?? undefined,
          status: (row.status as TaskStatus) ?? 'Todo',
          dueDate: row.due_date
            ? new Date(row.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
            : 'No due date',
          eventId: row.event_id ?? undefined,
          isAiGenerated: row.is_ai_generated ?? false,
        }));

        setTasks(hydrated);
      } catch {
        // Supabase not reachable — keep seed tasks, no crash
      }
    };

    hydrate();
  }, [setTasks]); // eslint-disable-line react-hooks/exhaustive-deps
}
