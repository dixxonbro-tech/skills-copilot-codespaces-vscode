import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { resolveTenantContext } from '@/lib/tenant';

// ── GET /api/calendar ─────────────────────────────────────────────────────────
// Returns events formatted for calendar rendering.
// Accepts optional ?month=YYYY-MM to filter by month.
export async function GET(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const admin = getSupabaseAdmin();
  const { searchParams } = new URL(req.url);
  const month = searchParams.get('month'); // YYYY-MM format

  let start: string | null = null;
  let end: string | null = null;
  if (month) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      return NextResponse.json({ error: 'Invalid month format (expected YYYY-MM)' }, { status: 400 });
    }
    const [year, m] = month.split('-').map(Number);
    start = new Date(year, m - 1, 1).toISOString();
    end = new Date(year, m, 0, 23, 59, 59).toISOString();
  }

  let query = admin
    .from('events')
    .select('id, name, event_type, date, time, location, pipeline_stage, client_name, guest_count')
    .or(`owner_id.eq.${ctx.ownerId},agency_id.eq.${ctx.agencyId}`)
    .not('date', 'is', null)
    .order('date', { ascending: true });

  if (start && end) {
    query = query.gte('date', start).lte('date', end);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Format events for calendar view
  const calendarEvents = (data ?? []).map(e => ({
    id: e.id,
    title: e.name,
    type: e.event_type,
    date: e.date,
    time: e.time,
    location: e.location,
    stage: e.pipeline_stage,
    clientName: e.client_name,
    guestCount: e.guest_count,
  }));

  return NextResponse.json({ events: calendarEvents });
}
