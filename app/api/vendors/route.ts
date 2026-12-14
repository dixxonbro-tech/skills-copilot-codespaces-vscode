import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { canWriteAgencyResource, isAgencyPlanner, resolveTenantContext, tenantScopeOr } from '@/lib/tenant';
import { z } from 'zod';
import { requireFeature } from '@/lib/entitlements';

/**
 * A payout split is only meaningful under A1. Vendor management itself is in
 * both plans, so we gate the single field rather than the whole resource.
 */
function setsVendorSplit(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.trim() !== '';
}

const vendorSchema = z.object({
  name: z.string().min(1, "Name is required").max(255),
  category: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal('')),
  phone: z.string().optional().nullable(),
  website: z.string().url().optional().nullable().or(z.literal('')),
  status: z.enum(['active', 'inactive', 'pending']).optional(),
  notes: z.string().optional().nullable(),
  rating: z.number().min(0).max(5).optional().nullable(),
  tier: z.enum(['Preferred', 'Verified', 'Staff', 'Pending', 'Archived']).optional(),
  location: z.string().optional().nullable().or(z.literal('')),
  vendor_split: z.string().optional().nullable().or(z.literal('')),
  contract_status: z.enum(['signed', 'sent', 'viewed', 'expired', 'none']).optional(),
}).strict();

const vendorUpdateSchema = vendorSchema.partial().extend({
  id: z.string().uuid(),
});

// ── GET /api/vendors ──────────────────────────────────────────────────────────
export async function GET(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!isAgencyPlanner(ctx)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin = getSupabaseAdmin();
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');

  let query = admin
    .from('vendors')
    .select('*')
    .or(tenantScopeOr(ctx))
    .order('name', { ascending: true });

  if (status) query = query.eq('status', status);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ vendors: data ?? [] });
}

// ── POST /api/vendors ─────────────────────────────────────────────────────────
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

  const parsed = vendorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const admin = getSupabaseAdmin();

  if (setsVendorSplit(parsed.data.vendor_split)) {
    const denied = await requireFeature(admin, ctx.ownerId, 'vendor_payout_splits');
    if (denied) return denied;
  }

  const { data, error } = await admin
    .from('vendors')
    .insert({ ...parsed.data, owner_id: ctx.ownerId, agency_id: ctx.agencyId })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ vendor: data }, { status: 201 });
}

// ── PATCH /api/vendors ────────────────────────────────────────────────────────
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

  const parsed = vendorUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const { id, ...updates } = parsed.data;

  const admin = getSupabaseAdmin();

  if (setsVendorSplit(updates.vendor_split)) {
    const denied = await requireFeature(admin, ctx.ownerId, 'vendor_payout_splits');
    if (denied) return denied;
  }

  const { data, error } = await admin
    .from('vendors')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .or(tenantScopeOr(ctx))
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ vendor: data });
}

// ── DELETE /api/vendors?id=xxx ────────────────────────────────────────────────
export async function DELETE(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteAgencyResource(ctx)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from('vendors')
    .delete()
    .eq('id', id)
    .or(tenantScopeOr(ctx));

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
