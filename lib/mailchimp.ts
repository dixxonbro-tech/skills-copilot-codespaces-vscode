/**
 * upQue — Mailchimp CRM Sync Helper
 *
 * Syncs `booking_leads` and `crm_contacts` with lifecycle tags
 * (`prospect`, `engaged`, `completed`, `promoter_review`, `rebook_t9m`)
 * governed by the agency's `iQue_automations` configuration.
 */

import { createHash } from 'node:crypto';
import type { TenantIntegrationConfig } from './ique-orchestration';

export interface MailchimpCreds {
  apiKey: string;
  serverPrefix: string;
  audienceId: string;
}

export function resolveMailchimpCreds(
  integrations?: TenantIntegrationConfig | null
): MailchimpCreds | null {
  const cfg = integrations?.mailchimp;
  const ref = cfg?.api_key_ref;
  const refKey = ref && /^[A-Z0-9_]+$/.test(ref) ? process.env[ref] : undefined;
  const apiKey = refKey || process.env.MAILCHIMP_API_KEY || '';
  const serverPrefix = cfg?.server_prefix || process.env.MAILCHIMP_SERVER_PREFIX || apiKey.split('-')[1] || '';
  const audienceId = cfg?.audience_id || process.env.MAILCHIMP_AUDIENCE_ID || '';

  if (!apiKey || !serverPrefix || !audienceId) return null;
  return { apiKey, serverPrefix, audienceId };
}

export function deriveMailchimpLifecycleTags(
  record: Record<string, unknown>,
  automations?: Record<string, unknown> | null
): string[] {
  const crmConfig = automations?.crm as { enabled?: boolean } | undefined;
  if (crmConfig && crmConfig.enabled === false) {
    return [];
  }

  const tags = new Set<string>();
  const stage = String(record.stage ?? record.pipeline_stage ?? 'prospect').toLowerCase();
  if (['new', 'contacted', 'qualified', 'prospect'].includes(stage)) tags.add('prospect');
  if (['engaged', 'proposal', 'negotiation', 'won', 'active', 'day_of'].includes(stage)) {
    tags.add('engaged');
  }
  if (stage === 'completed') tags.add('completed');
  if (record.review_sentiment === 'promoter' || record.promoter_review === true) {
    tags.add('promoter_review');
  }
  if (record.rebook_due === true || stage === 'completed') {
    const evDate = record.event_date || record.date;
    if (evDate) {
      const diffDays = (Date.now() - new Date(String(evDate)).getTime()) / 86_400_000;
      if (diffDays >= 240 && diffDays <= 310) {
        tags.add('rebook_t9m');
      }
    }
  }
  return Array.from(tags);
}

export async function upsertMailchimpContact(
  creds: MailchimpCreds,
  opts: { email: string; firstName?: string; lastName?: string; tags: string[] }
): Promise<{ ok: boolean; error?: string }> {
  const email = opts.email.trim().toLowerCase();
  if (!email) return { ok: false, error: 'Missing email' };

  const hash = createHash('md5').update(email).digest('hex');
  const auth = Buffer.from(`anystring:${creds.apiKey}`).toString('base64');
  const base = `https://${creds.serverPrefix}.api.mailchimp.com/3.0`;

  const memberRes = await fetch(`${base}/lists/${encodeURIComponent(creds.audienceId)}/members/${hash}`, {
    method: 'PUT',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email_address: email,
      status_if_new: 'subscribed',
      merge_fields: {
        FNAME: opts.firstName ?? '',
        LNAME: opts.lastName ?? '',
      },
    }),
    cache: 'no-store',
  });

  if (!memberRes.ok) {
    return { ok: false, error: `Mailchimp upsert failed (${memberRes.status})` };
  }

  if (opts.tags.length > 0) {
    await fetch(`${base}/lists/${encodeURIComponent(creds.audienceId)}/members/${hash}/tags`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        tags: opts.tags.map((name) => ({ name, status: 'active' })),
      }),
      cache: 'no-store',
    }).catch(() => {});
  }

  return { ok: true };
}
