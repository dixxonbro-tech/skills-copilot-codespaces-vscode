import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { resolveTenantContext } from '@/lib/tenant';
import { z } from 'zod';

const trackSchema = z.object({
  setlist_id: z.string().uuid(),
  title: z.string().min(1, 'Title is required'),
  artist: z.string().optional().nullable(),
  bpm: z.number().optional().nullable(),
  key: z.string().optional().nullable(),
  duration_seconds: z.number().optional().nullable(),
  sort_order: z.number().default(0),
  is_requested: z.boolean().default(false),
  requested_by: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

const trackPatchSchema = trackSchema
  .omit({ setlist_id: true })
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
  const setlist_id = searchParams.get('setlist_id');
  if (!setlist_id) return NextResponse.json({ error: 'Missing setlist_id' }, { status: 400 });

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('dj_tracks')
    .select('*')
    .eq('setlist_id', setlist_id)
    .or(`owner_id.eq.${ctx.ownerId},agency_id.eq.${ctx.agencyId}`)
    .order('sort_order', { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ tracks: data ?? [] });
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

  const parsed = trackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('dj_tracks')
    .insert({ ...parsed.data, owner_id: ctx.ownerId, agency_id: ctx.agencyId })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ track: data }, { status: 201 });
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

  const parsed = trackPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const { id, ...updates } = parsed.data;

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('dj_tracks')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .or(`owner_id.eq.${ctx.ownerId},agency_id.eq.${ctx.agencyId}`)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ track: data });
}

export async function DELETE(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canAccessDjBooth(ctx.role, ctx.isOwner)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from('dj_tracks')
    .delete()
    .eq('id', id)
    .or(`owner_id.eq.${ctx.ownerId},agency_id.eq.${ctx.agencyId}`);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
