/**
 * Resend email client for iQue transactional emails.
 * Docs: https://resend.com/docs/send-with-nextjs
 */

import { escapeHtml } from '@/lib/security';

function safeHttpsHref(raw: string): string {
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : 'https://upque.app';
  } catch {
    return 'https://upque.app';
  }
}

export interface iQueEmailPayload {
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
}

/**
 * Send a transactional email via Resend.
 * Returns the message ID on success, throws on failure.
 */
export async function sendEmail(payload: iQueEmailPayload): Promise<string> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not set");
  }

  const from = `${process.env.RESEND_FROM_NAME ?? "iQue from upQue"} <${
    process.env.RESEND_FROM_EMAIL ?? "iQue@upque.app"
  }>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      reply_to: payload.replyTo,
    }),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(`Resend error: ${error.message ?? res.statusText}`);
  }

  const data = await res.json();
  return data.id as string;
}

// ── Email Templates ─────────────────────────────────────────────────────────

export function guestInviteTemplate(params: {
  guestName: string;
  eventName: string;
  eventDate: string;
  eventLocation: string;
  rsvpUrl: string;
}): string {
  const guestName = escapeHtml(params.guestName);
  const eventName = escapeHtml(params.eventName);
  const eventDate = escapeHtml(params.eventDate);
  const eventLocation = escapeHtml(params.eventLocation);
  const rsvpUrl = escapeHtml(safeHttpsHref(params.rsvpUrl));
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>You're Invited – ${eventName}</title>
</head>
<body style="margin:0;padding:0;background:#0a0a0f;font-family:'Inter',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0f;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#12121a;border:1px solid #1e1e2e;border-radius:12px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#6c3bff,#a855f7);padding:32px;text-align:center;">
              <p style="margin:0;color:#fff;font-size:13px;letter-spacing:2px;text-transform:uppercase;opacity:.8;">Powered by</p>
              <h1 style="margin:4px 0 0;color:#fff;font-size:28px;font-weight:700;letter-spacing:-0.5px;">upQue</h1>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:40px 48px;">
              <h2 style="margin:0 0 8px;color:#e2e2e8;font-size:22px;">Hi ${guestName},</h2>
              <p style="margin:0 0 24px;color:#8f8fa8;font-size:15px;line-height:1.6;">
                You've been invited to <strong style="color:#a855f7;">${eventName}</strong>.
              </p>
              <table cellpadding="0" cellspacing="0" style="background:#0f0f1a;border:1px solid #1e1e2e;border-radius:8px;padding:20px 24px;width:100%;box-sizing:border-box;margin:0 0 32px;">
                <tr>
                  <td style="padding:6px 0;">
                    <span style="color:#6b6b80;font-size:12px;text-transform:uppercase;letter-spacing:1px;">Date</span>
                    <p style="margin:2px 0 0;color:#e2e2e8;font-size:15px;">${eventDate}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:6px 0;border-top:1px solid #1e1e2e;">
                    <span style="color:#6b6b80;font-size:12px;text-transform:uppercase;letter-spacing:1px;">Location</span>
                    <p style="margin:2px 0 0;color:#e2e2e8;font-size:15px;">${eventLocation}</p>
                  </td>
                </tr>
              </table>
              <table cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td align="center">
                    <a href="${rsvpUrl}" style="display:inline-block;background:linear-gradient(135deg,#6c3bff,#a855f7);color:#fff;text-decoration:none;font-size:15px;font-weight:600;padding:14px 40px;border-radius:8px;letter-spacing:0.3px;">
                      RSVP Now
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:20px 48px;border-top:1px solid #1e1e2e;">
              <p style="margin:0;color:#4a4a5a;font-size:12px;text-align:center;">
                This invitation was sent by iQue, your AI event assistant at <a href="https://upque.app" style="color:#6c3bff;text-decoration:none;">upque.app</a>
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

export function vendorConfirmationTemplate(params: {
  vendorName: string;
  eventName: string;
  eventDate: string;
  role: string;
  contactEmail: string;
}): string {
  const vendorName = escapeHtml(params.vendorName);
  const eventName = escapeHtml(params.eventName);
  const eventDate = escapeHtml(params.eventDate);
  const role = escapeHtml(params.role);
  const contactEmail = escapeHtml(params.contactEmail);
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Booking Confirmed – ${eventName}</title>
</head>
<body style="margin:0;padding:0;background:#0a0a0f;font-family:'Inter',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0f;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#12121a;border:1px solid #1e1e2e;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="background:linear-gradient(135deg,#1a6c3b,#22c55e);padding:32px;text-align:center;">
              <p style="margin:0;color:#fff;font-size:13px;letter-spacing:2px;text-transform:uppercase;opacity:.8;">Vendor Confirmation</p>
              <h1 style="margin:4px 0 0;color:#fff;font-size:28px;font-weight:700;letter-spacing:-0.5px;">upQue</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:40px 48px;">
              <h2 style="margin:0 0 8px;color:#e2e2e8;font-size:22px;">Hi ${vendorName},</h2>
              <p style="margin:0 0 24px;color:#8f8fa8;font-size:15px;line-height:1.6;">
                Your booking as <strong style="color:#22c55e;">${role}</strong> for <strong style="color:#e2e2e8;">${eventName}</strong> has been confirmed.
              </p>
              <table cellpadding="0" cellspacing="0" style="background:#0f0f1a;border:1px solid #1e1e2e;border-radius:8px;padding:20px 24px;width:100%;box-sizing:border-box;margin:0 0 32px;">
                <tr><td style="padding:6px 0;">
                  <span style="color:#6b6b80;font-size:12px;text-transform:uppercase;letter-spacing:1px;">Event</span>
                  <p style="margin:2px 0 0;color:#e2e2e8;font-size:15px;">${eventName}</p>
                </td></tr>
                <tr><td style="padding:6px 0;border-top:1px solid #1e1e2e;">
                  <span style="color:#6b6b80;font-size:12px;text-transform:uppercase;letter-spacing:1px;">Date</span>
                  <p style="margin:2px 0 0;color:#e2e2e8;font-size:15px;">${eventDate}</p>
                </td></tr>
                <tr><td style="padding:6px 0;border-top:1px solid #1e1e2e;">
                  <span style="color:#6b6b80;font-size:12px;text-transform:uppercase;letter-spacing:1px;">Your Role</span>
                  <p style="margin:2px 0 0;color:#e2e2e8;font-size:15px;">${role}</p>
                </td></tr>
              </table>
              <p style="margin:0;color:#6b6b80;font-size:13px;">
                Questions? Reply to this email or contact your coordinator at 
                <a href="mailto:${contactEmail}" style="color:#22c55e;">${contactEmail}</a>.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 48px;border-top:1px solid #1e1e2e;">
              <p style="margin:0;color:#4a4a5a;font-size:12px;text-align:center;">
                Automated by iQue · <a href="https://upque.app" style="color:#6c3bff;text-decoration:none;">upque.app</a>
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

// ── Payment Receipt Template ──────────────────────────────────────────────────

export function paymentReceivedTemplate(params: {
  clientName: string;
  eventName: string;
  amount: string;
  date: string;
}): string {
  const clientName = escapeHtml(params.clientName);
  const eventName = escapeHtml(params.eventName);
  const amount = escapeHtml(params.amount);
  const date = escapeHtml(params.date);
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>Payment Received</title></head>
<body style="margin:0;padding:0;background:#0a0a0f;font-family:'Inter',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0f;padding:40px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#12121a;border:1px solid #1e1e2e;border-radius:12px;overflow:hidden;">
        <tr><td style="background:linear-gradient(135deg,#064e3b,#10b981);padding:32px;text-align:center;">
          <p style="margin:0;color:#fff;font-size:13px;letter-spacing:2px;text-transform:uppercase;opacity:.8;">Payment Confirmed</p>
          <h1 style="margin:4px 0 0;color:#fff;font-size:28px;font-weight:700;">upQue</h1>
        </td></tr>
        <tr><td style="padding:40px 48px;">
          <h2 style="margin:0 0 8px;color:#e2e2e8;font-size:22px;">Thanks, ${clientName}!</h2>
          <p style="margin:0 0 28px;color:#8f8fa8;font-size:15px;line-height:1.6;">We've received your payment for <strong style="color:#e2e2e8;">${eventName}</strong>.</p>
          <table cellpadding="0" cellspacing="0" style="background:#0f0f1a;border:1px solid #1e1e2e;border-radius:8px;width:100%;box-sizing:border-box;margin:0 0 28px;">
            <tr><td style="padding:16px 24px;border-bottom:1px solid #1e1e2e;">
              <span style="color:#6b6b80;font-size:12px;text-transform:uppercase;letter-spacing:1px;">Amount Paid</span>
              <p style="margin:4px 0 0;color:#10b981;font-size:28px;font-weight:800;">${amount}</p>
            </td></tr>
            <tr><td style="padding:16px 24px;border-bottom:1px solid #1e1e2e;">
              <span style="color:#6b6b80;font-size:12px;text-transform:uppercase;letter-spacing:1px;">Event</span>
              <p style="margin:4px 0 0;color:#e2e2e8;font-size:15px;">${eventName}</p>
            </td></tr>
            <tr><td style="padding:16px 24px;">
              <span style="color:#6b6b80;font-size:12px;text-transform:uppercase;letter-spacing:1px;">Date</span>
              <p style="margin:4px 0 0;color:#e2e2e8;font-size:15px;">${date}</p>
            </td></tr>
          </table>
          <p style="margin:0;color:#6b6b80;font-size:13px;">Questions? <a href="mailto:support@upque.app" style="color:#10b981;">support@upque.app</a></p>
        </td></tr>
        <tr><td style="padding:20px 48px;border-top:1px solid #1e1e2e;">
          <p style="margin:0;color:#4a4a5a;font-size:12px;text-align:center;">Powered by <a href="https://upque.app" style="color:#6c3bff;text-decoration:none;">upQue</a></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`.trim();
}

