/**
 * lib/db/crm.ts
 * Typed query helpers for `crm_contacts` and `booking_leads` tables.
 */

import { getSupabase } from '@/lib/supabase';

// ── CRM Contact Types ─────────────────────────────────────────────────────────

export type ContactType = 'lead' | 'prospect' | 'client' | 'past_client' | 'referral';
export type ContactSource = 'manual' | 'website' | 'referral' | 'social' | 'booking_widget' | 'import';
export type CRMStage = 'new' | 'contacted' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';

export interface DBCRMContact {
  id: string;
  owner_id: string;
  agency_id: string | null;
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  type: ContactType;
  source: ContactSource;
  score: number;
  stage: CRMStage;
  event_type_interest: string | null;
  estimated_budget: number | null;
  notes: string | null;
  last_contacted_at: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export type NewCRMContact = Pick<DBCRMContact, 'name'> &
  Partial<Pick<DBCRMContact, 'email' | 'phone' | 'company' | 'type' | 'source' | 'score' | 'stage' | 'event_type_interest' | 'estimated_budget' | 'notes' | 'tags'>>;

// ── Booking Lead Types ────────────────────────────────────────────────────────

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'converted' | 'archived';

export interface DBBookingLead {
  id: string;
  agency_id: string | null;
  owner_id: string | null;
  name: string;
  email: string;
  phone: string | null;
  event_type: string | null;
  event_date: string | null;
  guest_count: number | null;
  budget_range: string | null;
  venue: string | null;
  message: string | null;
  status: LeadStatus;
  source: string;
  converted_event_id: string | null;
  converted_contact_id: string | null;
  created_at: string;
  updated_at: string;
}

export type NewBookingLead = Pick<DBBookingLead, 'name' | 'email'> &
  Partial<Pick<DBBookingLead, 'phone' | 'event_type' | 'event_date' | 'guest_count' | 'budget_range' | 'venue' | 'message'>>;

// ── CRM Queries ───────────────────────────────────────────────────────────────

export async function fetchContacts(stage?: CRMStage): Promise<DBCRMContact[]> {
  let query = getSupabase()
    .from('crm_contacts')
    .select('*')
    .order('updated_at', { ascending: false });

  if (stage) query = query.eq('stage', stage);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as DBCRMContact[];
}

export async function fetchContact(id: string): Promise<DBCRMContact | null> {
  const { data, error } = await getSupabase()
    .from('crm_contacts')
    .select('*')
    .eq('id', id)
    .single();

  if (error && error.code !== 'PGRST116') throw new Error(error.message);
  return (data ?? null) as DBCRMContact | null;
}

export async function createContact(payload: NewCRMContact): Promise<DBCRMContact> {
  const { data, error } = await getSupabase()
    .from('crm_contacts')
    .insert(payload)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBCRMContact;
}

export async function updateContact(id: string, payload: Partial<DBCRMContact>): Promise<DBCRMContact> {
  const { data, error } = await getSupabase()
    .from('crm_contacts')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBCRMContact;
}

export async function deleteContact(id: string): Promise<void> {
  const { error } = await getSupabase()
    .from('crm_contacts')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
}

// ── Booking Lead Queries ──────────────────────────────────────────────────────

export async function fetchBookingLeads(status?: LeadStatus): Promise<DBBookingLead[]> {
  let query = getSupabase()
    .from('booking_leads')
    .select('*')
    .order('created_at', { ascending: false });

  if (status) query = query.eq('status', status);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as DBBookingLead[];
}

export async function createBookingLead(payload: NewBookingLead): Promise<DBBookingLead> {
  const { data, error } = await getSupabase()
    .from('booking_leads')
    .insert(payload)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBBookingLead;
}

export async function updateBookingLead(id: string, payload: Partial<DBBookingLead>): Promise<DBBookingLead> {
  const { data, error } = await getSupabase()
    .from('booking_leads')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBBookingLead;
}
