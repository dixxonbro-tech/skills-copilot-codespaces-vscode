import { NextResponse } from 'next/server';
import { getStripeServer } from '@/lib/stripe';
import { getSupabaseAdmin } from '@/lib/supabase';
import { resolveTenantContext } from '@/lib/tenant';
import { resolveAppOrigin, resolveSafeReturnUrl } from '@/lib/security';
import { z } from 'zod';

const depositSchema = z.object({
  eventId: z.string().uuid('Invalid event ID'),
  eventName: z.string().optional(),
  clientEmail: z.string().email('Invalid client email').optional().nullable().or(z.literal('')),
  // Accepted for backwards-compatibility with callers, but ignored server-side in favor of DB deposit_amount
  depositAmount: z.number().int().optional(),
  returnUrl: z.string().url().optional(),
});

/**
 * Event Deposit Checkout Session
 *
 * POST /api/checkout_sessions/event-deposit
 * Verifies caller ownership / client_email and reads `deposit_amount` exclusively from `events`.
 */
export async function POST(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const parsed = depositSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.format() },
        { status: 400 }
      );
    }

    const { eventId, returnUrl } = parsed.data;

    const admin = getSupabaseAdmin();
    const { data: ev } = await admin
      .from('events')
      .select('id, owner_id, agency_id, name, client_email, deposit_amount')
      .eq('id', eventId)
      .maybeSingle();

    if (!ev) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    const isAgencyMatch =
      ev.owner_id === ctx.ownerId ||
      (Boolean(ev.agency_id) && ev.agency_id === ctx.agencyId);
    const isClientMatch =
      Boolean(ctx.userEmail && ev.client_email) &&
      String(ev.client_email).trim().toLowerCase() === ctx.userEmail!.trim().toLowerCase();

    if (!isAgencyMatch && !isClientMatch) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const dbDepositDollars = Number(ev.deposit_amount ?? 0);
    const amountInCents = Math.round(dbDepositDollars * 100);
    if (!Number.isFinite(amountInCents) || amountInCents < 100) {
      return NextResponse.json(
        { error: 'Event has no valid deposit_amount configured (minimum $1.00)' },
        { status: 400 }
      );
    }

    const resolvedName = String(ev.name || parsed.data.eventName || 'Event');
    const resolvedEmail = ev.client_email ? String(ev.client_email) : parsed.data.clientEmail || undefined;

    const appOrigin = resolveAppOrigin(req);
    const resolvedBase = resolveSafeReturnUrl(returnUrl, appOrigin, appOrigin).replace(/\/$/, '');
    const successUrl = `${resolvedBase}/dashboard/events?deposit=success&event=${eventId}`;
    const cancelUrl = `${resolvedBase}/dashboard/events?deposit=canceled&event=${eventId}`;

    const stripe = getStripeServer();
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: resolvedEmail || undefined,
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `Event Deposit — ${resolvedName}`,
              description: 'Deposit payment to confirm your event booking with upQue.',
              metadata: {
                event_id: eventId,
                type: 'event_deposit',
              },
            },
            unit_amount: amountInCents,
          },
          quantity: 1,
        },
      ],
      metadata: {
        event_id: eventId,
        agency_id: String(ev.agency_id || ctx.agencyId),
        payment_type: 'event_deposit',
      },
      success_url: successUrl,
      cancel_url: cancelUrl,
    });

    return NextResponse.json({
      sessionId: session.id,
      url: session.url,
      depositAmount: dbDepositDollars,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create checkout session';
    console.error('[Event Deposit] Error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
