import '@/lib/mongodb';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { getMongoDb, isMongoConfigured } from '@/lib/mongodb';
import {
  decodePayPalCustomId,
  resolvePayPalCredentials,
  verifyPayPalWebhookSignature,
} from '@/lib/paypal';
import { logger } from '@/lib/logger';
import type { TenantIntegrationConfig } from '@/lib/ique-orchestration';

/**
 * POST /api/webhooks/paypal
 *
 * Verifies PayPal webhook signatures, records captured `payments` idempotently,
 * settles `invoices` (paid/partial) and releases `vendor_splits`, and promotes
 * `events` from `prospect` -> `engaged` when an event deposit clears.
 */
export async function POST(req: Request) {
  const rawBody = await req.text();
  let event: {
    id?: string;
    event_type?: string;
    resource?: {
      id?: string;
      custom_id?: string;
      amount?: { value?: string; currency_code?: string };
      purchase_units?: Array<{
        custom_id?: string;
        amount?: { value?: string };
        payments?: { captures?: Array<{ id?: string; amount?: { value?: string } }> };
      }>;
    };
  };

  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const customRaw =
    event.resource?.custom_id ||
    event.resource?.purchase_units?.[0]?.custom_id ||
    null;
  const meta = decodePayPalCustomId(customRaw);

  let tenantIntegrations: TenantIntegrationConfig | null = null;
  if (meta.agencyId && isMongoConfigured()) {
    const db = await getMongoDb();
    const settings = await db.collection('agency_settings').findOne({
      $or: [{ agency_id: meta.agencyId }, { owner_id: meta.agencyId }],
    });
    if (settings?.integrations) {
      tenantIntegrations = settings.integrations as TenantIntegrationConfig;
    }
  }

  const creds = resolvePayPalCredentials(tenantIntegrations);
  if (!creds?.webhookId) {
    return NextResponse.json({ error: 'PayPal webhook secret not configured' }, { status: 500 });
  }

  const validSig = await verifyPayPalWebhookSignature(creds, req.headers, rawBody);
  if (!validSig) {
    return NextResponse.json({ error: 'Invalid PayPal webhook signature' }, { status: 400 });
  }

  const eventType = event.event_type ?? '';
  logger.info('[PayPal Webhook]', `Verified ${eventType}`);

  if (eventType !== 'PAYMENT.CAPTURE.COMPLETED' && eventType !== 'CHECKOUT.ORDER.COMPLETED') {
    return NextResponse.json({ received: true, ignored: eventType });
  }

  const db = getSupabaseAdmin();
  const captureId =
    event.resource?.id ||
    event.resource?.purchase_units?.[0]?.payments?.captures?.[0]?.id ||
    event.id ||
    crypto.randomUUID();
  const amountStr =
    event.resource?.amount?.value ||
    event.resource?.purchase_units?.[0]?.payments?.captures?.[0]?.amount?.value ||
    event.resource?.purchase_units?.[0]?.amount?.value ||
    '0';
  const amountPaid = Number.parseFloat(amountStr) || 0;

  if (meta.paymentType === 'event_deposit' && meta.eventId) {
    const { data: existingDeposit } = await db
      .from('payments')
      .select('id')
      .eq('transaction_id', captureId)
      .maybeSingle();

    if (!existingDeposit) {
      await db
        .from('events')
        .update({
          pipeline_stage: 'engaged',
          deposit_status: 'confirmed',
          deposit_confirmed_at: new Date().toISOString(),
          portal_created: true,
          vendors_assigned: true,
        })
        .eq('id', meta.eventId);

      await db.from('event_portals').upsert(
        {
          event_id: meta.eventId,
          created_at: new Date().toISOString(),
          status: 'active',
        },
        { onConflict: 'event_id' }
      );

      await db.from('payments').insert({
        event_id: meta.eventId,
        agency_id: meta.agencyId,
        amount_paid: amountPaid,
        payment_method: 'paypal',
        transaction_id: captureId,
      });
    }
  } else if (meta.invoiceId) {
    const { data: existing } = await db
      .from('payments')
      .select('id')
      .eq('transaction_id', captureId)
      .maybeSingle();

    if (!existing) {
      const { data: invoice } = await db
        .from('invoices')
        .select('id, agency_id, event_id, total_amount')
        .eq('id', meta.invoiceId)
        .maybeSingle();

      if (invoice) {
        await db.from('payments').insert({
          invoice_id: invoice.id,
          agency_id: meta.agencyId ?? invoice.agency_id,
          amount_paid: amountPaid,
          payment_method: 'paypal',
          transaction_id: captureId,
        });

        const { data: allPayments } = await db
          .from('payments')
          .select('amount_paid')
          .eq('invoice_id', invoice.id);

        const totalPaid = (allPayments ?? []).reduce((s, p) => s + Number(p.amount_paid ?? 0), 0);
        const invoiceTotal = Number(invoice.total_amount ?? 0);
        const settled = invoiceTotal > 0 ? totalPaid >= invoiceTotal : true;

        await db
          .from('invoices')
          .update({ status: settled ? 'paid' : 'partial' })
          .eq('id', invoice.id);

        if (settled && invoice.event_id) {
          await db
            .from('vendor_splits')
            .update({ status: 'processing' })
            .eq('event_id', invoice.event_id)
            .eq('status', 'pending');
        }
      }
    }
  }

  return NextResponse.json({ received: true, captureId });
}
