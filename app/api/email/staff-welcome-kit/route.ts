import { NextResponse } from 'next/server';
import { sendEmail } from '@/lib/email';
import type { StaffPermission, WelcomeKitTemplate } from '@/lib/eventPipeline';
import { getSupabaseAdmin } from '@/lib/supabase';
import { z } from 'zod';

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

async function getUser(req: Request) {
  const admin = getSupabaseAdmin();
  const { data: { user }, error } = await admin.auth.getUser(getToken(req));
  if (error || !user) return null;
  return user;
}

const staffWelcomeSchema = z.object({
  staffName: z.string().optional(),
  staffEmail: z.string().email("Invalid staff email"),
  staffRole: z.string().optional(),
  permission: z.enum(['event_editor', 'assistant', 'view_only']).optional(),
  kitTemplate: z.enum(['basic', 'editable', 'premium']).optional(),
  eventName: z.string().min(1, "Event name is required"),
  eventDate: z.string().optional(),
  eventLocation: z.string().optional(),
  coordinatorName: z.string().optional(),
  coordinatorEmail: z.string().email().optional(),
  dashboardUrl: z.string().url().optional()
});

/**
 * POST /api/email/staff-welcome-kit
 *
 * Sends the role-based staff welcome kit email when a staff member
 * is assigned to an event. Called automatically by the Zynn Automation
 * "Staff Welcome Kit" toggle (when enabled) in the EventPipeline.
 *
 * Body: {
 *   staffName: string;
 *   staffEmail: string;
 *   staffRole: string;
 *   permission: StaffPermission;
 *   kitTemplate: WelcomeKitTemplate;
 *   eventName: string;
 *   eventDate: string;
 *   eventLocation: string;
 *   coordinatorName: string;
 *   coordinatorEmail: string;
 *   dashboardUrl?: string;
 * }
 */

const PERMISSION_LABELS: Record<StaffPermission, string> = {
  event_editor: 'Event Editor (Full Access)',
  assistant: 'Assistant Coordinator',
  view_only: 'View Only',
};

const KIT_LABELS: Record<WelcomeKitTemplate, string> = {
  basic: 'Standard Templates',
  editable: 'Editable & Brandable Templates',
  premium: 'Premium Custom Design',
};

