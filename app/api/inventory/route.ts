import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { canWriteAgencyResource, isAgencyPlanner, resolveTenantContext, tenantScopeOr } from '@/lib/tenant';
import { z } from 'zod';

const inventorySchema = z.object({
  name: z.string().min(1).max(255),
  category: z.enum(['decor', 'lighting', 'audio', 'furniture', 'linens', 'tableware', 'floral', 'signage', 'general']),
  sku: z.string().optional().nullable(),
  quantity: z.number().min(0).optional(),
  available_qty: z.number().min(0).optional(),
  unit_cost: z.number().min(0).optional(),
  condition: z.enum(['new', 'good', 'fair', 'worn', 'damaged']).optional(),
  location: z.string().optional().nullable(),
  image_url: z.string().url().optional().nullable().or(z.literal('')),
  notes: z.string().optional().nullable(),
  low_stock_threshold: z.number().min(0).optional(),
}).strict();

const inventoryUpdateSchema = inventorySchema.partial().extend({
  id: z.string().uuid(),
});

// ── GET /api/inventory ────────────────────────────────────────────────────────
export async function GET(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!isAgencyPlanner(ctx)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin = getSupabaseAdmin();
  const { searchParams } = new URL(req.url);
  const category = searchParams.get('category');

  let query = admin
    .from('inventory_items')
    .select('*')
    .or(tenantScopeOr(ctx))
    .order('name', { ascending: true });

  if (category) query = query.eq('category', category);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ items: data ?? [] });
}

// ── POST /api/inventory ───────────────────────────────────────────────────────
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

  const parsed = inventorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('inventory_items')
    .insert({ ...parsed.data, owner_id: ctx.ownerId, agency_id: ctx.agencyId })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ item: data }, { status: 201 });
}

// ── PATCH /api/inventory ──────────────────────────────────────────────────────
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

  const parsed = inventoryUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const { id, ...updates } = parsed.data;

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('inventory_items')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .or(tenantScopeOr(ctx))
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ item: data });
}

// ── DELETE /api/inventory?id=xxx ──────────────────────────────────────────────
export async function DELETE(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteAgencyResource(ctx)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from('inventory_items')
    .delete()
    .eq('id', id)
    .or(tenantScopeOr(ctx));

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
