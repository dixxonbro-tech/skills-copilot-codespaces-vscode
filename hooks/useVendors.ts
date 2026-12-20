/**
 * hooks/useVendors.ts
 * React hook for vendor data from Supabase.
 * Falls back to mock data when unauthenticated.
 */
'use client';

import { useState, useEffect, useCallback } from 'react';
import { getSupabase } from '@/lib/supabase';
import type { DBVendor } from '@/lib/db/vendors';
import { DEMO_VENDORS, isDemoModeClient } from '@/lib/demo-data';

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

// ── Mock fallback removed ─────────────────────────────────────────────────────────────

// ── Hook ──────────────────────────────────────────────────────────────────────

interface UseVendorsReturn {
  vendors: UIVendor[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
  addVendor: (payload: Partial<DBVendor>) => Promise<UIVendor | null>;
  updateVendor: (id: string, payload: Partial<DBVendor>) => Promise<void>;
  removeVendor: (id: string) => Promise<void>;
}

export function useVendors(): UseVendorsReturn {
  const [vendors, setVendors] = useState<UIVendor[]>([]);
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
          setVendors(
            DEMO_VENDORS.map((v) => ({
              id: v.id,
              name: v.name,
              category: v.category,
              email: v.email,
              phone: '(305) 555-0190',
              website: '',
              status: v.status === 'preferred' ? 'active' : (v.status as UIVendor['status']),
              notes: `${v.events_count} completed events`,
              rating: v.rating,
              createdAt: new Date().toISOString(),
            }))
          );
          return;
        }
        setVendors([]);
        return;
      }

      const res = await fetch('/api/vendors', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const dbVendors: DBVendor[] = json.vendors ?? [];

      setVendors(dbVendors.map(toUI));
    } catch (err) {
      console.error('[useVendors]', err);
      setError('Failed to load vendors.');
      setVendors([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void load();
    });
    return () => { cancelled = true; };
  }, [load]);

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

  return { vendors, loading, error, refresh: load, addVendor, updateVendor, removeVendor };
}
