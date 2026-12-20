'use client';

import { useState, useEffect } from 'react';
import ClientExperiencePortal, { type PortalEventSummary } from '@/components/portal/ClientExperiencePortal';
import { supabase } from '@/lib/supabase';
import { isDemoModeClient } from '@/lib/demo-data';

export default function ClientDashboard() {
  const [events, setEvents] = useState<PortalEventSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.access_token) {
          return;
        }
        const res = await fetch('/api/events/client', {
          headers: { Authorization: `Bearer ${session.access_token}` },
        });
        if (!res.ok || cancelled) return;
        const json = await res.json();
        const list = (json.events ?? []) as Array<Record<string, unknown>>;
        if (cancelled || list.length === 0) return;

        const mapped: PortalEventSummary[] = list.map((ev) => ({
          id: String(ev.id),
          name: String(ev.name ?? 'Your Event'),
          event_type: String(ev.event_type ?? 'Event'),
          date: ev.date ? String(ev.date) : null,
          time: ev.time ? String(ev.time) : null,
          location: String(ev.location ?? 'TBD'),
          guest_count: Number(ev.guest_count ?? 0),
          budget: Number(ev.budget ?? 0),
          pipeline_stage: String(ev.pipeline_stage ?? 'active'),
          coordinator_name: ev.coordinator_name ? String(ev.coordinator_name) : 'Alex Rivera',
        }));

        setEvents(mapped);
        setSelectedId(mapped[0].id);
      } catch {
        // Fallback to sample experience in demo/offline state
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const activeEvent = events.find((e) => e.id === selectedId) ?? events[0] ?? null;

  return (
    <ClientExperiencePortal
      eventId={activeEvent?.id ?? (isDemoModeClient() ? 'evt-001' : undefined)}
      eventFallback={activeEvent}
      headerActions={
        events.length > 1 ? (
          <select
            value={activeEvent?.id ?? ''}
            onChange={(e) => setSelectedId(e.target.value)}
            aria-label="Switch event"
            className="rounded-xl bg-white/5 border border-white/10 px-3 py-1.5 text-xs font-bold text-white focus:outline-none"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id} className="bg-[#0e0e16]">
                {ev.name}
              </option>
            ))}
          </select>
        ) : undefined
      }
    />
  );
}
