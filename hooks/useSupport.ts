/**
 * hooks/useSupport.ts
 * React hook for support ticket data from Supabase.
 */
'use client';

import { useState, useEffect, useCallback } from 'react';
import { getSupabase } from '@/lib/supabase';
import type { DBSupportTicket } from '@/lib/db/support';

export interface UISupportTicket {
  id: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  description: string;
  createdAt: string;
}

function toUI(t: DBSupportTicket): UISupportTicket {
  return {
    id: t.id, subject: t.subject, category: t.category, priority: t.priority,
    status: t.status, description: t.description ?? '', createdAt: t.created_at,
  };
}

const MOCK_TICKETS: UISupportTicket[] = [
  { id: 'st1', subject: 'Cannot connect Google Calendar', category: 'technical', priority: 'high', status: 'open', description: 'OAuth flow fails after Google consent screen', createdAt: '2026-05-25T10:00:00Z' },
  { id: 'st2', subject: 'Invoice PDF formatting issue', category: 'bug', priority: 'medium', status: 'in_progress', description: 'Line items overlap on page 2 when more than 15 items', createdAt: '2026-05-22T14:30:00Z' },
  { id: 'st3', subject: 'Request: Bulk vendor import', category: 'feature_request', priority: 'low', status: 'waiting', description: 'Would love CSV import for vendor directory', createdAt: '2026-05-20T09:00:00Z' },
];

interface UseSupportReturn {
  tickets: UISupportTicket[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
  createTicket: (payload: Partial<DBSupportTicket>) => Promise<UISupportTicket | null>;
  updateTicket: (id: string, payload: Partial<DBSupportTicket>) => Promise<void>;
  closeTicket: (id: string) => Promise<void>;
  usingMockData: boolean;
}

export function useSupport(): UseSupportReturn {
  const [tickets, setTickets] = useState<UISupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [usingMockData, setUsingMockData] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) { setTickets(MOCK_TICKETS); setUsingMockData(true); return; }
      const res = await fetch('/api/support', { headers: { Authorization: `Bearer ${session.access_token}` } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const db: DBSupportTicket[] = json.tickets ?? [];
      if (db.length === 0) { setTickets(MOCK_TICKETS); setUsingMockData(true); }
      else { setTickets(db.map(toUI)); setUsingMockData(false); }
    } catch (err) { console.error('[useSupport]', err); setError('Failed to load tickets.'); setTickets(MOCK_TICKETS); setUsingMockData(true); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const createTicket = useCallback(async (payload: Partial<DBSupportTicket>): Promise<UISupportTicket | null> => {
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return null;
      const res = await fetch('/api/support', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify(payload) });
      if (!res.ok) return null;
      const { ticket } = await res.json();
      const ui = toUI(ticket as DBSupportTicket);
      setTickets(prev => [ui, ...prev]); setUsingMockData(false);
      return ui;
    } catch (err) { console.error('[useSupport.createTicket]', err); return null; }
  }, []);

  const updateTicket = useCallback(async (id: string, payload: Partial<DBSupportTicket>) => {
    setTickets(prev => prev.map(t => t.id === id ? { ...t, ...payload } as UISupportTicket : t));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch('/api/support', { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ id, ...payload }) });
    } catch (err) { console.error('[useSupport.updateTicket]', err); load(); }
  }, [load]);

  const closeTicket = useCallback(async (id: string) => {
    await updateTicket(id, { status: 'closed' } as Partial<DBSupportTicket>);
  }, [updateTicket]);

  return { tickets, loading, error, refresh: load, createTicket, updateTicket, closeTicket, usingMockData };
}
