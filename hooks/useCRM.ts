/**
 * hooks/useCRM.ts
 * React hook for CRM contact data from Supabase.
 */
'use client';

import { useState, useEffect, useCallback } from 'react';
import { getSupabase } from '@/lib/supabase';
import type { DBCRMContact, CRMStage } from '@/lib/db/crm';
import { DEMO_LEADS, isDemoModeClient } from '@/lib/demo-data';

export interface UICRMContact {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  type: string;
  source: string;
  score: number;
  stage: string;
  eventTypeInterest: string;
  estimatedBudget: number | null;
  notes: string;
  lastContactedAt: string | null;
  tags: string[];
}

function toUI(c: DBCRMContact): UICRMContact {
  return {
    id: c.id, name: c.name, email: c.email ?? '', phone: c.phone ?? '',
    company: c.company ?? '', type: c.type, source: c.source, score: c.score,
    stage: c.stage, eventTypeInterest: c.event_type_interest ?? '',
    estimatedBudget: c.estimated_budget ? Number(c.estimated_budget) : null,
    notes: c.notes ?? '', lastContactedAt: c.last_contacted_at, tags: c.tags ?? [],
  };
}

// Mock data removed

interface UseCRMReturn {
  contacts: UICRMContact[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
  addContact: (payload: Partial<DBCRMContact>) => Promise<UICRMContact | null>;
  updateContact: (id: string, payload: Partial<DBCRMContact>) => Promise<void>;
  removeContact: (id: string) => Promise<void>;
  updateStage: (id: string, stage: CRMStage) => Promise<void>;
}

export function useCRM(): UseCRMReturn {
  const [contacts, setContacts] = useState<UICRMContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) {
        if (isDemoModeClient()) {
          setContacts(
            DEMO_LEADS.map((lead, idx) => ({
              id: lead.id,
              name: lead.name,
              email: `lead${idx + 1}@example.com`,
              phone: '(305) 555-0140',
              company: lead.name,
              type: 'lead',
              source: 'upQue Booking Widget',
              score: 88 - idx * 6,
              stage: lead.stage,
              eventTypeInterest: lead.event_type,
              estimatedBudget: lead.estimated_value,
              notes: 'Demo sandbox prospect lead',
              lastContactedAt: lead.created_at,
              tags: ['demo', lead.event_type],
            }))
          );
          return;
        }
        setContacts([]);
        return;
      }
      const res = await fetch('/api/crm', { headers: { Authorization: `Bearer ${session.access_token}` } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const db: DBCRMContact[] = json.contacts ?? [];
      setContacts(db.map(toUI));
    } catch (err) { console.error('[useCRM]', err); setError('Failed to load CRM data.'); setContacts([]); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void load();
    });
    return () => { cancelled = true; };
  }, [load]);

  const addContact = useCallback(async (payload: Partial<DBCRMContact>): Promise<UICRMContact | null> => {
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return null;
      const res = await fetch('/api/crm', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify(payload) });
      if (!res.ok) return null;
      const { contact } = await res.json();
      const ui = toUI(contact as DBCRMContact);
      setContacts(prev => [ui, ...prev]);
      return ui;
    } catch (err) { console.error('[useCRM.addContact]', err); return null; }
  }, []);

  const updateContact = useCallback(async (id: string, payload: Partial<DBCRMContact>) => {
    setContacts(prev => prev.map(c => c.id === id ? { ...c, ...payload } as UICRMContact : c));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch('/api/crm', { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ id, ...payload }) });
    } catch (err) { console.error('[useCRM.updateContact]', err); load(); }
  }, [load]);

  const removeContact = useCallback(async (id: string) => {
    setContacts(prev => prev.filter(c => c.id !== id));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch(`/api/crm?id=${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${session.access_token}` } });
    } catch (err) { console.error('[useCRM.removeContact]', err); load(); }
  }, [load]);

  const updateStage = useCallback(async (id: string, stage: CRMStage) => {
    await updateContact(id, { stage } as Partial<DBCRMContact>);
  }, [updateContact]);

  return { contacts, loading, error, refresh: load, addContact, updateContact, removeContact, updateStage };
}
