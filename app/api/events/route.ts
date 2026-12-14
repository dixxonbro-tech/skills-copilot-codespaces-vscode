import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import {
  canWriteAgencyResource,
  isAgencyPlanner,
  resolveTenantContext,
  tenantScopeOr,
} from '@/lib/tenant';
import { z } from 'zod';

const eventSchema = z.object({
  name: z.string().min(1, "Name is required").max(255),
  event_type: z.string().optional(),
  date: z.string().optional().nullable(),
  time: z.string().optional().nullable(),
  location: z.string().optional().nullable(),
  guest_count: z.number().int().min(0).optional(),
  notes: z.string().optional().nullable(),
  client_name: z.string().optional().nullable(),
  client_email: z.string().email().optional().nullable().or(z.literal('')),
  client_phone: z.string().optional().nullable(),
  client_avatar: z.string().url().optional().nullable().or(z.literal('')),
  budget: z.number().min(0).optional(),
  deposit_amount: z.number().min(0).optional(),
  deposit_status: z.enum(['pending', 'confirmed', 'failed']).optional(),
  stripe_session_id: z.string().optional().nullable(),
  stripe_payment_intent: z.string().optional().nullable(),
  pipeline_stage: z.enum(['prospect', 'engaged', 'active', 'day_of', 'completed']).optional(),
  progress: z.number().int().min(0).max(100).optional(),
  portal_created: z.boolean().optional(),
  portal_enabled: z.boolean().optional(),

  vendors_assigned: z.boolean().optional(),
  welcome_kit_sent: z.boolean().optional(),
  coordinator_name: z.string().optional().nullable(),
  coordinator_email: z.string().email().optional().nullable().or(z.literal('')),
}).strict();

const eventUpdateSchema = eventSchema.partial().extend({
  id: z.string().uuid(),
});

// ── GET /api/events ───────────────────────────────────────────────────────────
export async function GET(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!isAgencyPlanner(ctx)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const admin = getSupabaseAdmin();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');

  if (id) {
    const { data, error } = await admin
      .from('events').select('*').eq('id', id).or(tenantScopeOr(ctx)).single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ event: data });
  }

  const { data, error } = await admin
    .from('events')
    .select('*')
    .or(tenantScopeOr(ctx))
    .order('date', { ascending: true, nullsFirst: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ events: data ?? [] });
}

// ── POST /api/events ──────────────────────────────────────────────────────────
export async function POST(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteAgencyResource(ctx)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const normalizedClientEmail = parsed.data.client_email
    ? parsed.data.client_email.trim().toLowerCase()
    : parsed.data.client_email;

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('events')
    .insert({
      ...parsed.data,
      client_email: normalizedClientEmail,
      owner_id: ctx.ownerId,
      agency_id: ctx.agencyId,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ event: data }, { status: 201 });
}

// ── PATCH /api/events ─────────────────────────────────────────────────────────
export async function PATCH(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteAgencyResource(ctx)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = eventUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const { id, ...updates } = parsed.data;
  if (typeof updates.client_email === 'string') {
    updates.client_email = updates.client_email.trim().toLowerCase();
  }

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('events')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .or(tenantScopeOr(ctx))
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ event: data });
}

// ── DELETE /api/events ────────────────────────────────────────────────────────
export async function DELETE(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteAgencyResource(ctx)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from('events')
    .delete()
    .eq('id', id)
    .or(tenantScopeOr(ctx));

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