function buildWelcomeKitEmail(params: {
  staffName: string;
  staffRole: string;
  permission: StaffPermission;
  kitTemplate: WelcomeKitTemplate;
  eventName: string;
  eventDate: string;
  eventLocation: string;
  coordinatorName: string;
  coordinatorEmail: string;
  dashboardUrl: string;
}): string {
  const permLabel = PERMISSION_LABELS[params.permission] ?? params.permission;
  const kitLabel = KIT_LABELS[params.kitTemplate] ?? params.kitTemplate;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to ${params.eventName} – Zyntune</title>
</head>
<body style="margin:0;padding:0;background:#0a0a0f;font-family:'Inter',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0f;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#12121a;border:1px solid #1e1e2e;border-radius:12px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#4338ca,#7c3aed);padding:32px;text-align:center;">
              <p style="margin:0;color:#c4b5fd;font-size:12px;letter-spacing:2px;text-transform:uppercase;">Staff Welcome Kit</p>
              <h1 style="margin:6px 0 0;color:#fff;font-size:26px;font-weight:800;letter-spacing:-0.5px;">You've been assigned!</h1>
              <p style="margin:8px 0 0;color:#c4b5fd;font-size:14px;">Powered by Zyntune · Zynn AI</p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:40px 48px;">
              <h2 style="margin:0 0 6px;color:#e2e2e8;font-size:20px;">Hi ${params.staffName},</h2>
              <p style="margin:0 0 24px;color:#8f8fa8;font-size:15px;line-height:1.7;">
                You've been assigned to <strong style="color:#a78bfa;">${params.eventName}</strong> as
                <strong style="color:#e2e2e8;"> ${params.staffRole}</strong>. Here's everything you need to get started.
              </p>

              <!-- Event Details Card -->
              <table cellpadding="0" cellspacing="0" style="background:#0f0f1a;border:1px solid #1e1e2e;border-radius:10px;padding:20px 24px;width:100%;box-sizing:border-box;margin:0 0 24px;">
                <tr><td style="padding:6px 0;">
                  <span style="color:#6b6b80;font-size:11px;text-transform:uppercase;letter-spacing:1.5px;">Event</span>
                  <p style="margin:3px 0 0;color:#e2e2e8;font-size:15px;font-weight:600;">${params.eventName}</p>
                </td></tr>
                <tr><td style="padding:6px 0;border-top:1px solid #1e1e2e;">
                  <span style="color:#6b6b80;font-size:11px;text-transform:uppercase;letter-spacing:1.5px;">Date</span>
                  <p style="margin:3px 0 0;color:#e2e2e8;font-size:15px;">${params.eventDate}</p>
                </td></tr>
                <tr><td style="padding:6px 0;border-top:1px solid #1e1e2e;">
                  <span style="color:#6b6b80;font-size:11px;text-transform:uppercase;letter-spacing:1.5px;">Location</span>
                  <p style="margin:3px 0 0;color:#e2e2e8;font-size:15px;">${params.eventLocation}</p>
                </td></tr>
                <tr><td style="padding:6px 0;border-top:1px solid #1e1e2e;">
                  <span style="color:#6b6b80;font-size:11px;text-transform:uppercase;letter-spacing:1.5px;">Your Access Level</span>
                  <p style="margin:3px 0 0;color:#a78bfa;font-size:14px;font-weight:700;">${permLabel}</p>
                </td></tr>
                <tr><td style="padding:6px 0;border-top:1px solid #1e1e2e;">
                  <span style="color:#6b6b80;font-size:11px;text-transform:uppercase;letter-spacing:1.5px;">Welcome Kit</span>
                  <p style="margin:3px 0 0;color:#e2e2e8;font-size:14px;">${kitLabel}</p>
                </td></tr>
              </table>

              <!-- CTA -->
              <table cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 28px;">
                <tr>
                  <td align="center">
                    <a href="${params.dashboardUrl}" style="display:inline-block;background:linear-gradient(135deg,#4338ca,#7c3aed);color:#fff;text-decoration:none;font-size:15px;font-weight:700;padding:14px 40px;border-radius:8px;letter-spacing:0.3px;">
                      Open Your Dashboard →
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0;color:#6b6b80;font-size:13px;line-height:1.7;">
                Questions? Reach out to your lead coordinator 
                <a href="mailto:${params.coordinatorEmail}" style="color:#7c3aed;">${params.coordinatorName}</a> 
                directly or reply to this email.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:20px 48px;border-top:1px solid #1e1e2e;">
              <p style="margin:0;color:#3a3a4a;font-size:11px;text-align:center;">
                Auto-sent by Zynn AI · <a href="https://zyntune.site" style="color:#4338ca;text-decoration:none;">zyntune.site</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const parsed = staffWelcomeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
    }

    const {
      staffName, staffEmail, staffRole, permission, kitTemplate,
      eventName, eventDate, eventLocation,
      coordinatorName, coordinatorEmail,
      dashboardUrl,
    } = parsed.data;

    const html = buildWelcomeKitEmail({
      staffName: staffName ?? 'Team Member',
      staffRole: staffRole ?? 'Staff',
      permission: permission ?? 'view_only',
      kitTemplate: kitTemplate ?? 'basic',
      eventName,
      eventDate: eventDate ?? 'TBD',
      eventLocation: eventLocation ?? 'TBD',
      coordinatorName: coordinatorName ?? 'Your Coordinator',
      coordinatorEmail: coordinatorEmail ?? 'hello@zyntune.site',
      dashboardUrl: dashboardUrl ?? 'https://zyntune.site/login',
    });

    const messageId = await sendEmail({
      to: staffEmail,
      subject: `🎉 Welcome Kit — ${eventName}`,
      html,
      replyTo: coordinatorEmail,
    });

    return NextResponse.json({ success: true, messageId });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to send welcome kit';
    console.error('[Staff Welcome Kit] Error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
