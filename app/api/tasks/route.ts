import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { canWriteAgencyResource, isAgencyPlanner, resolveTenantContext, tenantScopeOr } from '@/lib/tenant';
import { z } from 'zod';

const taskSchema = z.object({
  title: z.string().min(1, "Title is required").max(255),
  status: z.string().min(1).max(50),
  priority: z.enum(['low', 'medium', 'high']),
  is_ai_generated: z.boolean().optional(),
  description: z.string().optional().nullable(),
  event_id: z.string().uuid().optional().nullable(),
  due_date: z.string().optional().nullable(),
}).strict();

const taskUpdateSchema = taskSchema.partial().extend({
  id: z.string().uuid(),
});

const taskPostSchema = z.union([taskSchema, z.array(taskSchema)]);

// ── GET /api/tasks?event_id=xxx ───────────────────────────────────────────────
export async function GET(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const admin = getSupabaseAdmin();
  const { searchParams } = new URL(req.url);
  const eventId = searchParams.get('event_id');

  let query = admin
    .from('event_tasks')
    .select('*')
    .or(isAgencyPlanner(ctx) ? tenantScopeOr(ctx) : `user_id.eq.${ctx.userId}`)
    .order('created_at', { ascending: true });

  if (eventId) query = query.eq('event_id', eventId);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ tasks: data ?? [] });
}

// ── POST /api/tasks ───────────────────────────────────────────────────────────
export async function POST(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteAgencyResource(ctx)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = taskPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const admin = getSupabaseAdmin();

  const stamp = (t: object) => ({
    ...t,
    user_id: ctx.userId,
    owner_id: ctx.ownerId,
    agency_id: ctx.agencyId,
  });

  const payload = Array.isArray(parsed.data) ? parsed.data.map(stamp) : stamp(parsed.data);

  const { data, error } = await admin
    .from('event_tasks')
    .insert(payload)
    .select();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ tasks: data }, { status: 201 });
}

// ── PATCH /api/tasks ──────────────────────────────────────────────────────────
export async function PATCH(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteAgencyResource(ctx)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = taskUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const { id, ...updates } = parsed.data;

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('event_tasks')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .or(tenantScopeOr(ctx))
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ task: data });
}

// ── DELETE /api/tasks?id=xxx ──────────────────────────────────────────────────
export async function DELETE(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteAgencyResource(ctx)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from('event_tasks')
    .delete()
    .eq('id', id)
    .or(tenantScopeOr(ctx));

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
