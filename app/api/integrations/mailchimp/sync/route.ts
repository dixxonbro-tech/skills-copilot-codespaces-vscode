import '@/lib/mongodb';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { getMongoDb, isMongoConfigured, resolveIQueTenant } from '@/lib/mongodb';
import {
  deriveMailchimpLifecycleTags,
  resolveMailchimpCreds,
  upsertMailchimpContact,
} from '@/lib/mailchimp';
import { z } from 'zod';

const mailchimpSyncSchema = z
  .object({
    dryRun: z.boolean().optional().default(false),
    contactIds: z.array(z.string().min(1)).max(100).optional(),
  })
  .strict();

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

/**
 * POST /api/integrations/mailchimp/sync
 *
 * Syncs `booking_leads` and `crm_contacts` scoped to the caller's agency
 * into Mailchimp with lifecycle tags derived from `iQue_automations`.
 */
export async function POST(req: Request) {
  const admin = getSupabaseAdmin();
  const { data: { user }, error } = await admin.auth.getUser(getToken(req));
  if (error || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = mailchimpSyncSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.format() },
      { status: 400 }
    );
  }

  const tenant = await resolveIQueTenant({ id: user.id, email: user.email });
  if (tenant.userRole !== 'Mastermind' && tenant.userRole !== 'Coordinator') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const creds = resolveMailchimpCreds(tenant.integrations);
  if (!parsed.data.dryRun && !creds) {
    return NextResponse.json({ error: 'Mailchimp integration not configured' }, { status: 400 });
  }

  if (!isMongoConfigured()) {
    return NextResponse.json({ success: true, mode: 'dev-mock', synced: 0 });
  }

  const db = await getMongoDb();
  const scope = {
    $or: [{ agency_id: tenant.agencyId }, { owner_id: tenant.ownerId }],
    ...(parsed.data.contactIds?.length ? { id: { $in: parsed.data.contactIds } } : {}),
  };

  const [leads, contacts] = await Promise.all([
    db.collection('booking_leads').find(scope).limit(50).toArray(),
    db.collection('crm_contacts').find(scope).limit(50).toArray(),
  ]);

  let synced = 0;
  const preview: Array<{ email: string; tags: string[] }> = [];

  for (const record of [...leads, ...contacts]) {
    const email = String(record.email ?? '').trim().toLowerCase();
    if (!email) continue;
    const tags = deriveMailchimpLifecycleTags(record, tenant.automations);
    const fullName = String(record.name ?? '').trim().split(/\s+/);
    const firstName = String(record.first_name ?? fullName[0] ?? '');
    const lastName = String(record.last_name ?? fullName.slice(1).join(' ') ?? '');

    if (parsed.data.dryRun) {
      preview.push({ email, tags });
      synced += 1;
      continue;
    }

    const r = await upsertMailchimpContact(creds!, { email, firstName, lastName, tags });
    if (r.ok) synced += 1;
  }

  await db.collection('activity_log').insertOne({
    id: crypto.randomUUID(),
    agency_id: tenant.agencyId,
    user_id: user.id,
    type: 'mailchimp_sync',
    synced,
    dryRun: parsed.data.dryRun,
    created_at: new Date().toISOString(),
  });

  return NextResponse.json({
    success: true,
    dryRun: parsed.data.dryRun,
    synced,
    ...(parsed.data.dryRun ? { preview } : {}),
  });
}
