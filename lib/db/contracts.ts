/**
 * lib/db/contracts.ts
 * Typed query helpers for the `contracts` table.
 */

import { getSupabase } from '@/lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

export type ContractStatus = 'draft' | 'sent' | 'viewed' | 'signed' | 'expired' | 'cancelled';

export interface DBContract {
  id: string;
  owner_id: string;
  agency_id: string | null;
  event_id: string | null;
  document_id: string | null;
  title: string;
  client_name: string | null;
  client_email: string | null;
  status: ContractStatus;
  total_value: number;
  deposit_required: number;
  deposit_paid: boolean;
  signed_at: string | null;
  expires_at: string | null;
  signature_url: string | null;
  terms: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export type NewContract = Pick<DBContract, 'title'> &
  Partial<Pick<DBContract, 'event_id' | 'document_id' | 'client_name' | 'client_email' | 'status' | 'total_value' | 'deposit_required' | 'terms' | 'notes' | 'expires_at'>>;

// ── Queries ───────────────────────────────────────────────────────────────────

export async function fetchContracts(status?: ContractStatus): Promise<DBContract[]> {
  let query = getSupabase()
    .from('contracts')
    .select('*')
    .order('created_at', { ascending: false });

  if (status) query = query.eq('status', status);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as DBContract[];
}

export async function fetchContract(id: string): Promise<DBContract | null> {
  const { data, error } = await getSupabase()
    .from('contracts')
    .select('*')
    .eq('id', id)
    .single();

  if (error && error.code !== 'PGRST116') throw new Error(error.message);
  return (data ?? null) as DBContract | null;
}

export async function createContract(payload: NewContract): Promise<DBContract> {
  const { data, error } = await getSupabase()
    .from('contracts')
    .insert(payload)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBContract;
}

export async function updateContract(id: string, payload: Partial<DBContract>): Promise<DBContract> {
  const { data, error } = await getSupabase()
    .from('contracts')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBContract;
}

export async function deleteContract(id: string): Promise<void> {
  const { error } = await getSupabase()
    .from('contracts')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
}
