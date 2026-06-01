/**
 * lib/db/inventory.ts
 * Typed query helpers for `inventory_items` and `decor_kits` tables.
 */

import { getSupabase } from '@/lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

export type InventoryCategory = 'decor' | 'lighting' | 'audio' | 'furniture' | 'linens' | 'tableware' | 'floral' | 'signage' | 'general';
export type ItemCondition = 'new' | 'good' | 'fair' | 'worn' | 'damaged';

export interface DBInventoryItem {
  id: string;
  owner_id: string;
  agency_id: string | null;
  name: string;
  sku: string | null;
  category: InventoryCategory;
  quantity: number;
  available_qty: number;
  unit_cost: number;
  condition: ItemCondition;
  location: string | null;
  image_url: string | null;
  notes: string | null;
  low_stock_threshold: number;
  created_at: string;
  updated_at: string;
}

export type NewInventoryItem = Pick<DBInventoryItem, 'name' | 'category'> &
  Partial<Pick<DBInventoryItem, 'sku' | 'quantity' | 'available_qty' | 'unit_cost' | 'condition' | 'location' | 'image_url' | 'notes' | 'low_stock_threshold'>>;

export interface KitItem { item_id: string; quantity: number; }

export interface DBDecorKit {
  id: string;
  owner_id: string;
  agency_id: string | null;
  name: string;
  description: string | null;
  style: string | null;
  items: KitItem[];
  estimated_cost: number;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

export type NewDecorKit = Pick<DBDecorKit, 'name'> &
  Partial<Pick<DBDecorKit, 'description' | 'style' | 'items' | 'estimated_cost' | 'image_url'>>;

// ── Inventory Queries ─────────────────────────────────────────────────────────

export async function fetchInventoryItems(category?: InventoryCategory): Promise<DBInventoryItem[]> {
  let query = getSupabase()
    .from('inventory_items')
    .select('*')
    .order('name', { ascending: true });

  if (category) query = query.eq('category', category);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as DBInventoryItem[];
}

export async function fetchInventoryItem(id: string): Promise<DBInventoryItem | null> {
  const { data, error } = await getSupabase()
    .from('inventory_items')
    .select('*')
    .eq('id', id)
    .single();

  if (error && error.code !== 'PGRST116') throw new Error(error.message);
  return (data ?? null) as DBInventoryItem | null;
}

export async function createInventoryItem(payload: NewInventoryItem): Promise<DBInventoryItem> {
  const { data, error } = await getSupabase()
    .from('inventory_items')
    .insert(payload)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBInventoryItem;
}

export async function updateInventoryItem(id: string, payload: Partial<DBInventoryItem>): Promise<DBInventoryItem> {
  const { data, error } = await getSupabase()
    .from('inventory_items')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBInventoryItem;
}

export async function deleteInventoryItem(id: string): Promise<void> {
  const { error } = await getSupabase()
    .from('inventory_items')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
}

// ── Decor Kit Queries ─────────────────────────────────────────────────────────

export async function fetchDecorKits(): Promise<DBDecorKit[]> {
  const { data, error } = await getSupabase()
    .from('decor_kits')
    .select('*')
    .order('name', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as DBDecorKit[];
}

export async function createDecorKit(payload: NewDecorKit): Promise<DBDecorKit> {
  const { data, error } = await getSupabase()
    .from('decor_kits')
    .insert(payload)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBDecorKit;
}

export async function updateDecorKit(id: string, payload: Partial<DBDecorKit>): Promise<DBDecorKit> {
  const { data, error } = await getSupabase()
    .from('decor_kits')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as DBDecorKit;
}

export async function deleteDecorKit(id: string): Promise<void> {
  const { error } = await getSupabase()
    .from('decor_kits')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
}
