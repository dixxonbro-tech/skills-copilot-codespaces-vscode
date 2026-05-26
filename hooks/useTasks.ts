/**
 * hooks/useTasks.ts
 * React hook for event task data from Supabase.
 * Falls back to Zustand store tasks (mock) when unauthenticated.
 */
'use client';

import { useState, useEffect, useCallback } from 'react';
import { getSupabase } from '@/lib/supabase';
import { useAppStore, type Task, type TaskStatus } from '@/lib/store';
import type { DBTask } from '@/lib/db/tasks';

// ── Map DB task → store Task ──────────────────────────────────────────────────

function toStoreTask(t: DBTask): Task {
  return {
    id: t.id,
    title: t.title,
    description: t.description ?? undefined,
    status: t.status,
    dueDate: t.due_date ?? '',
    eventId: t.event_id ?? undefined,
    isAiGenerated: t.is_ai_generated,
  };
}

// ── Hook ──────────────────────────────────────────────────────────────────────

interface UseTasksReturn {
  tasks: Task[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
  addTask: (payload: Partial<Task>) => Promise<void>;
  updateTaskStatus: (id: string, status: TaskStatus) => Promise<void>;
  removeTask: (id: string) => Promise<void>;
  usingMockData: boolean;
}

export function useTasks(eventId?: string): UseTasksReturn {
  const storeTasks = useAppStore(s => s.tasks);
  const storeAdd   = useAppStore(s => s.addTask);
  const storeUpdate = useAppStore(s => s.updateTask);
  const storeDelete = useAppStore(s => s.deleteTask);

  const [liveTasks, setLiveTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [usingMockData, setUsingMockData] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();

      if (!session) {
        setUsingMockData(true);
        setLoading(false);
        return;
      }

      const url = eventId ? `/api/tasks?event_id=${eventId}` : '/api/tasks';
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const dbTasks: DBTask[] = json.tasks ?? [];

      if (dbTasks.length === 0) {
        setUsingMockData(true);
      } else {
        setLiveTasks(dbTasks.map(toStoreTask));
        setUsingMockData(false);
      }
    } catch (err) {
      console.error('[useTasks]', err);
      setError('Could not load tasks. Using local data.');
      setUsingMockData(true);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => { load(); }, [load]);

  // Which task list to expose
  const tasks = usingMockData
    ? eventId ? storeTasks.filter(t => t.eventId === eventId) : storeTasks
    : liveTasks;

  const addTask = useCallback(async (payload: Partial<Task>) => {
    if (usingMockData) {
      storeAdd({ id: crypto.randomUUID(), title: payload.title ?? '', status: payload.status ?? 'Todo', dueDate: payload.dueDate ?? '', eventId: eventId, isAiGenerated: payload.isAiGenerated ?? false, ...payload });
      return;
    }
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ title: payload.title, status: payload.status ?? 'Todo', priority: 'medium', is_ai_generated: payload.isAiGenerated ?? false, event_id: eventId ?? payload.eventId ?? null, due_date: payload.dueDate || null }),
      });
      if (!res.ok) return;
      const { tasks: created } = await res.json();
      setLiveTasks(prev => [...prev, ...((created as DBTask[]).map(toStoreTask))]);
    } catch (err) { console.error('[useTasks.addTask]', err); }
  }, [usingMockData, eventId, storeAdd]);

  const updateTaskStatus = useCallback(async (id: string, status: TaskStatus) => {
    if (usingMockData) {
      const t = storeTasks.find(t => t.id === id);
      if (t) storeUpdate({ ...t, status });
      return;
    }
    setLiveTasks(prev => prev.map(t => t.id === id ? { ...t, status } : t));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch('/api/tasks', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ id, status }),
      });
    } catch (err) { console.error('[useTasks.updateTaskStatus]', err); load(); }
  }, [usingMockData, storeTasks, storeUpdate, load]);

  const removeTask = useCallback(async (id: string) => {
    if (usingMockData) { storeDelete(id); return; }
    setLiveTasks(prev => prev.filter(t => t.id !== id));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch(`/api/tasks?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
    } catch (err) { console.error('[useTasks.removeTask]', err); load(); }
  }, [usingMockData, storeDelete, load]);

  return { tasks, loading, error, refresh: load, addTask, updateTaskStatus, removeTask, usingMockData };
}
