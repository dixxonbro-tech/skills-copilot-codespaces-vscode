import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { canWriteAgencyResource, isAgencyPlanner, resolveTenantContext, tenantScopeOr } from '@/lib/tenant';
import { z } from 'zod';

const guestSchema = z.object({
  event_id: z.string().uuid(),
  name: z.string().min(1, 'Name is required'),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional().or(z.literal('')),
  status: z.enum(['confirmed', 'pending', 'declined', 'waitlist']).default('pending'),
  plus_one: z.boolean().default(false),
  plus_one_name: z.string().optional().or(z.literal('')),
  meal: z.enum(['standard', 'vegetarian', 'vegan', 'gluten-free', 'kosher']).default('standard'),
  table_number: z.number().int().optional(),
  group_name: z.string().optional().or(z.literal('')),
  notes: z.string().optional().or(z.literal('')),
});

export async function GET(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!isAgencyPlanner(ctx)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const event_id = searchParams.get('event_id');

  const admin = getSupabaseAdmin();
  let query = admin
    .from('event_guests')
    .select('*')
    .or(tenantScopeOr(ctx))
    .order('name', { ascending: true });

  if (event_id) {
    query = query.eq('event_id', event_id);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ guests: data ?? [] });
}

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

  const parsed = guestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('event_guests')
    .insert({ ...parsed.data, owner_id: ctx.ownerId, agency_id: ctx.agencyId })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ guest: data }, { status: 201 });
}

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

  const { id, ...updates } = body;
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  const parsed = guestSchema.partial().safeParse(updates);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('event_guests')
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq('id', id)
    .or(tenantScopeOr(ctx))
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ guest: data });
}

export async function DELETE(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteAgencyResource(ctx)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from('event_guests')
    .delete()
    .eq('id', id)
    .or(tenantScopeOr(ctx));

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
