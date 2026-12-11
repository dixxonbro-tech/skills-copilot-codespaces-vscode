import '@/lib/mongodb';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { getMongoDb, isMongoConfigured, resolveIQueTenant } from '@/lib/mongodb';
import {
  buildQuickBooksInvoicePayload,
  buildQuickBooksPaymentPayload,
  buildQuickBooksVendorBillPayload,
  getQuickBooksAppCreds,
  postQuickBooksEntity,
  refreshQuickBooksToken,
} from '@/lib/quickbooks';
import { z } from 'zod';

const syncSchema = z
  .object({
    syncTypes: z
      .array(z.enum(['invoices', 'payments', 'vendor_splits']))
      .min(1)
      .default(['invoices', 'payments', 'vendor_splits']),
    eventId: z.string().min(1).max(120).optional(),
    dryRun: z.boolean().optional().default(false),
  })
  .strict();

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

/**
 * POST /api/integrations/quickbooks/sync
 *
 * Syncs agency-scoped settled payments (Stripe/PayPal), approved invoices/change orders,
 * and vendor_splits (1099 payouts) to QuickBooks Online Accounting v3.
 */
export async function POST(req: Request) {
  const admin = getSupabaseAdmin();
  const { data: { user }, error: authErr } = await admin.auth.getUser(getToken(req));
  if (authErr || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = syncSchema.safeParse(body);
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

  let qboCfg = tenant.integrations?.quickbooks;
  if (!parsed.data.dryRun && (!qboCfg?.enabled || !qboCfg.access_token || !qboCfg.realm_id)) {
    return NextResponse.json(
      { error: 'QuickBooks is not connected for this agency' },
      { status: 400 }
    );
  }

  if (!isMongoConfigured()) {
    return NextResponse.json({ success: true, mode: 'dev-mock', synced: { invoices: 0, payments: 0, vendor_splits: 0 } });
  }

  const db = await getMongoDb();

  // Refresh access token if expired or within 5 minutes of expiry
  if (
    !parsed.data.dryRun &&
    qboCfg?.refresh_token &&
    qboCfg.token_expires_at &&
    new Date(qboCfg.token_expires_at).getTime() < Date.now() + 5 * 60_000
  ) {
    const appCreds = getQuickBooksAppCreds();
    if (appCreds) {
      const refreshed = await refreshQuickBooksToken(appCreds, qboCfg.refresh_token);
      qboCfg = {
        ...qboCfg,
        access_token: refreshed.access_token,
        refresh_token: refreshed.refresh_token,
        token_expires_at: new Date(Date.now() + refreshed.expires_in * 1000).toISOString(),
      };
      await db.collection('agency_settings').updateOne(
        { owner_id: tenant.ownerId },
        { $set: { 'integrations.quickbooks': qboCfg, updated_at: new Date().toISOString() } }
      );
    }
  }

  const scope = {
    $or: [{ agency_id: tenant.agencyId }, { owner_id: tenant.ownerId }],
    ...(parsed.data.eventId ? { event_id: parsed.data.eventId } : {}),
  };

  const results = {
    invoices: { count: 0, errors: [] as string[] },
    payments: { count: 0, errors: [] as string[] },
    vendor_splits: { count: 0, errors: [] as string[] },
  };

  if (parsed.data.syncTypes.includes('invoices')) {
    const invoices = await db.collection('invoices').find({ ...scope, qbo_synced_at: { $exists: false } }).limit(25).toArray();
    for (const inv of invoices) {
      const payload = buildQuickBooksInvoicePayload(inv);
      if (parsed.data.dryRun) {
        results.invoices.count += 1;
        continue;
      }
      const r = await postQuickBooksEntity({ cfg: qboCfg!, entity: 'invoice', payload });
      if (r.ok) {
        results.invoices.count += 1;
        await db.collection('invoices').updateOne({ _id: inv._id }, { $set: { qbo_id: r.id, qbo_synced_at: new Date().toISOString() } });
      } else if (r.error) {
        results.invoices.errors.push(r.error);
      }
    }
  }

  if (parsed.data.syncTypes.includes('payments')) {
    const payments = await db.collection('payments').find({ ...scope, qbo_synced_at: { $exists: false } }).limit(25).toArray();
    for (const pay of payments) {
      const payload = buildQuickBooksPaymentPayload(pay);
      if (parsed.data.dryRun) {
        results.payments.count += 1;
        continue;
      }
      const r = await postQuickBooksEntity({ cfg: qboCfg!, entity: 'payment', payload });
      if (r.ok) {
        results.payments.count += 1;
        await db.collection('payments').updateOne({ _id: pay._id }, { $set: { qbo_id: r.id, qbo_synced_at: new Date().toISOString() } });
      } else if (r.error) {
        results.payments.errors.push(r.error);
      }
    }
  }

  if (parsed.data.syncTypes.includes('vendor_splits')) {
    const splits = await db.collection('vendor_splits').find({ ...scope, qbo_synced_at: { $exists: false } }).limit(25).toArray();
    for (const sp of splits) {
      const payload = buildQuickBooksVendorBillPayload(sp);
      if (parsed.data.dryRun) {
        results.vendor_splits.count += 1;
        continue;
      }
      const r = await postQuickBooksEntity({ cfg: qboCfg!, entity: 'bill', payload });
      if (r.ok) {
        results.vendor_splits.count += 1;
        await db.collection('vendor_splits').updateOne({ _id: sp._id }, { $set: { qbo_id: r.id, qbo_synced_at: new Date().toISOString() } });
      } else if (r.error) {
        results.vendor_splits.errors.push(r.error);
      }
    }
  }

  await db.collection('activity_log').insertOne({
    id: crypto.randomUUID(),
    agency_id: tenant.agencyId,
    user_id: user.id,
    type: 'quickbooks_sync',
    dryRun: parsed.data.dryRun,
    results,
    created_at: new Date().toISOString(),
  });

  return NextResponse.json({ success: true, dryRun: parsed.data.dryRun, results });
}
