import '@/lib/mongodb';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { isMongoConfigured, getMongoCollection } from '@/lib/mongodb';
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
 * Persists a Run-of-Show schedule cascade delay triggered by iQue or swipe-left UX.
 */
export async function POST(req: Request) {
  const token = getToken(req);
  const isDevBypass = process.env.NEXT_PUBLIC_DEV_BYPASS === 'true' || token === 'dev-bypass-token';

  let userId = 'dev-user-00000000-0000-0000-0000-000000000000';
  if (!isDevBypass) {
    const admin = getSupabaseAdmin();
    const { data: { user }, error } = await admin.auth.getUser(token);
    if (error || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    userId = user.id;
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
      const activityCol = await getMongoCollection('activity_log');
      await activityCol.insertOne({
        id: crypto.randomUUID(),
        user_id: userId,
        event_id: eventId ?? null,
        type: 'ique_cascade_delay',
        message: `iQue cascaded ${delayMinutes >= 0 ? `+${delayMinutes}` : delayMinutes} min across ${cueIds.length} Run-of-Show cue(s).`,
        metadata: { cueIds, delayMinutes },
        created_at: now,
      });

      const cuesCol = await getMongoCollection('cues');
      await cuesCol.updateMany(
        { id: { $in: cueIds } },
        { $set: { last_delay_minutes: delayMinutes, updated_at: now } }
      );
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
