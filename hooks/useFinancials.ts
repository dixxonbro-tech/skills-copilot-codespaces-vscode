/**
 * hooks/useFinancials.ts
 * React hook for ledger item data from Supabase.
 * Falls back to mock data when unauthenticated.
 */
'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { getSupabase } from '@/lib/supabase';
import type { DBLedgerItem } from '@/lib/db/financials';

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

const MOCK_ITEMS: UILedgerItem[] = [
  { id: 'l1', type: 'income', category: 'coordination_fee', description: 'Smith-Johnson Wedding — Coordination Fee', amount: 5500, date: '2026-09-01', status: 'paid', paymentMethod: 'Stripe', vendorId: null, notes: '', isRecurring: false, eventId: '1' },
  { id: 'l2', type: 'expense', category: 'venue', description: 'Grand Estate Venue Deposit', amount: 8000, date: '2026-08-15', status: 'paid', paymentMethod: 'Wire Transfer', vendorId: null, notes: 'Non-refundable deposit', isRecurring: false, eventId: '1' },
  { id: 'l3', type: 'expense', category: 'catering', description: 'Saveur Catering — Final Payment', amount: 12500, date: '2026-09-20', status: 'pending', paymentMethod: '', vendorId: 'v3', notes: '120 guests × $95/head + service', isRecurring: false, eventId: '1' },
  { id: 'l4', type: 'expense', category: 'entertainment', description: 'DJ Rhythm — Performance Fee', amount: 2200, date: '2026-09-10', status: 'paid', paymentMethod: 'Stripe', vendorId: 'v2', notes: '6-hour set + lighting package', isRecurring: false, eventId: '1' },
  { id: 'l5', type: 'expense', category: 'decor', description: 'Bloom & Petal — Floral Arrangements', amount: 3800, date: '2026-09-25', status: 'overdue', paymentMethod: '', vendorId: 'v1', notes: '15 centerpieces + ceremony arch', isRecurring: false, eventId: '1' },
  { id: 'l6', type: 'income', category: 'client_deposit', description: 'TechCorp Summit — Initial Deposit', amount: 25000, date: '2026-08-01', status: 'paid', paymentMethod: 'Stripe', vendorId: null, notes: '33% upfront', isRecurring: false, eventId: '2' },
];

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
  usingMockData: boolean;
}

export function useFinancials(eventId?: string): UseFinancialsReturn {
  const [items, setItems] = useState<UILedgerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [usingMockData, setUsingMockData] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();

      if (!session) {
        setItems(eventId ? MOCK_ITEMS.filter(i => i.eventId === eventId) : MOCK_ITEMS);
        setUsingMockData(true);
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
        setItems(eventId ? MOCK_ITEMS.filter(i => i.eventId === eventId) : MOCK_ITEMS);
        setUsingMockData(true);
      } else {
        setItems(dbItems.map(toUI));
        setUsingMockData(false);
      }
    } catch (err) {
      console.error('[useFinancials]', err);
      setError('Failed to load financials. Showing demo data.');
      setItems(MOCK_ITEMS);
      setUsingMockData(true);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => { load(); }, [load]);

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
      setUsingMockData(false);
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

  return { items, loading, error, refresh: load, addItem, updateItem, removeItem, totalIncome, totalExpenses, balance, usingMockData };
}
