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

const syncActionSchema = z
  .object({
    action: z.enum(['sync', 'check_availability', 'rotate_ics_token']),
    providers: z.array(z.enum(['google', 'microsoft'])).optional(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    eventId: z.string().min(1).max(120).optional(),
  })
  .strict();

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

/**
 * GET /api/calendar/sync
 * Returns Google Calendar, Microsoft Graph, and revocable Apple `.ics` feed status.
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
          'integrations.ics_feed': { enabled: true, token: icsToken },
          updated_at: new Date().toISOString(),
        },
      },
      { upsert: true }
    );
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://upque.app';
  return NextResponse.json({
    googleEnabled: Boolean(tenant.integrations?.google_calendar?.enabled),
    microsoftEnabled: Boolean(tenant.integrations?.microsoft_calendar?.enabled),
    icsEnabled: tenant.integrations?.ics_feed?.enabled !== false && Boolean(icsToken),
    icsFeedUrl: icsToken ? `${appUrl}/api/calendar/ics/${icsToken}` : null,
  });
}

/**
 * POST /api/calendar/sync
 * Pushes events to Google/Microsoft calendars, checks live availability, or rotates ICS feed token.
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

  if (parsed.data.action === 'rotate_ics_token') {
    const newToken = generateRevocableIcsToken();
    if (db) {
      await db.collection('agency_settings').updateOne(
        { owner_id: tenant.ownerId },
        {
          $set: {
            'integrations.ics_feed': { enabled: true, token: newToken },
            updated_at: new Date().toISOString(),
          },
        },
        { upsert: true }
      );
    }
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://upque.app';
    return NextResponse.json({
      success: true,
      icsFeedUrl: `${appUrl}/api/calendar/ics/${newToken}`,
    });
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

  // action === 'sync'
  const providers = parsed.data.providers ?? ['google', 'microsoft'];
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

  for (const ev of events) {
    if (!ev.date) continue;
    const item = {
      id: String(ev.id ?? ev._id),
      name: String(ev.name ?? 'upQue Event'),
      date: String(ev.date),
      location: ev.location ? String(ev.location) : null,
    };
    if (providers.includes('google') && tenant.integrations?.google_calendar?.enabled) {
      const r = await pushEventToGoogleCalendar(tenant.integrations.google_calendar, item);
      if (r.ok) pushedGoogle += 1;
    }
    if (providers.includes('microsoft') && tenant.integrations?.microsoft_calendar?.enabled) {
      const r = await pushEventToMicrosoftCalendar(tenant.integrations.microsoft_calendar, item);
      if (r.ok) pushedMicrosoft += 1;
    }
  }

  return NextResponse.json({
    success: true,
    scannedEvents: events.length,
    pushedGoogle,
    pushedMicrosoft,
  });
}
