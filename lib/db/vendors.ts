/**
 * lib/db/vendors.ts
 * Typed query helpers for the `vendors` table.
 */

import { getSupabase } from '@/lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

export type VendorTier = 'Preferred' | 'Verified' | 'Staff' | 'Pending' | 'Archived';
export type ContractStatus = 'signed' | 'sent' | 'viewed' | 'expired' | 'none';

export interface DBVendor {
  id: string;
  agency_id: string | null;
  owner_id: string;
  name: string;
  category: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  status: 'active' | 'inactive' | 'pending';
  notes: string | null;
  rating: number | null;
  tier: VendorTier;
  location: string | null;
  vendor_split: string | null;
  contract_status: ContractStatus;
  created_at: string;
  updated_at: string;
}

export type NewVendor = Pick<DBVendor, 'name'> &
  Partial<Pick<DBVendor, 'category' | 'email' | 'phone' | 'website' | 'status' | 'notes' | 'rating' | 'tier' | 'location' | 'vendor_split' | 'contract_status'>>;

// ── Queries ───────────────────────────────────────────────────────────────────

/** Fetch all vendors for the authenticated user. */
export async function fetchVendors(status?: DBVendor['status']): Promise<DBVendor[]> {
  let query = getSupabase()
    .from('vendors')
    .select('*')
    .order('name', { ascending: true });

  if (status) query = query.eq('status', status);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as DBVendor[];
}

/** Fetch a single vendor by ID. */
export async function fetchVendor(id: string): Promise<DBVendor | null> {
  const { data, error } = await getSupabase()
    .from('vendors')
    .select('*')
    .eq('id', id)
    .single();

  if (error && error.code !== 'PGRST116') throw new Error(error.message);
  return (data ?? null) as DBVendor | null;
}

/** Create a new vendor. */
export async function createVendor(payload: NewVendor): Promise<DBVendor> {
  const { data, error } = await getSupabase()
    .from('vendors')
    .insert(payload)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBVendor;
}

/** Update a vendor by ID. */
export async function updateVendor(id: string, payload: Partial<DBVendor>): Promise<DBVendor> {
  const { data, error } = await getSupabase()
    .from('vendors')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBVendor;
}

/** Delete a vendor by ID. */
export async function deleteVendor(id: string): Promise<void> {
  const { error } = await getSupabase()
    .from('vendors')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
}
