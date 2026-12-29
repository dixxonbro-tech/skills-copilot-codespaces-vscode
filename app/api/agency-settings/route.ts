import '@/lib/mongodb';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { z } from 'zod';

const str = (max = 2000) => z.string().max(max);

const knowledgePackSchema = z
  .object({
    brandVoice: str().optional(),
    servicePackages: z
      .array(
        z.object({
          name: str(200),
          description: str().optional(),
          priceFrom: z.number().min(0).optional(),
          includes: z.array(str(300)).max(50).optional(),
          excludes: z.array(str(300)).max(50).optional(),
        })
      )
      .max(50)
      .optional(),
    minimumBudget: z.number().min(0).optional(),
    serviceRadiusMiles: z.number().min(0).optional(),
    homeBase: str(200).optional(),
    specialties: z.array(str(200)).max(50).optional(),
    blackoutDates: z.array(str(50)).max(50).optional(),
    contractPolicies: str().optional(),
    paymentTerms: str().optional(),
    preferredVendors: z.array(z.object({ name: str(200), category: str(100) })).max(50).optional(),
    preferredVenues: z.array(str(200)).max(50).optional(),
    reviewLinks: z.array(z.object({ platform: str(100), url: z.string().url().max(500) })).max(20).optional(),
    escalation: z
      .object({
        budgetOverrunPct: z.number().min(0).max(100).optional(),
        notifyEmail: z.string().email().max(200).optional(),
      })
      .optional(),
  })
  .strict();

const calendarSyncModeSchema = z.enum(['two_way', 'one_way_push', 'one_way_pull', 'one_time']);

const calendarProviderSchema = z
  .object({
    enabled: z.boolean().optional(),
    sync_mode: calendarSyncModeSchema.optional(),
    access_token: str(2000).optional(),
    refresh_token: str(2000).optional(),
    calendar_id: str(200).optional(),
    account_label: str(200).optional(),
    apple_id: str(200).optional(),
    caldav_url: str(500).optional(),
    include_tentative: z.boolean().optional(),
    conflict_blocking: z.boolean().optional(),
    last_synced_at: str(60).optional(),
  })
  .optional();

const companyProfileSchema = z
  .object({
    planner_mode: z.enum(['solo', 'company']).optional(),
    legal_name: str(200).optional(),
    dba_name: str(200).optional(),
    ein_tax_id: str(80).optional(),
    billing_email: str(200).optional(),
    phone: str(80).optional(),
    address: str(400).optional(),
    website: str(300).optional(),
    default_payment_terms: str(80).optional(),
    tax_rate: z.number().min(0).max(50).optional(),
    currency: str(20).optional(),
    invoice_prefix: str(30).optional(),
  })
  .optional()
  .nullable();

const agencySettingsSchema = z.object({
  knowledge_pack: knowledgePackSchema.optional().nullable(),
  automations: z.record(z.string(), z.any()).optional().nullable(),
  voice_config: z
    .object({
      agencyName: z.string().max(120),
      signature: z.string().max(120),
      tone: z.string().max(60),
    })
    .optional()
    .nullable(),
  company_profile: companyProfileSchema,
  iq_company_id: str(120).optional().nullable(),
  iq_api_key_ref: str(120).optional().nullable(),
  min_budget: z.number().min(0).optional().nullable(),
  service_regions: z.array(str(120)).max(50).optional().nullable(),
  payment_terms_summary: str(2000).optional().nullable(),
  cancellation_summary: str(2000).optional().nullable(),
  review_url: z.string().url().max(500).optional().nullable().or(z.literal('')),
  reply_sla: str(300).optional().nullable(),
  integrations: z
    .object({
      paypal: z
        .object({
          enabled: z.boolean().optional(),
          client_id: str(200).optional(),
          client_secret_ref: str(120).optional(),
          webhook_id: str(120).optional(),
          sandbox: z.boolean().optional(),
        })
        .optional(),
      quickbooks: z
        .object({
          enabled: z.boolean().optional(),
          realm_id: str(120).optional(),
          company_name: str(200).optional(),
          access_token: str(2000).optional(),
          refresh_token: str(2000).optional(),
          token_expires_at: str(60).optional(),
          sandbox: z.boolean().optional(),
        })
        .optional(),
      google_calendar: calendarProviderSchema,
      microsoft_calendar: calendarProviderSchema,
      apple_calendar: calendarProviderSchema,
      ics_feed: z
        .object({
          enabled: z.boolean().optional(),
          token: str(120).optional(),
          sync_mode: calendarSyncModeSchema.optional(),
          include_tentative: z.boolean().optional(),
          last_synced_at: str(60).optional(),
        })
        .optional(),
      mailchimp: z
        .object({
          enabled: z.boolean().optional(),
          audience_id: str(120).optional(),
          server_prefix: str(20).optional(),
          api_key_ref: str(120).optional(),
        })
        .optional(),
      twilio: z
        .object({
          enabled: z.boolean().optional(),
          phone_number: str(60).optional(),
          account_sid_ref: str(120).optional(),
        })
        .optional(),
      zapier: z
        .object({
          enabled: z.boolean().optional(),
          webhook_url: str(500).optional(),
        })
        .optional(),
    })
    .optional()
    .nullable(),
}).strict();

