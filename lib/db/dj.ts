/**
 * lib/db/dj.ts
 * Typed query helpers for `dj_setlists` and `dj_tracks` tables.
 */

import { getSupabase } from '@/lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface DBSetlist {
  id: string;
  event_id: string;
  owner_id: string;
  name: string;
  genre: string | null;
  duration_minutes: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export type NewSetlist = Pick<DBSetlist, 'event_id' | 'name'> &
  Partial<Pick<DBSetlist, 'genre' | 'duration_minutes' | 'notes'>>;

export interface DBTrack {
  id: string;
  setlist_id: string;
  owner_id: string;
  title: string;
  artist: string | null;
  bpm: number | null;
  key: string | null;
  duration_seconds: number | null;
  sort_order: number;
  is_requested: boolean;
  requested_by: string | null;
  notes: string | null;
  created_at: string;
}

export type NewTrack = Pick<DBTrack, 'setlist_id' | 'title'> &
  Partial<Pick<DBTrack, 'artist' | 'bpm' | 'key' | 'duration_seconds' | 'sort_order' | 'is_requested' | 'requested_by' | 'notes'>>;

// ── Setlist Queries ───────────────────────────────────────────────────────────

export async function fetchSetlists(eventId: string): Promise<DBSetlist[]> {
  const { data, error } = await getSupabase()
    .from('dj_setlists')
    .select('*')
    .eq('event_id', eventId)
    .order('created_at', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as DBSetlist[];
}

export async function createSetlist(payload: NewSetlist): Promise<DBSetlist> {
  const { data, error } = await getSupabase()
    .from('dj_setlists')
    .insert(payload)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBSetlist;
}

export async function updateSetlist(id: string, payload: Partial<DBSetlist>): Promise<DBSetlist> {
  const { data, error } = await getSupabase()
    .from('dj_setlists')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBSetlist;
}

export async function deleteSetlist(id: string): Promise<void> {
  const { error } = await getSupabase()
    .from('dj_setlists')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
}

// ── Track Queries ─────────────────────────────────────────────────────────────

export async function fetchTracks(setlistId: string): Promise<DBTrack[]> {
  const { data, error } = await getSupabase()
    .from('dj_tracks')
    .select('*')
    .eq('setlist_id', setlistId)
    .order('sort_order', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as DBTrack[];
}

export async function addTrack(payload: NewTrack): Promise<DBTrack> {
  const { data, error } = await getSupabase()
    .from('dj_tracks')
    .insert(payload)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBTrack;
}

export async function updateTrack(id: string, payload: Partial<DBTrack>): Promise<DBTrack> {
  const { data, error } = await getSupabase()
    .from('dj_tracks')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBTrack;
}

export async function deleteTrack(id: string): Promise<void> {
  const { error } = await getSupabase()
    .from('dj_tracks')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
}
