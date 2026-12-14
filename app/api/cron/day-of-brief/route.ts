import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { sendEmail } from '@/lib/email';
import { logger } from '@/lib/logger';
import { escapeHtml, safeTimingEqual } from '@/lib/security';

/**
 * GET /api/cron/day-of-brief
 *
 * Vercel Cron Job — runs every day at 9:00 AM UTC.
 * Finds all events occurring within the next 24 hours and sends
 * a "Day-Of Briefing" email to each event's assigned coordinator
 * and staff members.
 *
 * Configure in vercel.json:
 * {
 *   "crons": [{ "path": "/api/cron/day-of-brief", "schedule": "0 9 * * *" }]
 * }
 *
 * Protected by CRON_SECRET env var (set in Vercel dashboard).
 */

function buildDayOfBriefEmail(params: {
  eventName: string;
  eventDate: string;
  eventTime: string;
  eventLocation: string;
  guestCount: number;
  coordinatorName: string;
  staffList: { name: string; role: string }[];
  vendorList: { name: string; category: string }[];
  specialNotes: string;
  dashboardUrl: string;
}): string {
  const staffRows = params.staffList.map(s =>
    `<tr><td style="padding:5px 0;color:#e2e2e8;font-size:13px;">${s.name}</td><td style="padding:5px 0;color:#8f8fa8;font-size:12px;">${s.role}</td></tr>`
  ).join('') || '<tr><td colspan="2" style="color:#6b6b80;font-size:12px;padding:5px 0;">No staff assigned yet</td></tr>';

  const vendorRows = params.vendorList.map(v =>
    `<tr><td style="padding:5px 0;color:#e2e2e8;font-size:13px;">${v.name}</td><td style="padding:5px 0;color:#8f8fa8;font-size:12px;">${v.category}</td></tr>`
  ).join('') || '<tr><td colspan="2" style="color:#6b6b80;font-size:12px;padding:5px 0;">No vendors assigned yet</td></tr>';

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Day-Of Briefing — ${params.eventName}</title>
</head>
<body style="margin:0;padding:0;background:#0a0a0f;font-family:'Inter',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0f;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="620" cellpadding="0" cellspacing="0" style="background:#12121a;border:1px solid #1e1e2e;border-radius:14px;overflow:hidden;">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#0f172a,#1e1b4b);padding:36px 48px;border-bottom:1px solid #2d2d4e;">
              <p style="margin:0 0 6px;color:#818cf8;font-size:11px;letter-spacing:3px;text-transform:uppercase;font-weight:700;">iQ · Auto-Briefing</p>
              <h1 style="margin:0 0 4px;color:#fff;font-size:24px;font-weight:800;letter-spacing:-0.5px;">🎯 Day-Of Briefing</h1>
              <p style="margin:0;color:#64748b;font-size:14px;">${params.eventName}</p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:36px 48px;">

              <!-- Event details -->
              <table cellpadding="0" cellspacing="0" style="background:#0f0f1a;border:1px solid #1e1e2e;border-radius:10px;padding:22px 26px;width:100%;box-sizing:border-box;margin:0 0 28px;">
                <tr><td colspan="2" style="padding:0 0 14px;border-bottom:1px solid #1e1e2e;margin-bottom:14px;">
                  <p style="margin:0;color:#64748b;font-size:10px;text-transform:uppercase;letter-spacing:2px;font-weight:700;">Event Details</p>
                </td></tr>
                <tr>
                  <td style="padding:8px 20px 8px 0;vertical-align:top;width:50%;">
                    <p style="margin:0 0 2px;color:#64748b;font-size:10px;text-transform:uppercase;letter-spacing:1.5px;">Date & Time</p>
                    <p style="margin:0;color:#e2e2e8;font-size:15px;font-weight:600;">${params.eventDate}</p>
                    <p style="margin:2px 0 0;color:#818cf8;font-size:13px;">${params.eventTime}</p>
                  </td>
                  <td style="padding:8px 0;vertical-align:top;">
                    <p style="margin:0 0 2px;color:#64748b;font-size:10px;text-transform:uppercase;letter-spacing:1.5px;">Location</p>
                    <p style="margin:0;color:#e2e2e8;font-size:15px;font-weight:600;">${params.eventLocation}</p>
                  </td>
                </tr>
                <tr>
                  <td colspan="2" style="padding:10px 0 0;border-top:1px solid #1e1e2e;">
                    <p style="margin:0 0 2px;color:#64748b;font-size:10px;text-transform:uppercase;letter-spacing:1.5px;">Expected Guests</p>
                    <p style="margin:0;color:#34d399;font-size:18px;font-weight:800;">${params.guestCount.toLocaleString()}</p>
                  </td>
                </tr>
              </table>

              <!-- Staff -->
              <p style="margin:0 0 10px;color:#64748b;font-size:10px;text-transform:uppercase;letter-spacing:2px;font-weight:700;">Assigned Staff</p>
              <table cellpadding="0" cellspacing="0" style="background:#0f0f1a;border:1px solid #1e1e2e;border-radius:10px;padding:16px 22px;width:100%;box-sizing:border-box;margin:0 0 24px;">
                ${staffRows}
              </table>

              <!-- Vendors -->
              <p style="margin:0 0 10px;color:#64748b;font-size:10px;text-transform:uppercase;letter-spacing:2px;font-weight:700;">Vendors</p>
              <table cellpadding="0" cellspacing="0" style="background:#0f0f1a;border:1px solid #1e1e2e;border-radius:10px;padding:16px 22px;width:100%;box-sizing:border-box;margin:0 0 24px;">
                ${vendorRows}
              </table>

              ${params.specialNotes ? `
              <!-- Special Notes -->
              <div style="background:#1a1a2e;border:1px solid #2d2d4e;border-left:3px solid #818cf8;border-radius:8px;padding:16px 20px;margin:0 0 28px;">
                <p style="margin:0 0 6px;color:#818cf8;font-size:10px;text-transform:uppercase;letter-spacing:2px;font-weight:700;">⚡ Special Notes</p>
                <p style="margin:0;color:#c4c4d4;font-size:14px;line-height:1.7;">${params.specialNotes}</p>
              </div>
              ` : ''}

              <!-- CTA -->
              <table cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 20px;">
                <tr>
                  <td align="center">
                    <a href="${params.dashboardUrl}" style="display:inline-block;background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;text-decoration:none;font-size:14px;font-weight:700;padding:14px 44px;border-radius:10px;letter-spacing:0.4px;">
                      Open Event Dashboard →
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0;color:#4a4a5a;font-size:12px;text-align:center;line-height:1.7;">
                This briefing was auto-generated by iQ · <a href="https://upque.app" style="color:#4f46e5;text-decoration:none;">upque.app</a>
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

export async function GET(req: Request) {
  // Verify cron secret via Vercel `Authorization: Bearer` header or manual `x-cron-secret`
  const expected = process.env.CRON_SECRET;
  const authHeader = req.headers.get('authorization') ?? '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const secret = bearer || req.headers.get('x-cron-secret') || '';
  if (!expected || !secret || !safeTimingEqual(secret, expected)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = getSupabaseAdmin();
  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const dayKey = now.toISOString().slice(0, 10);

  // Find events happening in the next 24 hours (but not in the past)
  const { data: events, error } = await db
    .from('events')
    .select(`
      id, agency_id, owner_id, name, date, time, location, guest_count, notes,
      coordinator_email, coordinator_name,
      staff_assignments, vendors
    `)
    .gte('date', now.toISOString())
    .lte('date', in24h.toISOString())
    .in('pipeline_stage', ['active', 'day_of']);

  if (error) {
    console.error('[cron/day-of-brief] DB error:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!events || events.length === 0) {
    logger.info('[cron/day-of-brief]', 'No events in next 24h — nothing to send.');
    return NextResponse.json({ sent: 0, message: 'No upcoming events' });
  }

  const results: { eventId: string; status: string; error?: string }[] = [];

  for (const evt of events) {
    const dashboardUrl = `https://upque.app/dashboard/events/${evt.id}`;
    const staffList: { name: string; role: string }[] = Array.isArray(evt.staff_assignments)
      ? evt.staff_assignments.map((s: Record<string, string>) => ({ name: s.staffName ?? s.name ?? 'Unknown', role: s.role ?? 'Staff' }))
      : [];
    const vendorList: { name: string; category: string }[] = Array.isArray(evt.vendors)
      ? evt.vendors.map((v: Record<string, string>) => ({ name: v.name ?? 'Unknown', category: v.category ?? 'Vendor' }))
      : [];

    const dedupeKey = `day_of_brief:${evt.id}:${dayKey}`;
    const { data: alreadySent } = await db
      .from('activity_log')
      .select('id')
      .eq('dedupe_key', dedupeKey)
      .maybeSingle();
    if (alreadySent) {
      results.push({ eventId: evt.id, status: 'skipped' });
      continue;
    }

    const html = buildDayOfBriefEmail({
      eventName: escapeHtml(evt.name ?? 'Unnamed Event'),
      eventDate: new Date(evt.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
      eventTime: escapeHtml(evt.time ?? 'TBD'),
      eventLocation: escapeHtml(evt.location ?? 'TBD'),
      guestCount: Number(evt.guest_count ?? 0),
      coordinatorName: escapeHtml(evt.coordinator_name ?? 'Coordinator'),
      staffList: staffList.map((s) => ({ name: escapeHtml(s.name), role: escapeHtml(s.role) })),
      vendorList: vendorList.map((v) => ({ name: escapeHtml(v.name), category: escapeHtml(v.category) })),
      specialNotes: escapeHtml(evt.notes ?? ''),
      dashboardUrl,
    });

    // Send to coordinator
    if (evt.coordinator_email) {
      try {
        await sendEmail({
          to: evt.coordinator_email,
          subject: `📋 Day-Of Briefing — ${evt.name}`,
          html,
          replyTo: 'iQue@upque.app',
        });

        // Log to activity_log scoped by agency_id + dedupe_key
        await db.from('activity_log').insert({
          description: `Day-of briefing sent for "${evt.name}"`,
          type: 'system',
          event_id: evt.id,
          agency_id: evt.agency_id ?? null,
          owner_id: evt.owner_id ?? null,
          dedupe_key: dedupeKey,
          created_at: new Date().toISOString(),
        });

        results.push({ eventId: evt.id, status: 'sent' });
      } catch (emailErr: unknown) {
        const msg = emailErr instanceof Error ? emailErr.message : 'Email failed';
        console.error(`[cron/day-of-brief] Failed for event ${evt.id}:`, msg);
        results.push({ eventId: evt.id, status: 'failed', error: msg });
      }
    } else {
      results.push({ eventId: evt.id, status: 'skipped', error: 'No coordinator email' });
    }
  }

  const sent = results.filter(r => r.status === 'sent').length;
  logger.info('[cron/day-of-brief]', `Sent ${sent}/${events.length} briefings.`);
  return NextResponse.json({ sent, total: events.length, results });
}