/**
 * GET /api/agency-settings
 * Returns the current agency_settings row for the authenticated user.
 */
function redactIntegrationSecrets(integrations: unknown): Record<string, unknown> | null {
  if (!integrations || typeof integrations !== 'object') return null;
  const raw = integrations as Record<string, Record<string, unknown> | undefined>;
  const safe: Record<string, unknown> = {};
  for (const [provider, cfg] of Object.entries(raw)) {
    if (!cfg || typeof cfg !== 'object') continue;
    safe[provider] = {
      enabled: Boolean(cfg.enabled),
      sync_mode: cfg.sync_mode,
      sandbox: cfg.sandbox,
      realm_id: cfg.realm_id,
      company_name: cfg.company_name,
      calendar_id: cfg.calendar_id,
      account_label: cfg.account_label,
      apple_id: cfg.apple_id,
      include_tentative: cfg.include_tentative,
      conflict_blocking: cfg.conflict_blocking,
      last_synced_at: cfg.last_synced_at,
      audience_id: cfg.audience_id,
      server_prefix: cfg.server_prefix,
      phone_number: cfg.phone_number,
      connected: Boolean(
        cfg.enabled ||
          cfg.access_token ||
          cfg.refresh_token ||
          cfg.token ||
          cfg.client_id ||
          cfg.realm_id ||
          cfg.apple_id ||
          cfg.webhook_url
      ),
    };
  }
  return safe;
}

export async function GET(req: Request) {
  const { resolveTenantContext } = await import('@/lib/tenant');
  const ctx = await resolveTenantContext(req);
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!(ctx.isOwner || ctx.role === 'Mastermind' || ctx.role === 'Coordinator')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('agency_settings')
    .select('*')
    .eq('owner_id', ctx.ownerId)
    .single();

  if (error && error.code !== 'PGRST116') { // PGRST116 = no rows
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const sanitized = data
    ? {
        ...data,
        ...(data.integrations ? { integrations: redactIntegrationSecrets(data.integrations) } : {}),
      }
    : null;

  return NextResponse.json({ settings: sanitized });
}

/**
 * POST /api/agency-settings
 * Upserts agency_settings for the authenticated agency planner.
 */
export async function POST(req: Request) {
  const { resolveTenantContext } = await import('@/lib/tenant');
  const ctx = await resolveTenantContext(req);
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!(ctx.isOwner || ctx.role === 'Mastermind' || (ctx.role === 'Coordinator' && ctx.staffPermission === 'event_editor'))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const admin = getSupabaseAdmin();

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = agencySettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const upsertPayload: Record<string, unknown> = {
    owner_id: ctx.ownerId,
    agency_id: ctx.agencyId,
    updated_at: new Date().toISOString(),
  };
  if (parsed.data.automations !== undefined) {
    upsertPayload.iQue_automations = parsed.data.automations;
  }
  if (parsed.data.knowledge_pack !== undefined) {
    upsertPayload.knowledge_pack = parsed.data.knowledge_pack;
  }
  if (parsed.data.voice_config !== undefined) {
    upsertPayload.voice_config = parsed.data.voice_config;
  }
  const optionalFields = [
    'company_profile',
    'iq_company_id',
    'iq_api_key_ref',
    'min_budget',
    'service_regions',
    'payment_terms_summary',
    'cancellation_summary',
    'review_url',
    'reply_sla',
    'integrations',
  ] as const;
  for (const field of optionalFields) {
    if (parsed.data[field] !== undefined) {
      upsertPayload[field] = parsed.data[field];
    }
  }

  const { error } = await admin
    .from('agency_settings')
    .upsert(upsertPayload, { onConflict: 'owner_id' });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
