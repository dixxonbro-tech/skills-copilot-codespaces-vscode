import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import {
  canWriteAgencyResource,
  isAgencyPlanner,
  resolveTenantContext,
  tenantScopeOr,
} from '@/lib/tenant';
import { z } from 'zod';
import {
  getEntitlementsForOwner,
  checkEventStaffCapacity,
  featureDenialResponse,
} from '@/lib/entitlements';

const staffSchema = z.object({
  name: z.string().min(1, "Name is required").max(255),
  role: z.enum(['Coordinator', 'DJ', 'EventStaff', 'Assistant', 'Intern', 'Freelancer']),
  email: z.string().email().optional().nullable().or(z.literal('')),
  phone: z.string().optional().nullable(),
  status: z.enum(['active', 'inactive', 'on_leave']).optional(),
  hourly_rate: z.number().min(0).optional().nullable(),
  specialty: z.string().optional().nullable(),
  avatar_url: z.string().url().optional().nullable().or(z.literal('')),
  notes: z.string().optional().nullable(),
  hire_date: z.string().optional().nullable(),
  profile_id: z.string().uuid().optional().nullable(),
  permission: z.enum(['event_editor', 'assistant', 'view_only']).optional(),
  active: z.boolean().optional(),
  color: z.string().optional().nullable(),
  initials: z.string().optional().nullable(),
}).strict();

const staffUpdateSchema = staffSchema.partial().extend({
  id: z.string().uuid(),
});

// ── GET /api/staff ────────────────────────────────────────────────────────────
export async function GET(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!isAgencyPlanner(ctx)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin = getSupabaseAdmin();
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');

  let query = admin
    .from('staff')
    .select('*')
    .or(tenantScopeOr(ctx))
    .order('name', { ascending: true });

  if (status) query = query.eq('status', status);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ staff: data ?? [] });
}

// ── POST /api/staff ───────────────────────────────────────────────────────────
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

  const parsed = staffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  const entitlements = await getEntitlementsForOwner(admin, ctx.ownerId);

  const denied = featureDenialResponse(entitlements, 'event_staff_manager');
  if (denied) return denied;

  const capacity = await checkEventStaffCapacity(admin, entitlements, parsed.data.role);
  if (!capacity.allowed) {
    return NextResponse.json(
      { error: capacity.error, limit: capacity.limit, current: capacity.current, plan: entitlements.tier },
      { status: capacity.status }
    );
  }

  const { data, error } = await admin
    .from('staff')
    .insert({
      ...parsed.data,
      owner_id: ctx.ownerId,
      agency_id: ctx.agencyId,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ member: data }, { status: 201 });
}

// ── PATCH /api/staff ──────────────────────────────────────────────────────────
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

  const parsed = staffUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const { id, ...updates } = parsed.data;

  const admin = getSupabaseAdmin();
  const entitlements = await getEntitlementsForOwner(admin, ctx.ownerId);

  if (updates.role === 'EventStaff') {
    const denied = featureDenialResponse(entitlements, 'event_staff_manager');
    if (denied) return denied;

    const { data: existing } = await admin
      .from('staff')
      .select('role')
      .eq('id', id)
      .or(tenantScopeOr(ctx))
      .maybeSingle();

    if (existing && existing.role !== 'EventStaff') {
      const capacity = await checkEventStaffCapacity(admin, entitlements, 'EventStaff');
      if (!capacity.allowed) {
        return NextResponse.json(
          { error: capacity.error, limit: capacity.limit, current: capacity.current, plan: entitlements.tier },
          { status: capacity.status }
        );
      }
    }
  }

  if (updates.permission !== undefined) {
    const denied = featureDenialResponse(entitlements, 'staff_permissions');
    if (denied) return denied;
  }

  const { data, error } = await admin
    .from('staff')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .or(tenantScopeOr(ctx))
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ member: data });
}

// ── DELETE /api/staff?id=xxx ──────────────────────────────────────────────────
export async function DELETE(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteAgencyResource(ctx)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from('staff')
    .delete()
    .eq('id', id)
    .or(tenantScopeOr(ctx));

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
