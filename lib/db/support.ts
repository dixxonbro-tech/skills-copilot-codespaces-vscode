/**
 * lib/db/support.ts
 * Typed query helpers for `support_tickets` and `support_messages` tables.
 */

import { getSupabase } from '@/lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

export type TicketCategory = 'general' | 'billing' | 'technical' | 'feature_request' | 'bug';
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TicketStatus = 'open' | 'in_progress' | 'waiting' | 'resolved' | 'closed';

export interface DBSupportTicket {
  id: string;
  owner_id: string;
  agency_id: string | null;
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export type NewSupportTicket = Pick<DBSupportTicket, 'subject'> &
  Partial<Pick<DBSupportTicket, 'category' | 'priority' | 'description'>>;

export interface DBSupportMessage {
  id: string;
  ticket_id: string;
  sender_id: string | null;
  content: string;
  is_agent: boolean;
  attachments: string[];
  created_at: string;
}

// ── Ticket Queries ────────────────────────────────────────────────────────────

export async function fetchTickets(status?: TicketStatus): Promise<DBSupportTicket[]> {
  let query = getSupabase()
    .from('support_tickets')
    .select('*')
    .order('created_at', { ascending: false });

  if (status) query = query.eq('status', status);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as DBSupportTicket[];
}

export async function fetchTicket(id: string): Promise<DBSupportTicket | null> {
  const { data, error } = await getSupabase()
    .from('support_tickets')
    .select('*')
    .eq('id', id)
    .single();

  if (error && error.code !== 'PGRST116') throw new Error(error.message);
  return (data ?? null) as DBSupportTicket | null;
}

export async function createTicket(payload: NewSupportTicket): Promise<DBSupportTicket> {
  const { data, error } = await getSupabase()
    .from('support_tickets')
    .insert(payload)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBSupportTicket;
}

export async function updateTicket(id: string, payload: Partial<DBSupportTicket>): Promise<DBSupportTicket> {
  const { data, error } = await getSupabase()
    .from('support_tickets')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBSupportTicket;
}

export async function deleteTicket(id: string): Promise<void> {
  const { error } = await getSupabase()
    .from('support_tickets')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
}

// ── Message Queries ───────────────────────────────────────────────────────────

export async function fetchMessages(ticketId: string): Promise<DBSupportMessage[]> {
  const { data, error } = await getSupabase()
    .from('support_messages')
    .select('*')
    .eq('ticket_id', ticketId)
    .order('created_at', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as DBSupportMessage[];
}

export async function addMessage(ticketId: string, content: string): Promise<DBSupportMessage> {
  const { data, error } = await getSupabase()
    .from('support_messages')
    .insert({ ticket_id: ticketId, content, is_agent: false })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBSupportMessage;
}
