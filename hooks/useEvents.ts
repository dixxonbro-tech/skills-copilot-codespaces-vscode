/**
 * hooks/useEvents.ts
 * React hook for live event data from Supabase.
 * Falls back to mock data when dev bypass is active or user is unauthenticated.
 */
'use client';

import { useState, useEffect, useCallback } from 'react';
import { getSupabase } from '@/lib/supabase';
import { formatEventDate, formatEventType, type DBEvent } from '@/lib/db/events';
import type { PipelineEventData, EventPipelineStage } from '@/lib/eventPipeline';

export type UIEvent = PipelineEventData;

export type APIEventRecord = Omit<DBEvent, 'pipeline_stage' | 'deposit_status'> & {
  pipeline_stage?: EventPipelineStage | string;
  deposit_status?: PipelineEventData['depositStatus'] | null;
  progress?: number;
  portal_created?: boolean;
  vendors_assigned?: boolean;
  coordinator_name?: string | null;
  staff_assignments?: PipelineEventData['staffAssignments'];
};

function toUI(e: APIEventRecord): UIEvent {
  return {
    id: e.id,
    name: e.name,
    type: formatEventType(e.event_type),
    date: formatEventDate(e.date),
    time: e.time ?? '',
    location: e.location ?? 'TBD',
    clientName: e.client_name ?? '',
    clientEmail: e.client_email ?? '',
    clientAvatar: e.client_avatar ?? e.client_name?.substring(0,2)?.toUpperCase() ?? 'NA',
    budget: e.budget,
    guestCount: e.guest_count,
    stage: (e.pipeline_stage ?? 'prospect') as EventPipelineStage,
    depositStatus: e.deposit_status ?? 'pending',
    depositAmount: e.deposit_amount ?? 0,
    stripePaymentIntentId: e.stripe_payment_intent ?? undefined,
    stripeSessionId: e.stripe_session_id ?? undefined,
    progress: e.progress ?? 0,
    portalCreated: e.portal_created ?? false,
    vendorsAssigned: e.vendors_assigned ?? false,
    coordinatorId: e.coordinator_name ? 'coord' : undefined,
    coordinatorName: e.coordinator_name ?? undefined,
    staffAssignments: e.staff_assignments ?? [],
    createdAt: e.created_at,
    promotedAt: e.updated_at,
  };
}

// ── Demo bypass ──────────────────────────────────────────────────────────────
import { IS_DEMO, DEMO_EVENTS } from '@/lib/demo-data';

// ── Hook ──────────────────────────────────────────────────────────────────────

interface UseEventsReturn {
  events: UIEvent[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
  updateStage: (id: string, stage: EventPipelineStage) => Promise<void>;
  createEvent: (payload: Partial<APIEventRecord> & Record<string, unknown>) => Promise<UIEvent | null>;
  deleteEvent: (id: string) => Promise<void>;
}

export function useEvents(): UseEventsReturn {
  const [events, setEvents] = useState<UIEvent[]>(IS_DEMO ? DEMO_EVENTS : []);
  const [loading, setLoading] = useState(!IS_DEMO);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    // ── Demo mode: return static fixtures, skip API calls ──
    if (IS_DEMO) { setEvents(DEMO_EVENTS); setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();

      if (!session) {
        setEvents([]);
        return;
      }

      const res = await fetch('/api/events', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();

      const dbEvents: APIEventRecord[] = json.events ?? [];
      setEvents(dbEvents.map(toUI));
    } catch (err) {
      console.error('[useEvents]', err);
      setError('Failed to load events.');
      setEvents([]);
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

  const updateStage = useCallback(async (id: string, stage: EventPipelineStage) => {
    // Optimistic update (works in demo too for interactivity)
    setEvents(prev => prev.map(e => e.id === id ? { ...e, stage } : e));
    if (IS_DEMO) return;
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

  const createEvent = useCallback(async (payload: Partial<APIEventRecord> & Record<string, unknown>): Promise<UIEvent | null> => {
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
      const ui = toUI(event as APIEventRecord);
      setEvents(prev => [ui, ...prev]);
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

  return { events, loading, error, refresh: load, updateStage, createEvent, deleteEvent };
}
