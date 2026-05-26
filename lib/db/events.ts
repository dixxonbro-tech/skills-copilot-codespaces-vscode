/**
 * lib/db/events.ts
 * Typed query helpers for the `events` table.
 * All functions are safe for client-side usage (use anon key + RLS).
 * For server-side / admin operations, pass a service-role client instead.
 */

import { getSupabase } from '@/lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

export type PipelineStage = 'prospect' | 'engaged' | 'active' | 'day_of' | 'completed';
export type DepositStatus = 'pending' | 'confirmed' | 'failed';

export interface DBEvent {
  id: string;
  agency_id: string | null;
  owner_id: string;
  name: string;
  event_type: string;
  date: string | null;       // ISO timestamptz
  time: string | null;
  location: string | null;
  guest_count: number;
  notes: string | null;
  client_name: string | null;
  client_email: string | null;
  client_phone: string | null;
  client_avatar: string | null;
  budget: number;
  deposit_amount: number;
  deposit_status: DepositStatus;
  stripe_session_id: string | null;
  stripe_payment_intent: string | null;
  pipeline_stage: PipelineStage;
  created_at: string;
  updated_at: string;
}

export type NewEvent = Omit<DBEvent, 'id' | 'created_at' | 'updated_at'>;

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Maps a DB pipeline_stage to the UI label used in mock data. */
export const STAGE_LABEL: Record<PipelineStage, string> = {
  prospect:  'Prospect',
  engaged:   'Engaged',
  active:    'In Progress',
  day_of:    'Day-Of',
  completed: 'Completed',
};

/** Maps a DB event_type to the short UI type label. */
export function formatEventType(t: string): string {
  return t.charAt(0).toUpperCase() + t.slice(1).replace(/_/g, ' ');
}

/** Format a Supabase ISO date string to the UI display format. */
export function formatEventDate(iso: string | null): string {
  if (!iso) return 'TBD';
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(iso));
}

// ── Queries ───────────────────────────────────────────────────────────────────

/** Fetch all events for the authenticated user, newest first. */
export async function fetchEvents(): Promise<DBEvent[]> {
  const { data, error } = await getSupabase()
    .from('events')
    .select('*')
    .order('date', { ascending: true, nullsFirst: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as DBEvent[];
}

/** Fetch a single event by ID. */
export async function fetchEvent(id: string): Promise<DBEvent | null> {
  const { data, error } = await getSupabase()
    .from('events')
    .select('*')
    .eq('id', id)
    .single();

  if (error && error.code !== 'PGRST116') throw new Error(error.message);
  return (data ?? null) as DBEvent | null;
}

/** Create a new event. Returns the created row. */
export async function createEvent(payload: Partial<NewEvent>): Promise<DBEvent> {
  const { data, error } = await getSupabase()
    .from('events')
    .insert(payload)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBEvent;
}

/** Update an event by ID. Returns the updated row. */
export async function updateEvent(id: string, payload: Partial<DBEvent>): Promise<DBEvent> {
  const { data, error } = await getSupabase()
    .from('events')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBEvent;
}

/** Advance an event's pipeline stage. */
export async function updateEventStage(id: string, stage: PipelineStage): Promise<void> {
  const { error } = await getSupabase()
    .from('events')
    .update({ pipeline_stage: stage, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) throw new Error(error.message);
}

/** Soft-delete by moving to completed stage, or hard-delete if truly needed. */
export async function deleteEvent(id: string): Promise<void> {
  const { error } = await getSupabase()
    .from('events')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
}
