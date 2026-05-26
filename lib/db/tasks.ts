/**
 * lib/db/tasks.ts
 * Typed query helpers for the `event_tasks` table.
 */

import { getSupabase } from '@/lib/supabase';
import type { TaskStatus } from '@/lib/store';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface DBTask {
  id: string;
  user_id: string;
  event_id: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: 'low' | 'medium' | 'high';
  due_date: string | null;   // ISO date
  is_ai_generated: boolean;
  created_at: string;
  updated_at: string;
}

export type NewTask = Pick<DBTask, 'title' | 'status' | 'priority' | 'is_ai_generated'> &
  Partial<Pick<DBTask, 'description' | 'event_id' | 'due_date'>>;

// ── Queries ───────────────────────────────────────────────────────────────────

/** Fetch all tasks for the authenticated user. */
export async function fetchTasks(eventId?: string): Promise<DBTask[]> {
  let query = getSupabase()
    .from('event_tasks')
    .select('*')
    .order('created_at', { ascending: true });

  if (eventId) query = query.eq('event_id', eventId);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as DBTask[];
}

/** Create a new task. */
export async function createTask(payload: NewTask): Promise<DBTask> {
  const { data, error } = await getSupabase()
    .from('event_tasks')
    .insert(payload)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBTask;
}

/** Update a task's status (or any field). */
export async function updateTask(id: string, payload: Partial<DBTask>): Promise<DBTask> {
  const { data, error } = await getSupabase()
    .from('event_tasks')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBTask;
}

/** Delete a task. */
export async function deleteTask(id: string): Promise<void> {
  const { error } = await getSupabase()
    .from('event_tasks')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
}

/** Bulk-insert task templates for an event. */
export async function bulkCreateTasks(tasks: NewTask[]): Promise<DBTask[]> {
  const { data, error } = await getSupabase()
    .from('event_tasks')
    .insert(tasks)
    .select();

  if (error) throw new Error(error.message);
  return (data ?? []) as DBTask[];
}
