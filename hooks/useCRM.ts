/**
 * hooks/useCRM.ts
 * React hook for CRM contact data from Supabase.
 */
'use client';

import { useState, useEffect, useCallback } from 'react';
import { getSupabase } from '@/lib/supabase';
import type { DBCRMContact, CRMStage } from '@/lib/db/crm';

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

const MOCK_CONTACTS: UICRMContact[] = [
  { id: 'crm1', name: 'Emily Chen', email: 'emily.chen@gmail.com', phone: '(555) 111-2222', company: '', type: 'lead', source: 'booking_widget', score: 72, stage: 'new', eventTypeInterest: 'Wedding', estimatedBudget: 35000, notes: 'Submitted via booking widget', lastContactedAt: null, tags: ['wedding', 'spring-2027'] },
  { id: 'crm2', name: 'Marcus Thompson', email: 'marcus@acmeventures.com', phone: '(555) 222-3333', company: 'Acme Ventures', type: 'prospect', source: 'referral', score: 85, stage: 'qualified', eventTypeInterest: 'Corporate', estimatedBudget: 60000, notes: 'Referred by TechCorp, annual retreat', lastContactedAt: '2026-05-20T00:00:00Z', tags: ['corporate', 'high-value'] },
  { id: 'crm3', name: 'Sarah Johnson', email: 'sarah@example.com', phone: '(555) 333-4444', company: '', type: 'client', source: 'website', score: 95, stage: 'won', eventTypeInterest: 'Wedding', estimatedBudget: 28000, notes: 'Active client — Smith-Johnson Wedding', lastContactedAt: '2026-05-25T00:00:00Z', tags: ['wedding', 'active'] },
  { id: 'crm4', name: 'David Park', email: 'david.park@outlook.com', phone: '(555) 444-5555', company: 'Park & Co.', type: 'lead', source: 'social', score: 45, stage: 'contacted', eventTypeInterest: 'Birthday', estimatedBudget: 15000, notes: 'Reached out via Instagram DM', lastContactedAt: '2026-05-18T00:00:00Z', tags: ['birthday', 'social-lead'] },
  { id: 'crm5', name: 'Rachel Green', email: 'rachel@greenfamily.com', phone: '(555) 555-6666', company: '', type: 'past_client', source: 'manual', score: 88, stage: 'won', eventTypeInterest: 'Anniversary', estimatedBudget: 22000, notes: 'Great experience, likely referral source', lastContactedAt: '2025-12-10T00:00:00Z', tags: ['past-client', 'referral-potential'] },
];

interface UseCRMReturn {
  contacts: UICRMContact[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
  addContact: (payload: Partial<DBCRMContact>) => Promise<UICRMContact | null>;
  updateContact: (id: string, payload: Partial<DBCRMContact>) => Promise<void>;
  removeContact: (id: string) => Promise<void>;
  updateStage: (id: string, stage: CRMStage) => Promise<void>;
  usingMockData: boolean;
}

export function useCRM(): UseCRMReturn {
  const [contacts, setContacts] = useState<UICRMContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [usingMockData, setUsingMockData] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) { setContacts(MOCK_CONTACTS); setUsingMockData(true); return; }
      const res = await fetch('/api/crm', { headers: { Authorization: `Bearer ${session.access_token}` } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const db: DBCRMContact[] = json.contacts ?? [];
      if (db.length === 0) { setContacts(MOCK_CONTACTS); setUsingMockData(true); }
      else { setContacts(db.map(toUI)); setUsingMockData(false); }
    } catch (err) { console.error('[useCRM]', err); setError('Failed to load CRM data.'); setContacts(MOCK_CONTACTS); setUsingMockData(true); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const addContact = useCallback(async (payload: Partial<DBCRMContact>): Promise<UICRMContact | null> => {
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return null;
      const res = await fetch('/api/crm', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify(payload) });
      if (!res.ok) return null;
      const { contact } = await res.json();
      const ui = toUI(contact as DBCRMContact);
      setContacts(prev => [ui, ...prev]); setUsingMockData(false);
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

  return { contacts, loading, error, refresh: load, addContact, updateContact, removeContact, updateStage, usingMockData };
}
