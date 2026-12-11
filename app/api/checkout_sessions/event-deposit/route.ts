import { NextResponse } from 'next/server';
import { getStripeServer } from '@/lib/stripe';
import { getSupabaseAdmin } from '@/lib/supabase';
import { z } from 'zod';

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

async function getUser(req: Request) {
  const admin = getSupabaseAdmin();
  const { data: { user }, error } = await admin.auth.getUser(getToken(req));
  if (error || !user) return null;
  return user;
}

const depositSchema = z.object({
  eventId: z.string().uuid("Invalid event ID"),
  eventName: z.string().optional(),
  clientEmail: z.string().email("Invalid client email").optional().nullable().or(z.literal('')),
  depositAmount: z.number().int().min(100, "Minimum deposit is $1.00").max(10000000, "Maximum deposit exceeded"),
  returnUrl: z.string().url().optional()
});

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
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const parsed = depositSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
    }

    const { eventId, eventName, clientEmail, depositAmount, returnUrl } = parsed.data;

    // Tenant ownership verification: only event owner, tenant member, or booked client may initiate deposit checkout
    const admin = getSupabaseAdmin();
    const { data: ev } = await admin
      .from('events')
      .select('id, owner_id, client_email')
      .eq('id', eventId)
      .maybeSingle();

    if (!ev) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }
    const isOwnerMatch = ev.owner_id === user.id;
    const isClientMatch =
      Boolean(user.email && ev.client_email) &&
      String(ev.client_email).toLowerCase() === String(user.email).toLowerCase();
    if (!isOwnerMatch && !isClientMatch) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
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
              description: `Deposit payment to confirm your event booking with upQue.`,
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
      success_url: `${returnUrl || process.env.NEXT_PUBLIC_SITE_URL || 'https://upque.app'}/dashboard/events?deposit=success&event=${eventId}`,
      cancel_url: `${returnUrl || process.env.NEXT_PUBLIC_SITE_URL || 'https://upque.app'}/dashboard/events?deposit=canceled&event=${eventId}`,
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
