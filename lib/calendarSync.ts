/**
 * upQue — Multi-Provider Calendar Sync Helper
 *
 * Supports:
 *  - Google Workspace / Google Calendar API v3 (availability check + event push)
 *  - Microsoft Graph Calendar API (availability check + event push)
 *  - RFC 5545 `.ics` feed generation for native Apple iOS Calendar subscription
 */

import { randomBytes } from 'node:crypto';
import type { TenantIntegrationConfig } from './ique-orchestration';

export function generateRevocableIcsToken(): string {
  return randomBytes(24).toString('base64url');
}

function escapeIcsText(value: unknown): string {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function toIcsUtcStamp(input?: unknown): string {
  const d = input ? new Date(String(input)) : new Date();
  if (Number.isNaN(d.getTime())) {
    return new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  }
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

export function buildICSCalendar(opts: {
  calendarName: string;
  events: Array<{
    id?: string;
    name?: string;
    date?: string | null;
    location?: string | null;
    pipeline_stage?: string | null;
    event_type?: string | null;
    updated_at?: string | null;
  }>;
}): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//upQue//iQ Event Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(opts.calendarName)}`,
  ];

  const nowStamp = toIcsUtcStamp();
  for (const ev of opts.events) {
    if (!ev.date) continue;
    const startDate = new Date(ev.date);
    if (Number.isNaN(startDate.getTime())) continue;
    const endDate = new Date(startDate.getTime() + 4 * 60 * 60 * 1000);
    lines.push(
      'BEGIN:VEVENT',
      `UID:${escapeIcsText(ev.id || `${startDate.getTime()}@upque.app`)}`,
      `DTSTAMP:${toIcsUtcStamp(ev.updated_at || nowStamp)}`,
      `DTSTART:${toIcsUtcStamp(startDate.toISOString())}`,
      `DTEND:${toIcsUtcStamp(endDate.toISOString())}`,
      `SUMMARY:${escapeIcsText(ev.name || 'upQue Event')}`,
      `LOCATION:${escapeIcsText(ev.location || '')}`,
      `DESCRIPTION:${escapeIcsText(
        `Stage: ${ev.pipeline_stage || 'active'} | Type: ${ev.event_type || 'event'}`
      )}`,
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

export async function listGoogleCalendarBusySlots(
  cfg: NonNullable<TenantIntegrationConfig['google_calendar']>,
  dateIso: string
): Promise<Array<{ start: string; end: string }>> {
  if (!cfg.enabled || !cfg.access_token) return [];
  const calId = cfg.calendar_id || 'primary';
  const timeMin = `${dateIso}T00:00:00Z`;
  const timeMax = `${dateIso}T23:59:59Z`;

  const res = await fetch('https://www.googleapis.com/calendar/v3/freeBusy', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ timeMin, timeMax, items: [{ id: calId }] }),
    cache: 'no-store',
  });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    calendars?: Record<string, { busy?: Array<{ start: string; end: string }> }>;
  };
  return data.calendars?.[calId]?.busy ?? [];
}

export async function pushEventToGoogleCalendar(
  cfg: NonNullable<TenantIntegrationConfig['google_calendar']>,
  ev: { id: string; name: string; date: string; location?: string | null }
): Promise<{ ok: boolean; externalId?: string; error?: string }> {
  if (!cfg.enabled || !cfg.access_token) return { ok: false, error: 'Google Calendar disabled' };
  const calId = cfg.calendar_id || 'primary';
  const start = new Date(ev.date);
  if (Number.isNaN(start.getTime())) return { ok: false, error: 'Invalid event date' };
  const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calId)}/events`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        summary: ev.name,
        location: ev.location ?? undefined,
        description: `Synced from upQue (${ev.id})`,
        start: { dateTime: start.toISOString() },
        end: { dateTime: end.toISOString() },
      }),
      cache: 'no-store',
    }
  );
  if (!res.ok) return { ok: false, error: `Google Calendar push failed (${res.status})` };
  const created = (await res.json()) as { id?: string };
  return { ok: true, externalId: created.id };
}

export async function listMicrosoftCalendarBusySlots(
  cfg: NonNullable<TenantIntegrationConfig['microsoft_calendar']>,
  dateIso: string
): Promise<Array<{ start: string; end: string }>> {
  if (!cfg.enabled || !cfg.access_token) return [];
  const startDateTime = `${dateIso}T00:00:00Z`;
  const endDateTime = `${dateIso}T23:59:59Z`;

  const url = new URL('https://graph.microsoft.com/v1.0/me/calendarview');
  url.searchParams.set('startDateTime', startDateTime);
  url.searchParams.set('endDateTime', endDateTime);
  url.searchParams.set('$select', 'subject,start,end');

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${cfg.access_token}` },
    cache: 'no-store',
  });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    value?: Array<{ start?: { dateTime?: string }; end?: { dateTime?: string } }>;
  };
  return (data.value ?? [])
    .filter((v) => v.start?.dateTime && v.end?.dateTime)
    .map((v) => ({ start: v.start!.dateTime!, end: v.end!.dateTime! }));
}

export async function pushEventToMicrosoftCalendar(
  cfg: NonNullable<TenantIntegrationConfig['microsoft_calendar']>,
  ev: { id: string; name: string; date: string; location?: string | null }
): Promise<{ ok: boolean; externalId?: string; error?: string }> {
  if (!cfg.enabled || !cfg.access_token) return { ok: false, error: 'Microsoft Calendar disabled' };
  const start = new Date(ev.date);
  if (Number.isNaN(start.getTime())) return { ok: false, error: 'Invalid event date' };
  const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);

  const res = await fetch('https://graph.microsoft.com/v1.0/me/events', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      subject: ev.name,
      body: { contentType: 'Text', content: `Synced from upQue (${ev.id})` },
      location: ev.location ? { displayName: ev.location } : undefined,
      start: { dateTime: start.toISOString(), timeZone: 'UTC' },
      end: { dateTime: end.toISOString(), timeZone: 'UTC' },
    }),
    cache: 'no-store',
  });
  if (!res.ok) return { ok: false, error: `Microsoft Graph push failed (${res.status})` };
  const created = (await res.json()) as { id?: string };
  return { ok: true, externalId: created.id };
}
