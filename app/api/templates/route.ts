import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { resolveTenantContext } from '@/lib/tenant';
import { z } from 'zod';

const templateSchema = z.object({
  name: z.string().min(1, "Name is required").max(255),
  description: z.string().optional().nullable(),
  event_type: z.string().optional().nullable(),
  category: z.enum(['wedding', 'corporate', 'social', 'concert', 'custom']).optional(),
  is_premium: z.boolean().optional(),
  is_public: z.boolean().optional(),
  thumbnail_url: z.string().url().optional().nullable().or(z.literal('')),
  config: z.record(z.string(), z.any()).optional().nullable(),
  source: z.enum(['custom', 'upque', 'community', 'import']).optional(),
}).strict();

const templateUpdateSchema = templateSchema.partial().extend({
  id: z.string().min(1),
});

function isPlanner(role: string, isOwner: boolean): boolean {
  return isOwner || role === 'Mastermind' || role === 'Coordinator';
}

// ── GET /api/templates ────────────────────────────────────────────────────────
export async function GET(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const admin = getSupabaseAdmin();
  const { searchParams } = new URL(req.url);
  const category = searchParams.get('category');

  let query = admin
    .from('templates')
    .select('*')
    .or(`owner_id.eq.${ctx.ownerId},agency_id.eq.${ctx.agencyId},is_public.eq.true`)
    .order('usage_count', { ascending: false });

  if (category) query = query.eq('category', category);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ templates: data ?? [] });
}

// ── POST /api/templates ───────────────────────────────────────────────────────
export async function POST(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!isPlanner(ctx.role, ctx.isOwner)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = templateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const admin = getSupabaseAdmin();

  const { data, error } = await admin
    .from('templates')
    .insert({ ...parsed.data, owner_id: ctx.ownerId, agency_id: ctx.agencyId })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ template: data }, { status: 201 });
}

// ── PATCH /api/templates ──────────────────────────────────────────────────────
export async function PATCH(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!isPlanner(ctx.role, ctx.isOwner)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = templateUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const { id, ...updates } = parsed.data;

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('templates')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .or(`owner_id.eq.${ctx.ownerId},agency_id.eq.${ctx.agencyId}`)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ template: data });
}

// ── DELETE /api/templates?id=xxx ──────────────────────────────────────────────
export async function DELETE(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!isPlanner(ctx.role, ctx.isOwner)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from('templates')
    .delete()
    .eq('id', id)
    .or(`owner_id.eq.${ctx.ownerId},agency_id.eq.${ctx.agencyId}`);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
