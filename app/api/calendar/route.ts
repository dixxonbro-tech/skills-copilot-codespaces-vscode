import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

async function getUser(req: Request) {
  const admin = getSupabaseAdmin();
  const { data: { user }, error } = await admin.auth.getUser(getToken(req));
  if (error || !user) return null;
  return user;
}

// ── GET /api/calendar ─────────────────────────────────────────────────────────
// Returns events formatted for calendar rendering.
// Accepts optional ?month=YYYY-MM to filter by month.
export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const admin = getSupabaseAdmin();
  const { searchParams } = new URL(req.url);
  const month = searchParams.get('month'); // YYYY-MM format

  let query = admin
    .from('events')
    .select('id, name, event_type, date, time, location, pipeline_stage, client_name, guest_count')
    .eq('owner_id', user.id)
    .not('date', 'is', null)
    .order('date', { ascending: true });

  // Filter by month if provided
  if (month) {
    const [year, m] = month.split('-').map(Number);
    const start = new Date(year, m - 1, 1).toISOString();
    const end = new Date(year, m, 0, 23, 59, 59).toISOString();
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
