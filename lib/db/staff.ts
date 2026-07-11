/**
 * lib/db/staff.ts
 * Typed query helpers for `staff` and `event_staff_assignments` tables.
 */

import { getSupabase } from '@/lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

export type StaffRole = 'Coordinator' | 'DJ' | 'EventStaff' | 'Assistant' | 'Intern' | 'Freelancer';
export type StaffStatus = 'active' | 'inactive' | 'on_leave';
export type StaffPermission = 'event_editor' | 'assistant' | 'view_only';

export interface DBStaff {
  id: string;
  owner_id: string;
  agency_id: string | null;
  profile_id: string | null;
  name: string;
  email: string | null;
  phone: string | null;
  role: StaffRole;
  status: StaffStatus;
  hourly_rate: number | null;
  specialty: string | null;
  avatar_url: string | null;
  notes: string | null;
  hire_date: string | null;
  permission: StaffPermission;
  active: boolean;
  color: string | null;
  initials: string | null;
  created_at: string;
  updated_at: string;
}

export type NewStaff = Pick<DBStaff, 'name' | 'role'> &
  Partial<Pick<DBStaff, 'email' | 'phone' | 'status' | 'hourly_rate' | 'specialty' | 'avatar_url' | 'notes' | 'hire_date' | 'permission' | 'active' | 'color' | 'initials'>>;

export interface DBStaffAssignment {
  id: string;
  event_id: string;
  staff_id: string;
  owner_id: string;
  role_on_event: string | null;
  hours_scheduled: number | null;
  notes: string | null;
  created_at: string;
}

// ── Staff Queries ─────────────────────────────────────────────────────────────

export async function fetchStaff(status?: StaffStatus): Promise<DBStaff[]> {
  let query = getSupabase()
    .from('staff')
    .select('*')
    .order('name', { ascending: true });

  if (status) query = query.eq('status', status);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as DBStaff[];
}

export async function fetchStaffMember(id: string): Promise<DBStaff | null> {
  const { data, error } = await getSupabase()
    .from('staff')
    .select('*')
    .eq('id', id)
    .single();

  if (error && error.code !== 'PGRST116') throw new Error(error.message);
  return (data ?? null) as DBStaff | null;
}

export async function createStaffMember(payload: NewStaff): Promise<DBStaff> {
  const { data, error } = await getSupabase()
    .from('staff')
    .insert(payload)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBStaff;
}

export async function updateStaffMember(id: string, payload: Partial<DBStaff>): Promise<DBStaff> {
  const { data, error } = await getSupabase()
    .from('staff')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBStaff;
}

export async function deleteStaffMember(id: string): Promise<void> {
  const { error } = await getSupabase()
    .from('staff')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
}

// ── Staff Assignment Queries ──────────────────────────────────────────────────

export async function fetchEventStaff(eventId: string): Promise<DBStaffAssignment[]> {
  const { data, error } = await getSupabase()
    .from('event_staff_assignments')
    .select('*, staff(*)')
    .eq('event_id', eventId);

  if (error) throw new Error(error.message);
  return (data ?? []) as DBStaffAssignment[];
}

export async function assignStaff(eventId: string, staffId: string, roleOnEvent?: string): Promise<DBStaffAssignment> {
  const { data, error } = await getSupabase()
    .from('event_staff_assignments')
    .insert({ event_id: eventId, staff_id: staffId, role_on_event: roleOnEvent ?? null })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBStaffAssignment;
}

export async function unassignStaff(assignmentId: string): Promise<void> {
  const { error } = await getSupabase()
    .from('event_staff_assignments')
    .delete()
    .eq('id', assignmentId);

  if (error) throw new Error(error.message);
}
