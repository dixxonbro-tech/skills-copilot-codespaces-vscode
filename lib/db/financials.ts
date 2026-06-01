/**
 * lib/db/financials.ts
 * Typed query helpers for the `ledger_items` table.
 */

import { getSupabase } from '@/lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

export type LedgerType = 'income' | 'expense';
export type LedgerStatus = 'pending' | 'paid' | 'overdue' | 'cancelled';

export interface DBLedgerItem {
  id: string;
  owner_id: string;
  agency_id: string | null;
  event_id: string | null;
  type: LedgerType;
  category: string;
  description: string;
  amount: number;
  date: string;
  status: LedgerStatus;
  payment_method: string | null;
  vendor_id: string | null;
  receipt_url: string | null;
  notes: string | null;
  is_recurring: boolean;
  stripe_payment_id: string | null;
  created_at: string;
  updated_at: string;
}

export type NewLedgerItem = Pick<DBLedgerItem, 'type' | 'category' | 'description' | 'amount'> &
  Partial<Pick<DBLedgerItem, 'event_id' | 'date' | 'status' | 'payment_method' | 'vendor_id' | 'receipt_url' | 'notes' | 'is_recurring'>>;

// ── Queries ───────────────────────────────────────────────────────────────────

export async function fetchLedgerItems(eventId?: string): Promise<DBLedgerItem[]> {
  let query = getSupabase()
    .from('ledger_items')
    .select('*')
    .order('date', { ascending: false });

  if (eventId) query = query.eq('event_id', eventId);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as DBLedgerItem[];
}

export async function fetchLedgerItem(id: string): Promise<DBLedgerItem | null> {
  const { data, error } = await getSupabase()
    .from('ledger_items')
    .select('*')
    .eq('id', id)
    .single();

  if (error && error.code !== 'PGRST116') throw new Error(error.message);
  return (data ?? null) as DBLedgerItem | null;
}

export async function createLedgerItem(payload: NewLedgerItem): Promise<DBLedgerItem> {
  const { data, error } = await getSupabase()
    .from('ledger_items')
    .insert(payload)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBLedgerItem;
}

export async function updateLedgerItem(id: string, payload: Partial<DBLedgerItem>): Promise<DBLedgerItem> {
  const { data, error } = await getSupabase()
    .from('ledger_items')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBLedgerItem;
}

export async function deleteLedgerItem(id: string): Promise<void> {
  const { error } = await getSupabase()
    .from('ledger_items')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
}
