/**
 * GET /api/events/client
 *
 * Returns all events where client_email matches the authenticated user's email.
 * Used exclusively by the /dashboard/client-portal page.
 *
 * Auth: Bearer token (Supabase JWT)
 * Response: { events: DBEvent[] }
 */

import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function GET(req: Request) {
  const token = (req.headers.get('authorization') ?? '').replace('Bearer ', '');
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const admin = getSupabaseAdmin();

  // Validate the token and get the authenticated user
  const { data: { user }, error: authError } = await admin.auth.getUser(token);
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rawEmail = user.email?.trim();
  if (!rawEmail) {
    return NextResponse.json({ error: 'No email associated with this account' }, { status: 400 });
  }
  const clientEmail = rawEmail.toLowerCase();

  // Fetch all events where this user is the client using normalized exact equality
  const { data, error } = await admin
    .from('events')
    .select(`
      id,
      name,
      event_type,
      date,
      time,
      location,
      guest_count,
      pipeline_stage,
      portal_enabled,
      client_name,
      client_email
    `)
    .eq('client_email', clientEmail)
    .order('date', { ascending: true, nullsFirst: false });

  if (error) {
    console.error('[GET /api/events/client]', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ events: data ?? [] });
}
