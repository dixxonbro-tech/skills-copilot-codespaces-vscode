import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { resolveTenantContext } from '@/lib/tenant';
import { sendEmail } from '@/lib/email';
import { escapeHtml, resolveAppOrigin } from '@/lib/security';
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

function generateInviteCode(): string {
  return `UQ-${randomBytes(4).toString('hex').toUpperCase()}`;
}

export async function POST(req: Request) {
  try {
    let body: unknown;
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
    const normalizedEmail = email.trim().toLowerCase();

    const ctx = await resolveTenantContext(req);
    if (!ctx) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!(ctx.isOwner || ctx.role === 'Mastermind' || (ctx.role === 'Coordinator' && ctx.staffPermission === 'event_editor'))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const admin = getSupabaseAdmin();

    // Invited event staff count against the agency owner's plan payroll allowance.
    const entitlements = await getEntitlementsForOwner(admin, ctx.ownerId);

    // Gate before dispatching any invitation — SP1 cannot invite team staff.
    const denied = featureDenialResponse(entitlements, 'event_staff_manager');
    if (denied) return denied;

    const capacity = await checkEventStaffCapacity(admin, entitlements, role);
    if (!capacity.allowed) {
      return NextResponse.json(
        { error: capacity.error, limit: capacity.limit, current: capacity.current, plan: entitlements.tier },
        { status: capacity.status }
      );
    }

    const inviteCode = generateInviteCode();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const appUrl = resolveAppOrigin(req);
    const joinUrl = `${appUrl}/onboarding?code=${encodeURIComponent(inviteCode)}`;

    // Persist invited team record in MongoDB / DB bridge (works cleanly in Student Pack + Appwrite mode)
    const { data: staffData, error: staffError } = await admin
      .from('staff')
      .insert({
        name: name || normalizedEmail.split('@')[0],
        email: normalizedEmail,
        role,
        permission: permission ?? 'assistant',
        status: 'invited',
        active: false,
        invite_code: inviteCode,
        invite_expires_at: expiresAt,
        invited_by: ctx.userId,
        owner_id: ctx.ownerId,
        agency_id: ctx.agencyId,
      })
      .select()
      .single();

    if (staffError) return NextResponse.json({ error: staffError.message }, { status: 500 });

    let emailSent = false;
    if (process.env.RESEND_API_KEY && !process.env.RESEND_API_KEY.includes('placeholder')) {
      try {
        await sendEmail({
          to: normalizedEmail,
          subject: `You're invited to join an upQue team as ${role}`,
          html: `<p>Hi ${escapeHtml(name || normalizedEmail.split('@')[0])},</p>
<p>You have been invited to join an agency team on <strong>upQue</strong> as <strong>${escapeHtml(role)}</strong>.</p>
<p>Your invite code is: <strong style="font-family:monospace">${escapeHtml(inviteCode)}</strong></p>
<p><a href="${escapeHtml(joinUrl)}">Accept Invitation &amp; Complete Onboarding</a></p>`,
        });
        emailSent = true;
      } catch (mailErr) {
        console.warn('[Staff Invite] Resend delivery failed:', mailErr instanceof Error ? mailErr.message : mailErr);
      }
    }

    return NextResponse.json({ member: staffData, invited: true, inviteCode, emailSent }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
