/**
 * hooks/useFinancials.ts
 * React hook for ledger item data from Supabase.
 * Falls back to mock data when unauthenticated.
 */
'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { getSupabase } from '@/lib/supabase';
import type { DBLedgerItem } from '@/lib/db/financials';
import { DEMO_FINANCIALS, isDemoModeClient } from '@/lib/demo-data';

// ── UI-shaped ledger item ─────────────────────────────────────────────────────

export interface UILedgerItem {
  id: string;
  type: 'income' | 'expense';
  category: string;
  description: string;
  amount: number;
  date: string;
  status: string;
  paymentMethod: string;
  vendorId: string | null;
  notes: string;
  isRecurring: boolean;
  eventId: string | null;
}

function toUI(l: DBLedgerItem): UILedgerItem {
  return {
    id: l.id,
    type: l.type,
    category: l.category,
    description: l.description,
    amount: Number(l.amount),
    date: l.date,
    status: l.status,
    paymentMethod: l.payment_method ?? '',
    vendorId: l.vendor_id,
    notes: l.notes ?? '',
    isRecurring: l.is_recurring,
    eventId: l.event_id,
  };
}

// ── Mock fallback ─────────────────────────────────────────────────────────────

// Mock data removed

// ── Hook ──────────────────────────────────────────────────────────────────────

interface UseFinancialsReturn {
  items: UILedgerItem[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
  addItem: (payload: Partial<DBLedgerItem>) => Promise<UILedgerItem | null>;
  updateItem: (id: string, payload: Partial<DBLedgerItem>) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  totalIncome: number;
  totalExpenses: number;
  balance: number;
}

export function useFinancials(eventId?: string): UseFinancialsReturn {
  const [items, setItems] = useState<UILedgerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();

      if (!session) {
        if (isDemoModeClient()) {
          setItems([
            ...DEMO_FINANCIALS.recentInvoices.map((inv, idx) => ({
              id: inv.id,
              type: 'income' as const,
              category: 'Client Deposit',
              description: `${inv.client} — Retainer`,
              amount: inv.amount,
              date: `2026-11-${String(18 - idx * 3).padStart(2, '0')}`,
              status: inv.status,
              paymentMethod: 'stripe',
              vendorId: null,
              notes: 'Sample demo invoice',
              isRecurring: false,
              eventId: idx % 2 === 0 ? 'evt-001' : 'evt-002',
            })),
            {
              id: 'exp-demo-1',
              type: 'expense',
              category: 'Floral & Decor',
              description: 'Bloom Florals — Centerpiece Deposit',
              amount: 3400,
              date: '2026-11-12',
              status: 'paid',
              paymentMethod: 'ach',
              vendorId: 'v-1',
              notes: 'Sample vendor payout',
              isRecurring: false,
              eventId: 'evt-001',
            },
          ]);
          return;
        }
        setItems([]);
        return;
      }

      const url = eventId ? `/api/financials?event_id=${eventId}` : '/api/financials';
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const dbItems: DBLedgerItem[] = json.items ?? [];

      if (dbItems.length === 0) {
        setItems([]);
      } else {
        setItems(dbItems.map(toUI));
      }
    } catch (err) {
      console.error('[useFinancials]', err);
      setError('Failed to load financials. Showing demo data.');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void load();
    });
    return () => { cancelled = true; };
  }, [load]);

  const totalIncome = useMemo(() => items.filter(i => i.type === 'income').reduce((s, i) => s + i.amount, 0), [items]);
  const totalExpenses = useMemo(() => items.filter(i => i.type === 'expense').reduce((s, i) => s + i.amount, 0), [items]);
  const balance = useMemo(() => totalIncome - totalExpenses, [totalIncome, totalExpenses]);

  const addItem = useCallback(async (payload: Partial<DBLedgerItem>): Promise<UILedgerItem | null> => {
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return null;
      const res = await fetch('/api/financials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      const { item } = await res.json();
      const ui = toUI(item as DBLedgerItem);
      setItems(prev => [ui, ...prev]);
      return ui;
    } catch (err) {
      console.error('[useFinancials.addItem]', err);
      return null;
    }
  }, []);

  const updateItem = useCallback(async (id: string, payload: Partial<DBLedgerItem>) => {
    setItems(prev => prev.map(i => i.id === id ? { ...i, ...payload } as UILedgerItem : i));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch('/api/financials', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ id, ...payload }),
      });
    } catch (err) {
      console.error('[useFinancials.updateItem]', err);
      load();
    }
  }, [load]);

  const removeItem = useCallback(async (id: string) => {
    setItems(prev => prev.filter(i => i.id !== id));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch(`/api/financials?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
    } catch (err) {
      console.error('[useFinancials.removeItem]', err);
      load();
    }
  }, [load]);

  return { items, loading, error, refresh: load, addItem, updateItem, removeItem, totalIncome, totalExpenses, balance };
}
