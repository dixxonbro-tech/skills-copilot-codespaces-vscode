/**
 * hooks/useContracts.ts
 * React hook for contract data from Supabase.
 */
'use client';

import { useState, useEffect, useCallback } from 'react';
import { getSupabase } from '@/lib/supabase';
import type { DBContract } from '@/lib/db/contracts';

export interface UIContract {
  id: string;
  title: string;
  clientName: string;
  clientEmail: string;
  status: string;
  totalValue: number;
  depositRequired: number;
  depositPaid: boolean;
  signedAt: string | null;
  expiresAt: string | null;
  eventId: string | null;
  notes: string;
  createdAt: string;
}

function toUI(c: DBContract): UIContract {
  return {
    id: c.id, title: c.title, clientName: c.client_name ?? '', clientEmail: c.client_email ?? '',
    status: c.status, totalValue: Number(c.total_value), depositRequired: Number(c.deposit_required),
    depositPaid: c.deposit_paid, signedAt: c.signed_at, expiresAt: c.expires_at,
    eventId: c.event_id, notes: c.notes ?? '', createdAt: c.created_at,
  };
}

const MOCK_CONTRACTS: UIContract[] = [
  { id: 'c1', title: 'Smith-Johnson Full Coordination', clientName: 'Sarah Johnson', clientEmail: 'sarah@example.com', status: 'signed', totalValue: 28000, depositRequired: 8400, depositPaid: true, signedAt: '2026-07-20T00:00:00Z', expiresAt: null, eventId: '1', notes: '', createdAt: '2026-07-15T00:00:00Z' },
  { id: 'c2', title: 'TechCorp Summit Agreement', clientName: 'TechCorp Inc', clientEmail: 'events@techcorp.com', status: 'sent', totalValue: 75000, depositRequired: 25000, depositPaid: false, signedAt: null, expiresAt: '2026-09-15T00:00:00Z', eventId: '2', notes: 'Awaiting CFO approval', createdAt: '2026-08-01T00:00:00Z' },
  { id: 'c3', title: 'Summer Festival Production', clientName: 'Live Nation', clientEmail: 'booking@livenation.com', status: 'draft', totalValue: 150000, depositRequired: 50000, depositPaid: false, signedAt: null, expiresAt: null, eventId: '3', notes: 'Multi-day event, complex staging', createdAt: '2026-05-20T00:00:00Z' },
  { id: 'c4', title: 'Davis Anniversary Party', clientName: 'Robert Davis', clientEmail: 'rdavis@email.com', status: 'viewed', totalValue: 18000, depositRequired: 5400, depositPaid: false, signedAt: null, expiresAt: '2026-08-01T00:00:00Z', eventId: '4', notes: 'Client reviewing terms', createdAt: '2026-06-10T00:00:00Z' },
];

interface UseContractsReturn {
  contracts: UIContract[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
  addContract: (payload: Partial<DBContract>) => Promise<UIContract | null>;
  updateContract: (id: string, payload: Partial<DBContract>) => Promise<void>;
  removeContract: (id: string) => Promise<void>;
  usingMockData: boolean;
}

export function useContracts(): UseContractsReturn {
  const [contracts, setContracts] = useState<UIContract[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [usingMockData, setUsingMockData] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) { setContracts(MOCK_CONTRACTS); setUsingMockData(true); return; }
      const res = await fetch('/api/contracts', { headers: { Authorization: `Bearer ${session.access_token}` } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const db: DBContract[] = json.contracts ?? [];
      if (db.length === 0) { setContracts(MOCK_CONTRACTS); setUsingMockData(true); }
      else { setContracts(db.map(toUI)); setUsingMockData(false); }
    } catch (err) { console.error('[useContracts]', err); setError('Failed to load contracts.'); setContracts(MOCK_CONTRACTS); setUsingMockData(true); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const addContract = useCallback(async (payload: Partial<DBContract>): Promise<UIContract | null> => {
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return null;
      const res = await fetch('/api/contracts', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify(payload) });
      if (!res.ok) return null;
      const { contract } = await res.json();
      const ui = toUI(contract as DBContract);
      setContracts(prev => [ui, ...prev]); setUsingMockData(false);
      return ui;
    } catch (err) { console.error('[useContracts.addContract]', err); return null; }
  }, []);

  const updateContract = useCallback(async (id: string, payload: Partial<DBContract>) => {
    setContracts(prev => prev.map(c => c.id === id ? { ...c, ...payload } as UIContract : c));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch('/api/contracts', { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ id, ...payload }) });
    } catch (err) { console.error('[useContracts.updateContract]', err); load(); }
  }, [load]);

  const removeContract = useCallback(async (id: string) => {
    setContracts(prev => prev.filter(c => c.id !== id));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch(`/api/contracts?id=${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${session.access_token}` } });
    } catch (err) { console.error('[useContracts.removeContract]', err); load(); }
  }, [load]);

  return { contracts, loading, error, refresh: load, addContract, updateContract, removeContract, usingMockData };
}
