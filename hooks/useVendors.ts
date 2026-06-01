/**
 * hooks/useVendors.ts
 * React hook for vendor data from Supabase.
 * Falls back to mock data when unauthenticated.
 */
'use client';

import { useState, useEffect, useCallback } from 'react';
import { getSupabase } from '@/lib/supabase';
import type { DBVendor } from '@/lib/db/vendors';

// ── UI-shaped vendor ──────────────────────────────────────────────────────────

export interface UIVendor {
  id: string;
  name: string;
  category: string;
  email: string;
  phone: string;
  website: string;
  status: 'active' | 'inactive' | 'pending';
  notes: string;
  rating: number | null;
  createdAt: string;
}

function toUI(v: DBVendor): UIVendor {
  return {
    id: v.id,
    name: v.name,
    category: v.category ?? 'General',
    email: v.email ?? '',
    phone: v.phone ?? '',
    website: v.website ?? '',
    status: v.status,
    notes: v.notes ?? '',
    rating: v.rating,
    createdAt: v.created_at,
  };
}

// ── Mock fallback ─────────────────────────────────────────────────────────────

const MOCK_VENDORS: UIVendor[] = [
  { id: 'v1', name: 'Bloom & Petal Florals', category: 'Florist', email: 'hello@bloompetal.com', phone: '(555) 234-5678', website: 'bloompetal.com', status: 'active', notes: 'Specializes in garden-style arrangements', rating: 5, createdAt: '2026-01-15T00:00:00Z' },
  { id: 'v2', name: 'DJ Rhythm', category: 'DJ / Entertainment', email: 'bookings@djrhythm.com', phone: '(555) 345-6789', website: 'djrhythm.com', status: 'active', notes: 'Full lighting package included', rating: 4, createdAt: '2026-02-01T00:00:00Z' },
  { id: 'v3', name: 'Saveur Catering Co.', category: 'Catering', email: 'events@saveurcatering.com', phone: '(555) 456-7890', website: 'saveurcatering.com', status: 'active', notes: 'Farm-to-table, dietary accommodations', rating: 5, createdAt: '2026-01-20T00:00:00Z' },
  { id: 'v4', name: 'Aperture Studios', category: 'Photography', email: 'info@aperturestudios.com', phone: '(555) 567-8901', website: 'aperturestudios.com', status: 'pending', notes: 'Photo + video packages available', rating: 4, createdAt: '2026-03-10T00:00:00Z' },
];

// ── Hook ──────────────────────────────────────────────────────────────────────

interface UseVendorsReturn {
  vendors: UIVendor[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
  addVendor: (payload: Partial<DBVendor>) => Promise<UIVendor | null>;
  updateVendor: (id: string, payload: Partial<DBVendor>) => Promise<void>;
  removeVendor: (id: string) => Promise<void>;
  usingMockData: boolean;
}

export function useVendors(): UseVendorsReturn {
  const [vendors, setVendors] = useState<UIVendor[]>([]);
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
        setVendors(MOCK_VENDORS);
        setUsingMockData(true);
        return;
      }

      const res = await fetch('/api/vendors', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const dbVendors: DBVendor[] = json.vendors ?? [];

      if (dbVendors.length === 0) {
        setVendors(MOCK_VENDORS);
        setUsingMockData(true);
      } else {
        setVendors(dbVendors.map(toUI));
        setUsingMockData(false);
      }
    } catch (err) {
      console.error('[useVendors]', err);
      setError('Failed to load vendors. Showing demo data.');
      setVendors(MOCK_VENDORS);
      setUsingMockData(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const addVendor = useCallback(async (payload: Partial<DBVendor>): Promise<UIVendor | null> => {
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return null;
      const res = await fetch('/api/vendors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      const { vendor } = await res.json();
      const ui = toUI(vendor as DBVendor);
      setVendors(prev => [ui, ...prev]);
      setUsingMockData(false);
      return ui;
    } catch (err) {
      console.error('[useVendors.addVendor]', err);
      return null;
    }
  }, []);

  const updateVendor = useCallback(async (id: string, payload: Partial<DBVendor>) => {
    setVendors(prev => prev.map(v => v.id === id ? { ...v, ...payload } as UIVendor : v));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch('/api/vendors', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ id, ...payload }),
      });
    } catch (err) {
      console.error('[useVendors.updateVendor]', err);
      load();
    }
  }, [load]);

  const removeVendor = useCallback(async (id: string) => {
    setVendors(prev => prev.filter(v => v.id !== id));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch(`/api/vendors?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
    } catch (err) {
      console.error('[useVendors.removeVendor]', err);
      load();
    }
  }, [load]);

  return { vendors, loading, error, refresh: load, addVendor, updateVendor, removeVendor, usingMockData };
}
