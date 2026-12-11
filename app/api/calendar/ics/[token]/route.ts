import '@/lib/mongodb';
import { NextResponse, type NextRequest } from 'next/server';
import { getMongoDb, isMongoConfigured } from '@/lib/mongodb';
import { buildICSCalendar } from '@/lib/calendarSync';

/**
 * GET /api/calendar/ics/[token]
 *
 * Public signed/revocable `.ics` subscription feed (`text/calendar`) for Apple iOS Calendar.
 * Token maps cleanly to one tenant's `agency_settings.integrations.ics_feed.token`.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  if (!token || token.length < 12) {
    return NextResponse.json({ error: 'Invalid calendar token' }, { status: 400 });
  }
  if (!isMongoConfigured()) {
    return new NextResponse(buildICSCalendar({ calendarName: 'upQue Events', events: [] }), {
      headers: { 'Content-Type': 'text/calendar; charset=utf-8' },
    });
  }

  const db = await getMongoDb();
  const settings = await db.collection('agency_settings').findOne({
    'integrations.ics_feed.token': token,
    'integrations.ics_feed.enabled': { $ne: false },
  });

  if (!settings) {
    return NextResponse.json({ error: 'Calendar feed not found or revoked' }, { status: 404 });
  }

  const agencyId = String(settings.agency_id ?? '');
  const ownerId = String(settings.owner_id ?? '');
  const filter = agencyId
    ? { $or: [{ agency_id: agencyId }, { owner_id: ownerId, agency_id: { $exists: false } }] }
    : { owner_id: ownerId };

  const events = await db
    .collection('events')
    .find(
      { ...filter, date: { $ne: null } },
      { projection: { id: 1, name: 1, date: 1, location: 1, pipeline_stage: 1, event_type: 1, updated_at: 1 } }
    )
    .sort({ date: 1 })
    .limit(200)
    .toArray();

  const agencyName =
    settings.voice_config && typeof settings.voice_config === 'object' && 'agencyName' in settings.voice_config
      ? String((settings.voice_config as { agencyName?: string }).agencyName || 'upQue Events')
      : 'upQue Events';

  const ics = buildICSCalendar({
    calendarName: `${agencyName} — upQue`,
    events: events.map((e) => ({
      id: String(e.id ?? e._id),
      name: String(e.name ?? 'Event'),
      date: e.date ? String(e.date) : null,
      location: e.location ? String(e.location) : null,
      pipeline_stage: e.pipeline_stage ? String(e.pipeline_stage) : null,
      event_type: e.event_type ? String(e.event_type) : null,
      updated_at: e.updated_at ? String(e.updated_at) : null,
    })),
  });

  return new NextResponse(ics, {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="upque-calendar.ics"',
      'Cache-Control': 'private, max-age=300',
    },
  });
}
