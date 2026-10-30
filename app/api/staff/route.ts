import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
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
  agency_id: z.string().uuid().optional().nullable(),
  profile_id: z.string().uuid().optional().nullable(),
  permission: z.enum(['event_editor', 'assistant', 'view_only']).optional(),
  active: z.boolean().optional(),
  color: z.string().optional().nullable(),
  initials: z.string().optional().nullable(),
}).strict();

const staffUpdateSchema = staffSchema.partial().extend({
  id: z.string().uuid(),
});

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

async function getUser(req: Request) {
  const admin = getSupabaseAdmin();
  const { data: { user }, error } = await admin.auth.getUser(getToken(req));
  if (error || !user) return null;
  return user;
}

// ── GET /api/staff ────────────────────────────────────────────────────────────
export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const admin = getSupabaseAdmin();
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');

  let query = admin
    .from('staff')
    .select('*')
    .eq('owner_id', user.id)
    .order('name', { ascending: true });

  if (status) query = query.eq('status', status);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ staff: data ?? [] });
}

// ── POST /api/staff ───────────────────────────────────────────────────────────
export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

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
  const entitlements = await getEntitlementsForOwner(admin, user.id);

  // The Event Staff Manager as a whole is an A1 capability, so building any
  // staff roster requires the plan. Reads are left open on purpose: a customer
  // who downgrades can still see (and remove) staff they already added.
  const denied = featureDenialResponse(entitlements, 'event_staff_manager');
  if (denied) return denied;

  // Within A1, event staff on payroll are metered: up to 100. Other staff
  // roles are not capped.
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
      owner_id: user.id,
      agency_id: parsed.data.agency_id ?? entitlements.agencyId,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ member: data }, { status: 201 });
}

// ── PATCH /api/staff ──────────────────────────────────────────────────────────
export async function PATCH(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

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
  const entitlements = await getEntitlementsForOwner(admin, user.id);

  // Promoting an existing member into a payroll role is the same entitlement as
  // creating one, otherwise the cap and the plan gate are both bypassable by
  // adding a Coordinator first and editing the role afterwards.
  if (updates.role === 'EventStaff') {
    const denied = featureDenialResponse(entitlements, 'event_staff_manager');
    if (denied) return denied;

    const { data: existing } = await admin
      .from('staff')
      .select('role')
      .eq('id', id)
      .eq('owner_id', user.id)
      .maybeSingle();

    // Only count it against the cap if this is an actual change of role; a
    // no-op update on someone already on payroll must not be rejected.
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

  // Per-member permission levels are part of the A1 roles & permissions feature.
  if (updates.permission !== undefined) {
    const denied = featureDenialResponse(entitlements, 'staff_permissions');
    if (denied) return denied;
  }

  const { data, error } = await admin
    .from('staff')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('owner_id', user.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ member: data });
}

// ── DELETE /api/staff?id=xxx ──────────────────────────────────────────────────
export async function DELETE(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from('staff')
    .delete()
    .eq('id', id)
    .eq('owner_id', user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
