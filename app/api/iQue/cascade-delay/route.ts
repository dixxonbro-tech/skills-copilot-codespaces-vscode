import '@/lib/mongodb';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { isMongoConfigured, getMongoCollection, resolveIQueTenant } from '@/lib/mongodb';
import { z } from 'zod';

const cascadeDelaySchema = z.object({
  cueIds: z.array(z.string().min(1)).min(1, 'At least one cue ID is required'),
  delayMinutes: z.number().int().min(-180).max(240),
  eventId: z.string().optional(),
});

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

/**
 * POST /api/iQue/cascade-delay
 * Persists a tenant-scoped Run-of-Show schedule cascade delay triggered by iQ or swipe-left UX.
 */
export async function POST(req: Request) {
  const token = getToken(req);
  const isDevBypass = process.env.NEXT_PUBLIC_DEV_BYPASS === 'true';

  let caller: { id: string; email?: string | null } = {
    id: 'dev-user-00000000-0000-0000-0000-000000000000',
    email: 'planner-dev@upque.app',
  };

  if (!isDevBypass) {
    const admin = getSupabaseAdmin();
    const { data: { user }, error } = await admin.auth.getUser(token);
    if (error || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    caller = user;
  }

  const tenant = await resolveIQueTenant(caller);
  const canEditSchedule =
    tenant.userRole === 'Mastermind' ||
    tenant.userRole === 'Coordinator' ||
    tenant.staffPermission === 'event_editor';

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
    try {
      const tenantScope = { $or: [{ agency_id: tenant.agencyId }, { owner_id: tenant.ownerId }] };
      const activityCol = await getMongoCollection('activity_log');
      await activityCol.insertOne({
        id: crypto.randomUUID(),
        agency_id: tenant.agencyId,
        owner_id: tenant.ownerId,
        user_id: caller.id,
        event_id: eventId ?? null,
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
          { id: { $in: cueIds }, ...tenantScope },
          { $set: { last_delay_minutes: delayMinutes, updated_at: now } }
        ),
        rosCol.updateMany(
          { id: { $in: cueIds }, ...tenantScope },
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
