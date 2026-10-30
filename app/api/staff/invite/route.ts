import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { z } from 'zod';
import {
  getEntitlementsForOwner,
  checkEventStaffCapacity,
  featureDenialResponse,
} from '@/lib/entitlements';

const inviteSchema = z.object({
  email: z.string().email('Email is required'),
  role: z.enum(['Coordinator', 'DJ', 'EventStaff', 'Assistant', 'Intern', 'Freelancer']),
  permission: z.enum(['event_editor', 'assistant', 'view_only']).optional(),
  name: z.string().optional(),
});

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

export async function POST(req: Request) {
  try {
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const parsed = inviteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
    }

    const { email, role, permission, name } = parsed.data;

    const admin = getSupabaseAdmin();

    // This endpoint sends real invitation emails, so it must be authenticated.
    const { data: { user }, error: authError } = await admin.auth.getUser(getToken(req));
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Invited event staff count against the plan's payroll allowance, otherwise
    // the cap on POST /api/staff could be bypassed by inviting instead.
    const entitlements = await getEntitlementsForOwner(admin, user.id);

    // Gate before the invitation email goes out — an SP1 customer must not be
    // able to email a staff invite for a feature they cannot use.
    const denied = featureDenialResponse(entitlements, 'event_staff_manager');
    if (denied) return denied;

    const capacity = await checkEventStaffCapacity(admin, entitlements, role);
    if (!capacity.allowed) {
      return NextResponse.json(
        { error: capacity.error, limit: capacity.limit, current: capacity.current, plan: entitlements.tier },
        { status: capacity.status }
      );
    }

    // Invite user via Supabase Auth (sends magic link email)
    const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://upque.app'}/auth/callback?invited=true`,
      data: { role, invited_as: role },
    });

    if (inviteError && !inviteError.message.toLowerCase().includes('already')) {
      return NextResponse.json({ error: inviteError.message }, { status: 400 });
    }

    // Add to staff table
    const { data: staffData, error: staffError } = await admin
      .from('staff')
      .insert({
        name: name || email.split('@')[0],
        email,
        role,
        permission,
        status: 'invited',
        active: false,
        // staff.owner_id is NOT NULL, so the previous `null` here made every
        // invite insert fail after the invitation email had already been sent.
        // The inviting mastermind owns the row until the invitee signs up.
        owner_id: user.id,
        agency_id: entitlements.agencyId,
      })
      .select()
      .single();

    if (staffError) return NextResponse.json({ error: staffError.message }, { status: 500 });
    return NextResponse.json({ member: staffData, invited: true }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
