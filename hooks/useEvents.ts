/**
 * hooks/useEvents.ts
 * React hook for live event data from Supabase.
 * Falls back to mock data when dev bypass is active or user is unauthenticated.
 */
'use client';

import { useState, useEffect, useCallback } from 'react';
import { getSupabase } from '@/lib/supabase';
import type { DBEvent, PipelineStage } from '@/lib/db/events';
import { formatEventDate, formatEventType, STAGE_LABEL } from '@/lib/db/events';

// ── UI-shaped event (matches what the pages currently expect) ─────────────────

export interface UIEvent {
  id: string;
  name: string;
  type: string;
  date: string;
  time: string;
  location: string;
  status: string;           // pipeline stage label
  clientName: string;
  clientEmail: string;
  budget: number;
  guestCount: number;
  pipelineStage: PipelineStage;
}

function toUI(e: DBEvent): UIEvent {
  return {
    id: e.id,
    name: e.name,
    type: formatEventType(e.event_type),
    date: formatEventDate(e.date),
    time: e.time ?? '',
    location: e.location ?? 'TBD',
    status: STAGE_LABEL[e.pipeline_stage],
    clientName: e.client_name ?? '',
    clientEmail: e.client_email ?? '',
    budget: e.budget,
    guestCount: e.guest_count,
    pipelineStage: e.pipeline_stage,
  };
}

// ── Mock fallback (used in dev bypass / unauthenticated state) ────────────────

const MOCK_UI_EVENTS: UIEvent[] = [
  { id: '1', name: 'Smith-Johnson Wedding',  type: 'Wedding',       date: 'Oct 15, 2026', time: '4:00 PM',  location: 'The Grand Estate, NY',   status: 'In Progress', clientName: 'Sarah Johnson',  clientEmail: 'sarah@example.com', budget: 28000, guestCount: 120, pipelineStage: 'active'    },
  { id: '2', name: 'TechCorp Annual Summit',  type: 'Corporate',     date: 'Nov 02, 2026', time: '9:00 AM',  location: 'Moscone Center, SF',      status: 'Confirmed',   clientName: 'TechCorp Inc',   clientEmail: 'events@techcorp.com', budget: 75000, guestCount: 300, pipelineStage: 'engaged'   },
  { id: '3', name: 'Summer Vibes Festival',   type: 'Concert',       date: 'Jul 20, 2026', time: '12:00 PM', location: 'Golden Gate Park',         status: 'In Progress', clientName: 'Live Nation',    clientEmail: 'booking@livenation.com', budget: 150000, guestCount: 2000, pipelineStage: 'active' },
  { id: '4', name: 'Davis Anniversary Gala',  type: 'Private Party', date: 'Sep 05, 2026', time: '7:00 PM',  location: 'Ritz Carlton, Chicago',    status: 'Planning',    clientName: 'Robert Davis',   clientEmail: 'rdavis@email.com', budget: 18000, guestCount: 60,  pipelineStage: 'prospect'  },
];

// ── Hook ──────────────────────────────────────────────────────────────────────

interface UseEventsReturn {
  events: UIEvent[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
  updateStage: (id: string, stage: PipelineStage) => Promise<void>;
  createEvent: (payload: Partial<DBEvent>) => Promise<UIEvent | null>;
  deleteEvent: (id: string) => Promise<void>;
  usingMockData: boolean;
}

export function useEvents(): UseEventsReturn {
  const [events, setEvents] = useState<UIEvent[]>([]);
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
        // Not authenticated — use mock data
        setEvents(MOCK_UI_EVENTS);
        setUsingMockData(true);
        return;
      }

      const res = await fetch('/api/events', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();

      const dbEvents: DBEvent[] = json.events ?? [];
      if (dbEvents.length === 0) {
        // Authenticated but no events yet — still show mock so UI isn't empty
        setEvents(MOCK_UI_EVENTS);
        setUsingMockData(true);
      } else {
        setEvents(dbEvents.map(toUI));
        setUsingMockData(false);
      }
    } catch (err) {
      console.error('[useEvents]', err);
      setError('Failed to load events. Showing demo data.');
      setEvents(MOCK_UI_EVENTS);
      setUsingMockData(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateStage = useCallback(async (id: string, stage: PipelineStage) => {
    // Optimistic update
    setEvents(prev => prev.map(e => e.id === id ? { ...e, status: STAGE_LABEL[stage], pipelineStage: stage } : e));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch('/api/events', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ id, pipeline_stage: stage }),
      });
    } catch (err) {
      console.error('[useEvents.updateStage]', err);
      load(); // revert on error
    }
  }, [load]);

  const createEvent = useCallback(async (payload: Partial<DBEvent>): Promise<UIEvent | null> => {
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return null;
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      const { event } = await res.json();
      const ui = toUI(event as DBEvent);
      setEvents(prev => [ui, ...prev]);
      setUsingMockData(false);
      return ui;
    } catch (err) {
      console.error('[useEvents.createEvent]', err);
      return null;
    }
  }, []);

  const deleteEvent = useCallback(async (id: string) => {
    setEvents(prev => prev.filter(e => e.id !== id));
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      await fetch(`/api/events?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
    } catch (err) {
      console.error('[useEvents.deleteEvent]', err);
      load();
    }
  }, [load]);

  return { events, loading, error, refresh: load, updateStage, createEvent, deleteEvent, usingMockData };
}
