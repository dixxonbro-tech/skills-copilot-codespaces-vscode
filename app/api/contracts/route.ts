import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { canWriteAgencyResource, isAgencyPlanner, resolveTenantContext, tenantScopeOr } from '@/lib/tenant';
import { z } from 'zod';

const contractSchema = z.object({
  title: z.string().min(1, "Title is required").max(255),
  event_id: z.string().uuid().optional().nullable(),
  document_id: z.string().uuid().optional().nullable(),
  client_name: z.string().optional().nullable(),
  client_email: z.string().email().optional().nullable().or(z.literal('')),
  status: z.enum(['draft', 'sent', 'viewed', 'signed', 'expired', 'cancelled']).optional(),
  total_value: z.number().min(0).optional(),
  deposit_required: z.number().min(0).optional(),
  terms: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  expires_at: z.string().optional().nullable(),
}).strict();

const contractUpdateSchema = contractSchema.partial().extend({
  id: z.string().uuid(),
});

// ── GET /api/contracts ────────────────────────────────────────────────────────
export async function GET(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!isAgencyPlanner(ctx)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin = getSupabaseAdmin();
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');
  const eventId = searchParams.get('event_id');

  let query = admin
    .from('contracts')
    .select('*')
    .or(tenantScopeOr(ctx))
    .order('created_at', { ascending: false });

  if (status) query = query.eq('status', status);
  if (eventId) query = query.eq('event_id', eventId);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ contracts: data ?? [] });
}

// ── POST /api/contracts ───────────────────────────────────────────────────────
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

  const parsed = contractSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('contracts')
    .insert({ ...parsed.data, owner_id: ctx.ownerId, agency_id: ctx.agencyId })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ contract: data }, { status: 201 });
}

// ── PATCH /api/contracts ──────────────────────────────────────────────────────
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

  const parsed = contractUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const { id, ...updates } = parsed.data;

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('contracts')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .or(tenantScopeOr(ctx))
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ contract: data });
}

// ── DELETE /api/contracts?id=xxx ──────────────────────────────────────────────
export async function DELETE(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteAgencyResource(ctx)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from('contracts')
    .delete()
    .eq('id', id)
    .or(tenantScopeOr(ctx));

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