// ── Payment Failed Template ───────────────────────────────────────────────────

export function paymentFailedTemplate(params: { name: string }): string {
  const name = escapeHtml(params.name);
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>Action Required: Payment Failed</title></head>
<body style="margin:0;padding:0;background:#0a0a0f;font-family:'Inter',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0f;padding:40px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#12121a;border:1px solid #2a1a1a;border-radius:12px;overflow:hidden;">
        <tr><td style="background:linear-gradient(135deg,#7f1d1d,#ef4444);padding:32px;text-align:center;">
          <p style="margin:0;color:#fff;font-size:13px;letter-spacing:2px;text-transform:uppercase;opacity:.8;">Action Required</p>
          <h1 style="margin:4px 0 0;color:#fff;font-size:28px;font-weight:700;">upQue</h1>
        </td></tr>
        <tr><td style="padding:40px 48px;">
          <h2 style="margin:0 0 8px;color:#e2e2e8;font-size:22px;">Hi ${name},</h2>
          <p style="margin:0 0 24px;color:#8f8fa8;font-size:15px;line-height:1.6;">
            We weren't able to process your upQue subscription payment. Your account is <strong style="color:#ef4444;">past due</strong>.
          </p>
          <table cellpadding="0" cellspacing="0" width="100%"><tr><td align="center">
            <a href="https://upque.app/dashboard/settings/billing" style="display:inline-block;background:linear-gradient(135deg,#dc2626,#ef4444);color:#fff;text-decoration:none;font-size:15px;font-weight:600;padding:14px 40px;border-radius:8px;">
              Update Payment Method
            </a>
          </td></tr></table>
        </td></tr>
        <tr><td style="padding:20px 48px;border-top:1px solid #1e1e2e;">
          <p style="margin:0;color:#4a4a5a;font-size:12px;text-align:center;"><a href="https://upque.app" style="color:#6c3bff;text-decoration:none;">upQue</a></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`.trim();
}

// ── Widget Lead Confirmation Template ────────────────────────────────────────

export function widgetLeadConfirmationTemplate(params: {
  firstName: string;
  eventType: string;
  agencyName?: string;
}): string {
  const firstName = escapeHtml(params.firstName);
  const eventType = escapeHtml(params.eventType || 'event');
  const agencyName = params.agencyName ? escapeHtml(params.agencyName) : '';
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>Inquiry Received!</title></head>
<body style="margin:0;padding:0;background:#f4f4f8;font-family:'Inter',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f8;padding:40px 0;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 16px rgba(0,0,0,.08);">
        <tr><td style="background:linear-gradient(135deg,#6c3bff,#a855f7);padding:28px;text-align:center;">
          <h1 style="margin:0;color:#fff;font-size:24px;font-weight:700;">Inquiry Received 🎉</h1>
          <p style="margin:6px 0 0;color:rgba(255,255,255,.8);font-size:14px;">Powered by upQue</p>
        </td></tr>
        <tr><td style="padding:36px 40px;">
          <h2 style="margin:0 0 12px;color:#111;font-size:20px;">Hi ${firstName}!</h2>
          <p style="margin:0 0 20px;color:#555;font-size:15px;line-height:1.7;">
            Thanks for reaching out about your <strong>${eventType}</strong>.
            ${agencyName ? `<strong>${agencyName}</strong> has received your inquiry and` : 'Your coordinator'} will be in touch within <strong>24 hours</strong>.
          </p>
          <p style="margin:0;color:#888;font-size:13px;">Feel free to reply with any additional details.</p>
        </td></tr>
        <tr><td style="padding:16px 40px;border-top:1px solid #eee;">
          <p style="margin:0;color:#bbb;font-size:12px;text-align:center;">Powered by <a href="https://upque.app" style="color:#6c3bff;text-decoration:none;">upQue</a></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`.trim();
}

