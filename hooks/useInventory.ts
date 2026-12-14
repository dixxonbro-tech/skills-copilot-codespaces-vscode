/**
 * hooks/useInventory.ts
 * React hook for inventory item data from Supabase.
 */
'use client';

import { useState, useEffect, useCallback } from 'react';
import { getSupabase } from '@/lib/supabase';
import type { DBInventoryItem } from '@/lib/db/inventory';

export interface UIInventoryItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  quantity: number;
  availableQty: number;
  unitCost: number;
  condition: string;
  location: string;
  imageUrl: string;
  notes: string;
  lowStockThreshold: number;
}

function toUI(i: DBInventoryItem): UIInventoryItem {
  return {
    id: i.id, name: i.name, sku: i.sku ?? '', category: i.category,
    quantity: i.quantity, availableQty: i.available_qty, unitCost: Number(i.unit_cost),
    condition: i.condition, location: i.location ?? '', imageUrl: i.image_url ?? '',
    notes: i.notes ?? '', lowStockThreshold: i.low_stock_threshold,
  };
}

// Mock data removed

interface UseInventoryReturn {
  items: UIInventoryItem[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
  addItem: (payload: Partial<DBInventoryItem>) => Promise<UIInventoryItem | null>;
  updateItem: (id: string, payload: Partial<DBInventoryItem>) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  adjustQuantity: (id: string, delta: number) => Promise<void>;
}

export function useInventory(category?: string): UseInventoryReturn {
  const [items, setItems] = useState<UIInventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) { setItems([]); return; }

      const url = category ? `/api/inventory?category=${category}` : '/api/inventory';
      const res = await fetch(url, { headers: { Authorization: `Bearer ${session.access_token}` } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const dbItems: DBInventoryItem[] = json.items ?? [];
      if (dbItems.length === 0) { setItems([]); }
      else { setItems(dbItems.map(toUI)); }
    } catch (err) {
      console.error('[useInventory]', err);
      setError('Failed to load inventory.');
      setItems([]);
    } finally { setLoading(false); }
  }, [category]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void load();
    });
    return () => { cancelled = true; };
  }, [load]);

  const addItem = useCallback(async (payload: Partial<DBInventoryItem>): Promise<UIInventoryItem | null> => {
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return null;
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      const { item } = await res.json();
      const ui = toUI(item as DBInventoryItem);
      setItems(prev => [ui, ...prev]);
      return ui;
    } catch (err) { console.error('[useInventory.addItem]', err); return null; }
  }, []);

  const updateItem = useCallback(async (id: string, payload: Partial<DBInventoryItem>) => {
    setItems(prev => prev.map(i => i.id === id ? { ...i, ...payload } as UIInventoryItem : i));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch('/api/inventory', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ id, ...payload }),
      });
    } catch (err) { console.error('[useInventory.updateItem]', err); load(); }
  }, [load]);

  const removeItem = useCallback(async (id: string) => {
    setItems(prev => prev.filter(i => i.id !== id));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch(`/api/inventory?id=${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${session.access_token}` } });
    } catch (err) { console.error('[useInventory.removeItem]', err); load(); }
  }, [load]);

  const adjustQuantity = useCallback(async (id: string, delta: number) => {
    const item = items.find(i => i.id === id);
    if (!item) return;
    const newQty = Math.max(0, item.quantity + delta);
    const newAvail = Math.max(0, item.availableQty + delta);
    await updateItem(id, { quantity: newQty, available_qty: newAvail } as Partial<DBInventoryItem>);
  }, [items, updateItem]);

  return { items, loading, error, refresh: load, addItem, updateItem, removeItem, adjustQuantity };
}
