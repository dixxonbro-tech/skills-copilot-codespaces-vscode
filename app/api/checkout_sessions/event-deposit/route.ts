import { NextResponse } from 'next/server';
import { getStripeServer } from '@/lib/stripe';

/**
 * Event Deposit Checkout Session
 *
 * Creates a Stripe Checkout session for an event deposit payment.
 * On successful payment, the Stripe webhook will promote the event
 * from "Prospect" → "Engaged" status in the pipeline.
 *
 * POST /api/checkout_sessions/event-deposit
 * Body: { eventId, eventName, clientEmail, depositAmount (in cents), returnUrl }
 */

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { eventId, eventName, clientEmail, depositAmount, returnUrl } = body;

    if (!eventId || !depositAmount) {
      return NextResponse.json(
        { error: 'Missing required fields: eventId, depositAmount' },
        { status: 400 }
      );
    }

    const stripe = getStripeServer();

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: clientEmail || undefined,
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `Event Deposit — ${eventName || 'Event'}`,
              description: `Deposit payment to confirm your event booking with Zyntune.`,
              metadata: {
                event_id: eventId,
                type: 'event_deposit',
              },
            },
            unit_amount: depositAmount,
          },
          quantity: 1,
        },
      ],
      metadata: {
        event_id: eventId,
        payment_type: 'event_deposit',
      },
      success_url: `${returnUrl || process.env.NEXT_PUBLIC_SITE_URL || 'https://zyntune.site'}/dashboard/events?deposit=success&event=${eventId}`,
      cancel_url: `${returnUrl || process.env.NEXT_PUBLIC_SITE_URL || 'https://zyntune.site'}/dashboard/events?deposit=canceled&event=${eventId}`,
    });

    return NextResponse.json({
      sessionId: session.id,
      url: session.url,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create checkout session';
    console.error('[Event Deposit] Error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
