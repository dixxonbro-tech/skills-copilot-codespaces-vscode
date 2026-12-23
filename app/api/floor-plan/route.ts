import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getMongoDb, isMongoConfigured } from '@/lib/mongodb';
import { canWriteAgencyResource, isAgencyPlanner, resolveTenantContext } from '@/lib/tenant';

const floorTableSchema = z.object({
  id: z.string().min(1).max(120),
  name: z.string().min(1).max(120),
  shape: z.enum(['round', 'rectangle', 'cocktail', 'sweetheart', 'lounge']),
  seats: z.number().int().min(1).max(40),
  x: z.number().finite().min(0).max(100),
  y: z.number().finite().min(0).max(100),
  width: z.number().finite().min(3).max(40).optional(),
  height: z.number().finite().min(3).max(40).optional(),
  guests: z.array(z.string().max(120)).max(40),
  rotation: z.number().finite().min(-180).max(180).default(0),
  color: z.string().max(40).optional(),
  notes: z.string().max(500).optional(),
});

const floorElementSchema = z.object({
  id: z.string().min(1).max(120),
  type: z.enum(['stage', 'dancefloor', 'bar', 'entrance', 'dj-booth', 'photo-booth', 'buffet', 'lounge', 'av']),
  label: z.string().min(1).max(120),
  x: z.number().finite().min(0).max(100),
  y: z.number().finite().min(0).max(100),
  width: z.number().finite().min(2).max(90),
  height: z.number().finite().min(2).max(90),
  rotation: z.number().finite().min(-180).max(180).optional(),
  color: z.string().max(40).optional(),
});

const floorPlanSchema = z.object({
  eventId: z.string().min(1).max(120),
  roomName: z.string().max(120).optional(),
  roomTheme: z.enum(['obsidian', 'blueprint', 'ivory']).optional(),
  roomWidthFt: z.number().finite().min(10).max(500).optional(),
  roomLengthFt: z.number().finite().min(10).max(500).optional(),
  snapToGrid: z.boolean().optional(),
  tables: z.array(floorTableSchema).max(200),
  elements: z.array(floorElementSchema).max(100),
});

export async function GET(req: NextRequest) {
  const eventId = req.nextUrl.searchParams.get('eventId')?.trim();
  const ctx = await resolveTenantContext(req, eventId);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const allowedRole =
    isAgencyPlanner(ctx) || ctx.role === 'DJ' || ctx.role === 'Client';
  if (!allowedRole) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  if (!eventId) {
    return NextResponse.json({ error: 'eventId query parameter is required' }, { status: 400 });
  }

  if (!isMongoConfigured()) {
    return NextResponse.json({ floorPlan: null, guests: [] });
  }

  try {
    const db = await getMongoDb();
    const ev = await db.collection('events').findOne({ id: eventId });
    if (!ev) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    const sameAgency = ev.agency_id === ctx.agencyId || ev.owner_id === ctx.ownerId;
    const isAssignedClient =
      ctx.role === 'Client' &&
      Boolean(ctx.userEmail) &&
      String(ev.client_email ?? '').toLowerCase() === ctx.userEmail?.toLowerCase();

    if (!sameAgency && !isAssignedClient) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const [floorPlan, guests] = await Promise.all([
      db.collection('floor_plans').findOne({ event_id: eventId }),
      db
        .collection('event_guests')
        .find({ event_id: eventId })
        .limit(500)
        .toArray(),
    ]);

    return NextResponse.json({
      event: {
        id: ev.id,
        name: ev.name,
        location: ev.location ?? 'TBD',
        guest_count: Number(ev.guest_count ?? 150),
      },
      floorPlan: floorPlan ?? null,
      guests: guests.map((g) => ({
        id: String(g.id ?? g._id ?? ''),
        name: String(g.name ?? ''),
        status: String(g.status ?? 'pending'),
        meal: String(g.meal ?? 'standard'),
        plusOne: Boolean(g.plus_one),
        plusOneName: g.plus_one_name ? String(g.plus_one_name) : '',
        tableNumber: typeof g.table_number === 'number' ? g.table_number : null,
        group: String(g.group_name ?? ''),
      })),
    });
  } catch (err) {
    console.error('[GET /api/floor-plan]', err);
    return NextResponse.json({ error: 'Failed to load floor plan' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = floorPlanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.format() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const ctx = await resolveTenantContext(req, data.eventId);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteAgencyResource(ctx)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  if (!isMongoConfigured()) {
    return NextResponse.json({ ok: true, localOnly: true });
  }

  try {
    const db = await getMongoDb();
    const ev = await db.collection('events').findOne({
      id: data.eventId,
      $or: [{ agency_id: ctx.agencyId }, { owner_id: ctx.ownerId }],
    });
    if (!ev) {
      return NextResponse.json({ error: 'Event not found for this agency' }, { status: 404 });
    }

    const now = new Date().toISOString();
    await db.collection('floor_plans').updateOne(
      { event_id: data.eventId },
      {
        $set: {
          room_name: data.roomName ?? 'Main Event Space',
          room_theme: data.roomTheme ?? 'obsidian',
          room_width_ft: data.roomWidthFt ?? 80,
          room_length_ft: data.roomLengthFt ?? 60,
          snap_to_grid: data.snapToGrid ?? true,
          tables: data.tables,
          elements: data.elements,
          updated_at: now,
          updated_by: ctx.userId,
        },
        $setOnInsert: {
          id: crypto.randomUUID(),
          event_id: data.eventId,
          agency_id: String(ev.agency_id ?? ctx.agencyId),
          owner_id: String(ev.owner_id ?? ctx.ownerId),
          created_at: now,
        },
      },
      { upsert: true }
    );

    const saved = await db.collection('floor_plans').findOne({ event_id: data.eventId });
    return NextResponse.json({ ok: true, floorPlan: saved });
  } catch (err) {
    console.error('[PUT /api/floor-plan]', err);
    return NextResponse.json({ error: 'Failed to save floor plan' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  return PUT(req);
}
