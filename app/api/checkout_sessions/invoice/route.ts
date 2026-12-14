import { NextResponse } from 'next/server';
import { getStripeServer } from '@/lib/stripe';
import { getSupabaseAdmin } from '@/lib/supabase';
import { resolveTenantContext } from '@/lib/tenant';
import { resolveAppOrigin, resolveSafeReturnUrl } from '@/lib/security';
import { z } from 'zod';

const invoiceSchema = z.object({
  invoiceId: z.string().uuid('Invalid invoice ID'),
  clientEmail: z.string().email('Invalid client email').optional().nullable().or(z.literal('')),
  clientName: z.string().optional(),
  returnUrl: z.string().url().optional(),
});

/**
 * Invoice Payment Checkout Session
 *
 * Creates a Stripe Checkout session for a client invoice. The amount is always
 * computed server-side as (invoice total − payments already recorded), so the
 * client cannot choose what to pay.
 *
 * The metadata written here is what the Stripe webhook's invoice branch reads
 * (`app/api/webhooks/stripe/route.ts` → checkout.session.completed):
 *   session.metadata        → { payment_type: 'invoice', invoice_id, agency_id }
 *   payment_intent.metadata → client_email / client_name / event_name, used by
 *                             the payment_intent.succeeded case to email a receipt
 *
 * POST /api/checkout_sessions/invoice
 * Body: { invoiceId, clientEmail?, clientName?, returnUrl? }
 */
export async function POST(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const parsed = invoiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
    }

    const { invoiceId, clientEmail, clientName, returnUrl } = parsed.data;
    const db = getSupabaseAdmin();

    const { data: invoice, error: invoiceError } = await db
      .from('invoices')
      .select('id, agency_id, owner_id, event_id, invoice_number, status, total_amount')
      .eq('id', invoiceId)
      .maybeSingle();

    if (invoiceError) {
      return NextResponse.json({ error: 'Failed to load invoice' }, { status: 500 });
    }
    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    let eventRecord: { owner_id?: string | null; agency_id?: string | null; name?: string | null; client_name?: string | null; client_email?: string | null } | null = null;
    if (invoice.event_id) {
      const { data: event } = await db
        .from('events')
        .select('owner_id, agency_id, name, client_name, client_email')
        .eq('id', invoice.event_id)
        .maybeSingle();
      eventRecord = event;
    }

    const isAgencyMember =
      invoice.owner_id === ctx.ownerId ||
      (Boolean(invoice.agency_id) && invoice.agency_id === ctx.agencyId) ||
      eventRecord?.owner_id === ctx.ownerId ||
      (Boolean(eventRecord?.agency_id) && eventRecord!.agency_id === ctx.agencyId);
    const isInvoiceClient =
      Boolean(ctx.userEmail && eventRecord?.client_email) &&
      String(eventRecord!.client_email).trim().toLowerCase() === ctx.userEmail!.trim().toLowerCase();
    if (!isAgencyMember && !isInvoiceClient) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (invoice.status === 'paid') {
      return NextResponse.json({ error: 'Invoice is already paid' }, { status: 409 });
    }

    // Balance due = total − everything already recorded against this invoice.
    const { data: payments } = await db
      .from('payments')
      .select('amount_paid')
      .eq('invoice_id', invoice.id);

    const totalPaid = (payments ?? []).reduce((sum, p) => sum + Number(p.amount_paid ?? 0), 0);
    const balanceDue = Number(invoice.total_amount ?? 0) - totalPaid;
    const amountInCents = Math.round(balanceDue * 100);

    if (amountInCents < 100) {
      return NextResponse.json(
        { error: 'Nothing left to pay on this invoice' },
        { status: 409 }
      );
    }

    // The event supplies the line-item label and the receipt recipient when the
    // caller does not pass one explicitly.
    let eventName: string | undefined = eventRecord?.name ?? undefined;
    let resolvedEmail = clientEmail || eventRecord?.client_email || undefined;
    let resolvedName = clientName || eventRecord?.client_name || undefined;
    void eventName;
    eventName = eventRecord?.name ?? undefined;
    resolvedEmail = (clientEmail || undefined) ?? eventRecord?.client_email ?? undefined;
    resolvedName = (clientName || undefined) ?? eventRecord?.client_name ?? undefined;

    const appOrigin = resolveAppOrigin(req);
    const safeBase = resolveSafeReturnUrl(returnUrl, appOrigin, appOrigin).replace(/\/$/, '');
    const stripe = getStripeServer();

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: resolvedEmail,
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `Invoice ${invoice.invoice_number}`,
              description: eventName
                ? `Payment for ${eventName}`
                : 'Invoice payment',
              metadata: {
                invoice_id: invoice.id,
                type: 'invoice',
              },
            },
            unit_amount: amountInCents,
          },
          quantity: 1,
        },
      ],
      metadata: {
        payment_type: 'invoice',
        invoice_id: invoice.id,
        agency_id: invoice.agency_id ?? ctx.agencyId,
      },
      payment_intent_data: {
        metadata: {
          payment_type: 'invoice',
          invoice_id: invoice.id,
          agency_id: invoice.agency_id ?? ctx.agencyId,
          client_email: resolvedEmail ?? '',
          client_name: resolvedName ?? '',
          event_name: eventName ?? '',
        },
      },
      success_url: `${safeBase}/dashboard/financials?invoice=success&id=${invoice.id}`,
      cancel_url: `${safeBase}/dashboard/financials?invoice=canceled&id=${invoice.id}`,
    });

    return NextResponse.json({
      sessionId: session.id,
      url: session.url,
      amountDue: balanceDue,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create checkout session';
    console.error('[Invoice Checkout] Error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
