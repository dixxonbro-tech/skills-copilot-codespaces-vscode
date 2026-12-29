import '@/lib/mongodb';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { getMongoDb, isMongoConfigured, resolveIQueTenant } from '@/lib/mongodb';
import {
  generateRevocableIcsToken,
  listGoogleCalendarBusySlots,
  listMicrosoftCalendarBusySlots,
  pushEventToGoogleCalendar,
  pushEventToMicrosoftCalendar,
} from '@/lib/calendarSync';
import { z } from 'zod';
import { resolveAppOrigin } from '@/lib/security';
import type { CalendarProviderConfig, CalendarSyncMode } from '@/lib/ique-orchestration';

const syncModeSchema = z.enum(['two_way', 'one_way_push', 'one_way_pull', 'one_time']);
const providerSchema = z.enum(['google', 'microsoft', 'apple']);

const syncActionSchema = z
  .object({
    action: z.enum(['sync', 'check_availability', 'rotate_ics_token', 'configure', 'disconnect']),
    provider: providerSchema.optional(),
    providers: z.array(providerSchema).optional(),
    syncMode: syncModeSchema.optional(),
    calendarId: z.string().max(200).optional(),
    accountLabel: z.string().max(200).optional(),
    appleId: z.string().max(200).optional(),
    caldavUrl: z.string().max(500).optional(),
    accessToken: z.string().max(2000).optional(),
    includeTentative: z.boolean().optional(),
    conflictBlocking: z.boolean().optional(),
    enabled: z.boolean().optional(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    eventId: z.string().min(1).max(120).optional(),
  })
  .strict();

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
}

function integrationKeyForProvider(provider: 'google' | 'microsoft' | 'apple') {
  if (provider === 'google') return 'google_calendar';
  if (provider === 'microsoft') return 'microsoft_calendar';
  return 'apple_calendar';
}

function serializeProviderStatus(cfg?: CalendarProviderConfig) {
  return {
    enabled: Boolean(cfg?.enabled),
    syncMode: (cfg?.sync_mode ?? 'two_way') as CalendarSyncMode,
    calendarId: cfg?.calendar_id ?? 'primary',
    accountLabel: cfg?.account_label ?? '',
    appleId: cfg?.apple_id ?? '',
    caldavUrl: cfg?.caldav_url ?? '',
    includeTentative: Boolean(cfg?.include_tentative ?? true),
    conflictBlocking: Boolean(cfg?.conflict_blocking ?? true),
    lastSyncedAt: cfg?.last_synced_at ?? null,
    hasToken: Boolean(cfg?.access_token || cfg?.refresh_token),
  };
}

/**
 * GET /api/calendar/sync
 * Returns Google Calendar, Microsoft Graph, Apple Calendar / `.ics` feed status & sync modes.
 */
export async function GET(req: Request) {
  const admin = getSupabaseAdmin();
  const { data: { user }, error } = await admin.auth.getUser(getToken(req));
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const tenant = await resolveIQueTenant({ id: user.id, email: user.email });
  let icsToken = tenant.integrations?.ics_feed?.token;

  if (!icsToken && isMongoConfigured() && tenant.isOwner) {
    icsToken = generateRevocableIcsToken();
    const db = await getMongoDb();
    await db.collection('agency_settings').updateOne(
      { owner_id: tenant.ownerId },
      {
        $set: {
          owner_id: tenant.ownerId,
          agency_id: tenant.agencyId,
          'integrations.ics_feed': { enabled: true, token: icsToken, sync_mode: 'two_way' },
          updated_at: new Date().toISOString(),
        },
      },
      { upsert: true }
    );
  }

  const appUrl = resolveAppOrigin(req);
  const google = serializeProviderStatus(tenant.integrations?.google_calendar);
  const microsoft = serializeProviderStatus(tenant.integrations?.microsoft_calendar);
  const apple = serializeProviderStatus(tenant.integrations?.apple_calendar);

  return NextResponse.json({
    googleEnabled: google.enabled,
    microsoftEnabled: microsoft.enabled,
    appleEnabled: apple.enabled,
    icsEnabled: tenant.integrations?.ics_feed?.enabled !== false && Boolean(icsToken),
    icsFeedUrl: icsToken ? `${appUrl}/api/calendar/ics/${icsToken}` : null,
    providers: { google, microsoft, apple },
  });
}

/**
 * POST /api/calendar/sync
 * Configures Apple/Microsoft/Google 2-way, 1-way (push/pull), or 1-time sync and runs sync actions.
 */
