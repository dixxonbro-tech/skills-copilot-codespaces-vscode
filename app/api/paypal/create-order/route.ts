import '@/lib/mongodb';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { resolveIQueTenant, getMongoDb, isMongoConfigured } from '@/lib/mongodb';
import { createPayPalOrder, encodePayPalCustomId, resolvePayPalCredentials } from '@/lib/paypal';
import { resolveSafeReturnUrl } from '@/lib/security';
import { z } from 'zod';

const createOrderSchema = z
  .object({
    payment_type: z.enum(['event_deposit', 'invoice']),
    event_id: z.string().min(1).max(120).optional(),
    invoice_id: z.string().min(1).max(120).optional(),
    amount_cents: z.number().int().min(100).max(50000000).optional(),
    return_url: z.string().url().optional(),
    cancel_url: z.string().url().optional(),
  })
  .strict();

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

/**
 * POST /api/paypal/create-order
 *
 * Parallel PayPal deposit/invoice checkout alongside Stripe Checkout Sessions.
 * Computes invoice balances server-side so callers cannot tamper with amounts.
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

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.format() },
      { status: 400 }
    );
  }

  const tenant = await resolveIQueTenant({ id: user.id, email: user.email });
  const creds = resolvePayPalCredentials(tenant.integrations);
  if (!creds) {
    return NextResponse.json(
      { error: 'PayPal integration is not configured for this agency' },
      { status: 503 }
    );
  }

  const { payment_type, event_id, invoice_id, amount_cents, return_url, cancel_url } = parsed.data;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://upque.app';

  let amountInCents = amount_cents ?? 0;
  let description = 'upQue Event Payment';
  let resolvedEventId = event_id;

  if (payment_type === 'invoice') {
    if (!invoice_id) {
      return NextResponse.json({ error: 'invoice_id is required for invoice orders' }, { status: 400 });
    }
    const { data: invoice } = await admin
      .from('invoices')
      .select('id, agency_id, owner_id, event_id, invoice_number, status, total_amount')
      .eq('id', invoice_id)
      .maybeSingle();

    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }
    let authorized =
      invoice.owner_id === tenant.ownerId || invoice.agency_id === tenant.agencyId;
    if (!authorized && invoice.event_id && user.email) {
      const { data: ev } = await admin
        .from('events')
        .select('client_email')
        .eq('id', invoice.event_id)
        .maybeSingle();
      authorized =
        Boolean(ev?.client_email) &&
        String(ev!.client_email).toLowerCase() === String(user.email).toLowerCase();
    }
    if (!authorized) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    if (invoice.status === 'paid') {
      return NextResponse.json({ error: 'Invoice is already paid' }, { status: 409 });
    }

    const { data: payments } = await admin
      .from('payments')
      .select('amount_paid')
      .eq('invoice_id', invoice.id);
    const totalPaid = (payments ?? []).reduce((s, p) => s + Number(p.amount_paid ?? 0), 0);
    const balanceDue = Number(invoice.total_amount ?? 0) - totalPaid;
    amountInCents = Math.round(balanceDue * 100);
    if (amountInCents < 100) {
      return NextResponse.json({ error: 'No remaining balance on this invoice' }, { status: 409 });
    }
    resolvedEventId = resolvedEventId ?? invoice.event_id ?? undefined;
    description = `Invoice ${String(invoice.invoice_number ?? invoice.id)}`;
  } else {
    if (!event_id) {
      return NextResponse.json({ error: 'event_id is required for event_deposit orders' }, { status: 400 });
    }
    if (isMongoConfigured()) {
      const db = await getMongoDb();
      const ev = await db.collection('events').findOne({
        id: event_id,
        $or: [{ agency_id: tenant.agencyId }, { owner_id: tenant.ownerId }],
      });
      if (!ev) {
        return NextResponse.json({ error: 'Event not found for tenant' }, { status: 404 });
      }
      const dbAmountCents = Math.round(Number(ev.deposit_amount ?? 0) * 100);
      if (!Number.isFinite(dbAmountCents) || dbAmountCents < 100) {
        return NextResponse.json(
          { error: 'Event has no valid deposit_amount configured (minimum $1.00)' },
          { status: 400 }
        );
      }
      amountInCents = dbAmountCents;
      description = `Event Deposit — ${String(ev.name ?? 'Event')}`;
    } else if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        { error: 'Database unavailable to verify deposit amount' },
        { status: 503 }
      );
    } else if (amountInCents < 100) {
      return NextResponse.json({ error: 'Minimum deposit is $1.00 (100 cents)' }, { status: 400 });
    }
  }

  try {
    const customId = encodePayPalCustomId({
      paymentType: payment_type,
      agencyId: tenant.agencyId,
      eventId: resolvedEventId,
      invoiceId: invoice_id,
    });
    const defaultReturn =
      payment_type === 'invoice'
        ? `${appUrl}/dashboard/financials?paypal=success&id=${invoice_id}`
        : `${appUrl}/dashboard/events?deposit=success&provider=paypal&event=${resolvedEventId}`;
    const defaultCancel =
      payment_type === 'invoice'
        ? `${appUrl}/dashboard/financials?paypal=canceled&id=${invoice_id}`
        : `${appUrl}/dashboard/events?deposit=canceled&provider=paypal&event=${resolvedEventId}`;

    const order = await createPayPalOrder(creds, {
      amountDollars: (amountInCents / 100).toFixed(2),
      description,
      customId,
      referenceId: invoice_id || resolvedEventId || tenant.agencyId,
      returnUrl: resolveSafeReturnUrl(return_url, defaultReturn, appUrl),
      cancelUrl: resolveSafeReturnUrl(cancel_url, defaultCancel, appUrl),
    });

    return NextResponse.json({
      orderId: order.orderId,
      approvalUrl: order.approvalUrl,
      status: order.status,
      amountDue: amountInCents / 100,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to create PayPal order';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
