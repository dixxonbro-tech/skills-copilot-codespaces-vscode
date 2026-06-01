/**
 * hooks/useStaff.ts
 * React hook for staff member data from Supabase.
 */
'use client';

import { useState, useEffect, useCallback } from 'react';
import { getSupabase } from '@/lib/supabase';
import type { DBStaff } from '@/lib/db/staff';

export interface UIStaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  status: string;
  hourlyRate: number | null;
  specialty: string;
  avatarUrl: string;
  notes: string;
  hireDate: string;
}

function toUI(s: DBStaff): UIStaffMember {
  return {
    id: s.id, name: s.name, email: s.email ?? '', phone: s.phone ?? '',
    role: s.role, status: s.status, hourlyRate: s.hourly_rate ? Number(s.hourly_rate) : null,
    specialty: s.specialty ?? '', avatarUrl: s.avatar_url ?? '',
    notes: s.notes ?? '', hireDate: s.hire_date ?? '',
  };
}

const MOCK_STAFF: UIStaffMember[] = [
  { id: 's1', name: 'Jordan Rivera', email: 'jordan@zyntune.co', phone: '(555) 100-1001', role: 'Coordinator', status: 'active', hourlyRate: 45, specialty: 'Weddings & Social Events', avatarUrl: '', notes: 'Lead coordinator, 5+ years experience', hireDate: '2024-03-15' },
  { id: 's2', name: 'Alex Kim', email: 'alex@zyntune.co', phone: '(555) 100-1002', role: 'DJ', status: 'active', hourlyRate: 65, specialty: 'Live mixing, MC duties', avatarUrl: '', notes: 'Professional DJ, handles own equipment', hireDate: '2024-06-01' },
  { id: 's3', name: 'Sam Torres', email: 'sam@zyntune.co', phone: '(555) 100-1003', role: 'Assistant', status: 'active', hourlyRate: 25, specialty: 'Setup & logistics', avatarUrl: '', notes: 'Part-time, available weekends', hireDate: '2025-01-10' },
  { id: 's4', name: 'Casey Nguyen', email: 'casey@zyntune.co', phone: '(555) 100-1004', role: 'Intern', status: 'active', hourlyRate: 18, specialty: 'Social media & photography', avatarUrl: '', notes: 'Event management student, learning fast', hireDate: '2026-01-15' },
];

interface UseStaffReturn {
  staff: UIStaffMember[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
  addStaffMember: (payload: Partial<DBStaff>) => Promise<UIStaffMember | null>;
  updateStaffMember: (id: string, payload: Partial<DBStaff>) => Promise<void>;
  removeStaffMember: (id: string) => Promise<void>;
  usingMockData: boolean;
}

export function useStaff(): UseStaffReturn {
  const [staff, setStaff] = useState<UIStaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [usingMockData, setUsingMockData] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) { setStaff(MOCK_STAFF); setUsingMockData(true); return; }
      const res = await fetch('/api/staff', { headers: { Authorization: `Bearer ${session.access_token}` } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const db: DBStaff[] = json.staff ?? [];
      if (db.length === 0) { setStaff(MOCK_STAFF); setUsingMockData(true); }
      else { setStaff(db.map(toUI)); setUsingMockData(false); }
    } catch (err) { console.error('[useStaff]', err); setError('Failed to load staff.'); setStaff(MOCK_STAFF); setUsingMockData(true); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const addStaffMember = useCallback(async (payload: Partial<DBStaff>): Promise<UIStaffMember | null> => {
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return null;
      const res = await fetch('/api/staff', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify(payload) });
      if (!res.ok) return null;
      const { member } = await res.json();
      const ui = toUI(member as DBStaff);
      setStaff(prev => [ui, ...prev]); setUsingMockData(false);
      return ui;
    } catch (err) { console.error('[useStaff.addStaffMember]', err); return null; }
  }, []);

  const updateStaffMember = useCallback(async (id: string, payload: Partial<DBStaff>) => {
    setStaff(prev => prev.map(s => s.id === id ? { ...s, ...payload } as UIStaffMember : s));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch('/api/staff', { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ id, ...payload }) });
    } catch (err) { console.error('[useStaff.updateStaffMember]', err); load(); }
  }, [load]);

  const removeStaffMember = useCallback(async (id: string) => {
    setStaff(prev => prev.filter(s => s.id !== id));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch(`/api/staff?id=${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${session.access_token}` } });
    } catch (err) { console.error('[useStaff.removeStaffMember]', err); load(); }
  }, [load]);

  return { staff, loading, error, refresh: load, addStaffMember, updateStaffMember, removeStaffMember, usingMockData };
}