export async function POST(req: Request) {
  const admin = getSupabaseAdmin();
  const { data: { user }, error } = await admin.auth.getUser(getToken(req));
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = syncActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.format() },
      { status: 400 }
    );
  }

  const tenant = await resolveIQueTenant({ id: user.id, email: user.email });
  if (tenant.userRole !== 'Mastermind' && tenant.userRole !== 'Coordinator') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const db = isMongoConfigured() ? await getMongoDb() : null;
  const now = new Date().toISOString();
  const appUrl = resolveAppOrigin(req);

  if (parsed.data.action === 'rotate_ics_token') {
    const newToken = generateRevocableIcsToken();
    if (db) {
      await db.collection('agency_settings').updateOne(
        { owner_id: tenant.ownerId },
        {
          $set: {
            'integrations.ics_feed': { enabled: true, token: newToken, sync_mode: parsed.data.syncMode ?? 'two_way' },
            updated_at: now,
          },
        },
        { upsert: true }
      );
    }
    return NextResponse.json({
      success: true,
      icsFeedUrl: `${appUrl}/api/calendar/ics/${newToken}`,
    });
  }

  if (parsed.data.action === 'configure') {
    const provider = parsed.data.provider;
    if (!provider) {
      return NextResponse.json({ error: 'provider is required for configure action' }, { status: 400 });
    }
    const key = integrationKeyForProvider(provider);
    const existing =
      provider === 'google'
        ? tenant.integrations?.google_calendar
        : provider === 'microsoft'
        ? tenant.integrations?.microsoft_calendar
        : tenant.integrations?.apple_calendar;

    const nextCfg: CalendarProviderConfig = {
      ...(existing ?? {}),
      enabled: parsed.data.enabled ?? true,
      sync_mode: parsed.data.syncMode ?? existing?.sync_mode ?? 'two_way',
      calendar_id: parsed.data.calendarId?.trim() || existing?.calendar_id || 'primary',
      account_label: parsed.data.accountLabel?.trim() || existing?.account_label || '',
      include_tentative: parsed.data.includeTentative ?? existing?.include_tentative ?? true,
      conflict_blocking: parsed.data.conflictBlocking ?? existing?.conflict_blocking ?? true,
      ...(provider === 'apple'
        ? {
            apple_id: parsed.data.appleId?.trim() ?? existing?.apple_id ?? '',
            caldav_url: parsed.data.caldavUrl?.trim() ?? existing?.caldav_url ?? '',
          }
        : {}),
      ...(parsed.data.accessToken?.trim()
        ? { access_token: parsed.data.accessToken.trim() }
        : {}),
      last_synced_at: now,
    };

    let icsToken = tenant.integrations?.ics_feed?.token;
    if (provider === 'apple' && !icsToken) {
      icsToken = generateRevocableIcsToken();
    }

    if (db) {
      await db.collection('agency_settings').updateOne(
        { owner_id: tenant.ownerId },
        {
          $set: {
            owner_id: tenant.ownerId,
            agency_id: tenant.agencyId,
            [`integrations.${key}`]: nextCfg,
            ...(provider === 'apple' && icsToken
              ? { 'integrations.ics_feed': { enabled: true, token: icsToken, sync_mode: nextCfg.sync_mode } }
              : {}),
            updated_at: now,
          },
        },
        { upsert: true }
      );
    }

    return NextResponse.json({
      success: true,
      provider,
      config: serializeProviderStatus(nextCfg),
      icsFeedUrl: icsToken ? `${appUrl}/api/calendar/ics/${icsToken}` : null,
    });
  }

  if (parsed.data.action === 'disconnect') {
    const provider = parsed.data.provider;
    if (!provider) {
      return NextResponse.json({ error: 'provider is required for disconnect action' }, { status: 400 });
    }
    const key = integrationKeyForProvider(provider);
    if (db) {
      await db.collection('agency_settings').updateOne(
        { owner_id: tenant.ownerId },
        {
          $set: {
            [`integrations.${key}.enabled`]: false,
            updated_at: now,
          },
        }
      );
    }
    return NextResponse.json({ success: true, provider, enabled: false });
  }

  if (parsed.data.action === 'check_availability') {
    const date = parsed.data.date;
    if (!date) return NextResponse.json({ error: 'date (YYYY-MM-DD) is required' }, { status: 400 });

    const [googleBusy, msBusy, internalCount] = await Promise.all([
      tenant.integrations?.google_calendar
        ? listGoogleCalendarBusySlots(tenant.integrations.google_calendar, date)
        : Promise.resolve([]),
      tenant.integrations?.microsoft_calendar
        ? listMicrosoftCalendarBusySlots(tenant.integrations.microsoft_calendar, date)
        : Promise.resolve([]),
      db
        ? db.collection('events').countDocuments({
            agency_id: tenant.agencyId,
            date: new RegExp(`^${date}`),
          })
        : Promise.resolve(0),
    ]);

    return NextResponse.json({
      date,
      available: internalCount === 0 && googleBusy.length === 0 && msBusy.length === 0,
      internalEvents: internalCount,
      googleBusy,
      microsoftBusy: msBusy,
    });
  }

  // action === 'sync' (supports two_way, one_way_push, one_way_pull, and one_time)
  const providers = parsed.data.providers ?? ['google', 'microsoft', 'apple'];
  const effectiveMode = parsed.data.syncMode;
  const events = db
    ? await db
        .collection('events')
        .find({
          agency_id: tenant.agencyId,
          date: { $ne: null },
          ...(parsed.data.eventId ? { id: parsed.data.eventId } : {}),
        })
        .limit(20)
        .toArray()
    : [];

  let pushedGoogle = 0;
  let pushedMicrosoft = 0;
  let exportedAppleIcs = 0;
  let pulledBusyChecks = 0;

  const shouldPush = (mode?: CalendarSyncMode) =>
    mode !== 'one_way_pull';
  const shouldPull = (mode?: CalendarSyncMode) =>
    mode === 'two_way' || mode === 'one_way_pull' || mode === 'one_time';

  for (const ev of events) {
    if (!ev.date) continue;
    const item = {
      id: String(ev.id ?? ev._id),
      name: String(ev.name ?? 'upQue Event'),
      date: String(ev.date),
      location: ev.location ? String(ev.location) : null,
    };

    const gMode = effectiveMode ?? tenant.integrations?.google_calendar?.sync_mode ?? 'two_way';
    if (providers.includes('google') && tenant.integrations?.google_calendar?.enabled && shouldPush(gMode)) {
      const r = await pushEventToGoogleCalendar(tenant.integrations.google_calendar, item);
      if (r.ok) pushedGoogle += 1;
    }

    const mMode = effectiveMode ?? tenant.integrations?.microsoft_calendar?.sync_mode ?? 'two_way';
    if (providers.includes('microsoft') && tenant.integrations?.microsoft_calendar?.enabled && shouldPush(mMode)) {
      const r = await pushEventToMicrosoftCalendar(tenant.integrations.microsoft_calendar, item);
      if (r.ok) pushedMicrosoft += 1;
    }

    if (providers.includes('apple') && (tenant.integrations?.apple_calendar?.enabled || effectiveMode === 'one_time')) {
      exportedAppleIcs += 1;
    }
  }

  const todayIso = now.slice(0, 10);
  if (providers.includes('google') && tenant.integrations?.google_calendar?.enabled && shouldPull(effectiveMode ?? tenant.integrations.google_calendar.sync_mode)) {
    const slots = await listGoogleCalendarBusySlots(tenant.integrations.google_calendar, todayIso);
    pulledBusyChecks += slots.length + 1;
  }
  if (providers.includes('microsoft') && tenant.integrations?.microsoft_calendar?.enabled && shouldPull(effectiveMode ?? tenant.integrations.microsoft_calendar.sync_mode)) {
    const slots = await listMicrosoftCalendarBusySlots(tenant.integrations.microsoft_calendar, todayIso);
    pulledBusyChecks += slots.length + 1;
  }

  if (db) {
    const setUpdates: Record<string, unknown> = { updated_at: now };
    for (const p of providers) {
      const key = integrationKeyForProvider(p);
      setUpdates[`integrations.${key}.last_synced_at`] = now;
      if (effectiveMode && effectiveMode !== 'one_time') {
        setUpdates[`integrations.${key}.sync_mode`] = effectiveMode;
      }
    }
    await db.collection('agency_settings').updateOne({ owner_id: tenant.ownerId }, { $set: setUpdates });
  }

  const icsToken = tenant.integrations?.ics_feed?.token;

  return NextResponse.json({
    success: true,
    syncMode: effectiveMode ?? 'configured',
    scannedEvents: events.length,
    pushedGoogle,
    pushedMicrosoft,
    exportedAppleIcs,
    pulledBusyChecks,
    icsFeedUrl: icsToken ? `${appUrl}/api/calendar/ics/${icsToken}` : null,
  });
}
