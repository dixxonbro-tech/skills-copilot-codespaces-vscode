import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { resolveTenantContext } from '@/lib/tenant';
import { z } from 'zod';

const setlistSchema = z.object({
  event_id: z.string().uuid(),
  name: z.string().min(1, 'Name is required'),
  genre: z.string().optional().nullable(),
  duration_minutes: z.number().optional().nullable(),
  notes: z.string().optional().nullable(),
});

const setlistPatchSchema = setlistSchema
  .omit({ event_id: true })
  .partial()
  .extend({ id: z.string().min(1) })
  .strict();

function canAccessDjBooth(role: string, isOwner: boolean): boolean {
  return isOwner || role === 'Mastermind' || role === 'Coordinator' || role === 'DJ';
}

export async function GET(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canAccessDjBooth(ctx.role, ctx.isOwner)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const event_id = searchParams.get('event_id');
  if (!event_id) return NextResponse.json({ error: 'Missing event_id' }, { status: 400 });

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('dj_setlists')
    .select('*')
    .eq('event_id', event_id)
    .or(`owner_id.eq.${ctx.ownerId},agency_id.eq.${ctx.agencyId}`)
    .order('created_at', { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ setlists: data ?? [] });
}

export async function POST(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canAccessDjBooth(ctx.role, ctx.isOwner)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = setlistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('dj_setlists')
    .insert({ ...parsed.data, owner_id: ctx.ownerId, agency_id: ctx.agencyId })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ setlist: data }, { status: 201 });
}

export async function PATCH(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canAccessDjBooth(ctx.role, ctx.isOwner)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = setlistPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const { id, ...updates } = parsed.data;

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('dj_setlists')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .or(`owner_id.eq.${ctx.ownerId},agency_id.eq.${ctx.agencyId}`)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ setlist: data });
}
