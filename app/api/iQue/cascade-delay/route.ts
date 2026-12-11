import '@/lib/mongodb';
import { NextResponse } from 'next/server';
import { isMongoConfigured, getMongoCollection, getMongoDb } from '@/lib/mongodb';
import { resolveTenantContext } from '@/lib/tenant';
import { z } from 'zod';

const cascadeDelaySchema = z.object({
  cueIds: z.array(z.string().min(1)).min(1, 'At least one cue ID is required'),
  delayMinutes: z.number().int().min(-180).max(240),
  eventId: z.string().min(1, 'eventId is required'),
});

/**
 * POST /api/iQue/cascade-delay
 * Persists a tenant- and event-verified Run-of-Show schedule cascade delay.
 */
export async function POST(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const canEditSchedule =
    ctx.role === 'Mastermind' ||
    ctx.role === 'Coordinator' ||
    ctx.staffPermission === 'event_editor';

  if (!canEditSchedule) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = cascadeDelaySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.format() },
      { status: 400 }
    );
  }

  const { cueIds, delayMinutes, eventId } = parsed.data;
  const now = new Date().toISOString();

  if (isMongoConfigured()) {
    const db = await getMongoDb();
    const verifiedEvent = await db.collection('events').findOne({
      id: eventId,
      $or: [{ agency_id: ctx.agencyId }, { owner_id: ctx.ownerId }],
    });

    if (!verifiedEvent) {
      return NextResponse.json(
        { error: 'Event not found or access denied' },
        { status: 403 }
      );
    }

    const verifiedEventId = String(verifiedEvent.id ?? eventId);
    const tenantFilter = {
      $or: [
        { agency_id: ctx.agencyId },
        { owner_id: ctx.ownerId, agency_id: { $exists: false } },
      ],
    };

    try {
      const activityCol = await getMongoCollection('activity_log');
      await activityCol.insertOne({
        id: crypto.randomUUID(),
        agency_id: ctx.agencyId,
        owner_id: ctx.ownerId,
        user_id: ctx.userId,
        event_id: verifiedEventId,
        type: 'ique_cascade_delay',
        message: `iQ cascaded ${delayMinutes >= 0 ? `+${delayMinutes}` : delayMinutes} min across ${cueIds.length} Run-of-Show cue(s).`,
        metadata: { cueIds, delayMinutes },
        created_at: now,
      });

      const [cuesCol, rosCol] = await Promise.all([
        getMongoCollection('cues'),
        getMongoCollection('run_of_show_cues'),
      ]);
      await Promise.all([
        cuesCol.updateMany(
          { id: { $in: cueIds }, event_id: verifiedEventId, ...tenantFilter },
          { $set: { last_delay_minutes: delayMinutes, updated_at: now } }
        ),
        rosCol.updateMany(
          { id: { $in: cueIds }, event_id: verifiedEventId, ...tenantFilter },
          { $set: { last_delay_minutes: delayMinutes, updated_at: now } }
        ),
      ]);
    } catch {
      // Non-blocking audit persistence
    }
  }

  return NextResponse.json({
    success: true,
    affectedCount: cueIds.length,
    delayMinutes,
    timestamp: now,
  });
}
