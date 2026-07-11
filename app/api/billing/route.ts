/**
 * app/api/billing/route.ts
 *
 * GET  /api/billing           — Returns subscription status, plan, and invoices
 * POST /api/billing/portal    — Creates a Stripe Customer Portal session
 * POST /api/billing/checkout  — Creates a Stripe Checkout session for plan change
 */

import { NextResponse } from 'next/server';
import { getStripeServer } from '@/lib/stripe';
import { getSupabaseAdmin } from '@/lib/supabase';
import { z } from 'zod';

const billingSchema = z.object({
  action: z.enum(['portal', 'checkout', 'cancel', 'resume']),
  planKey: z.enum(['starter', 'professional', 'enterprise']).optional(),
}).strict();

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://zyntune.site';

// ── Price ID → tier mapping (real Stripe price IDs) ──────────────────────────
export const PRICE_MAP = {
  starter:      { priceId: 'price_1TNNibQLq1KxvQLQSXXPAfDO', name: 'Starter',      amount: 4900  },
  professional: { priceId: 'price_1TNNipQLq1KxvQLQ2zfxrnLs', name: 'Professional', amount: 14900 },
  enterprise:   { priceId: 'price_1TNNj0QLq1KxvQLQJDMwTrOL', name: 'Enterprise',   amount: 39900 },
} as const;

export type PlanKey = keyof typeof PRICE_MAP;

function tierFromPriceId(priceId: string): PlanKey | null {
  for (const [key, val] of Object.entries(PRICE_MAP)) {
    if (val.priceId === priceId) return key as PlanKey;
  }
  return null;
}

async function getAuthedUser(req: Request) {
  const token = (req.headers.get('authorization') ?? '').replace('Bearer ', '');
  if (!token) return null;
  const admin = getSupabaseAdmin();
  const { data: { user } } = await admin.auth.getUser(token);
  return user ?? null;
}

// ── GET /api/billing — subscription info + invoices ───────────────────────────
export async function GET(req: Request) {
  const user = await getAuthedUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const admin = getSupabaseAdmin();
  const { data: agency } = await admin
    .from('agencies')
    .select('stripe_customer_id, stripe_subscription_id, subscription_tier, subscription_status, subscription_period_end')
    .eq('owner_id', user.id)
    .single();

  if (!agency?.stripe_customer_id) {
    return NextResponse.json({ subscription: null, invoices: [], paymentMethod: null });
  }

  const stripe = getStripeServer();

  try {
    // Fetch subscription
    let subscription = null;
    if (agency.stripe_subscription_id) {
      const sub = await stripe.subscriptions.retrieve(agency.stripe_subscription_id, {
        expand: ['default_payment_method', 'items.data.price.product'],
      });
      const priceId = sub.items.data[0]?.price.id;
      subscription = {
        id: sub.id,
        status: sub.status,
        planKey: tierFromPriceId(priceId ?? ''),
        planName: (sub.items.data[0]?.price.product as { name?: string })?.name ?? 'Unknown',
        amount: sub.items.data[0]?.price.unit_amount ?? 0,
        interval: sub.items.data[0]?.price.recurring?.interval ?? 'month',
        currentPeriodEnd: new Date((sub as unknown as { current_period_end: number }).current_period_end * 1000).toISOString(),
        cancelAtPeriodEnd: sub.cancel_at_period_end,
      };
    }

    // Fetch invoices (last 12)
    const invoiceList = await stripe.invoices.list({
      customer: agency.stripe_customer_id,
      limit: 12,
    });
    const invoices = invoiceList.data.map(inv => ({
      id: inv.id,
      number: inv.number,
      date: new Date(inv.created * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      amount: inv.amount_paid,
      currency: inv.currency,
      status: inv.status,
      pdf: inv.invoice_pdf,
      description: inv.lines.data[0]?.description ?? 'Zyntune subscription',
    }));

    // Fetch default payment method
    let paymentMethod = null;
    const customer = await stripe.customers.retrieve(agency.stripe_customer_id, {
      expand: ['invoice_settings.default_payment_method'],
    });
    if (!customer.deleted) {
      const pm = customer.invoice_settings?.default_payment_method;
      if (pm && typeof pm === 'object' && pm.type === 'card') {
        paymentMethod = {
          brand: pm.card?.brand ?? 'card',
          last4: pm.card?.last4 ?? '****',
          expMonth: pm.card?.exp_month,
          expYear: pm.card?.exp_year,
        };
      }
    }

    return NextResponse.json({ subscription, invoices, paymentMethod });
  } catch (err) {
    console.error('[GET /api/billing]', err);
    return NextResponse.json({ error: 'Failed to fetch billing info' }, { status: 500 });
  }
}

// ── POST /api/billing — handles portal and checkout sub-actions ───────────────
export async function POST(req: Request) {
  const user = await getAuthedUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const admin = getSupabaseAdmin();
  const { data: agency } = await admin
    .from('agencies')
    .select('stripe_customer_id, stripe_subscription_id')
    .eq('owner_id', user.id)
    .single();

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = billingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const { action, planKey } = parsed.data as { action: 'portal' | 'checkout' | 'cancel' | 'resume'; planKey?: PlanKey };
  const stripe = getStripeServer();

  try {
    // ── Customer Portal (manage payment method, cancel, view invoices) ────
    if (action === 'portal') {
      if (!agency?.stripe_customer_id) {
        return NextResponse.json({ error: 'No billing account found' }, { status: 400 });
      }
      const session = await stripe.billingPortal.sessions.create({
        customer: agency.stripe_customer_id,
        return_url: `${APP_URL}/dashboard/settings/billing`,
      });
      return NextResponse.json({ url: session.url });
    }

    // ── New checkout (upgrade / subscribe) ────────────────────────────────
    if (action === 'checkout') {
      if (!planKey || !PRICE_MAP[planKey]) {
        return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
      }
      const priceId = PRICE_MAP[planKey].priceId;

      // If already a customer, use subscription update flow
      if (agency?.stripe_subscription_id) {
        const sub = await stripe.subscriptions.retrieve(agency.stripe_subscription_id);
        const itemId = sub.items.data[0]?.id;
        await stripe.subscriptions.update(agency.stripe_subscription_id, {
          items: [{ id: itemId, price: priceId }],
          proration_behavior: 'create_prorations',
        });
        return NextResponse.json({ success: true, message: 'Plan updated' });
      }

      // Brand new subscriber — create checkout session
      const sessionParams: Parameters<typeof stripe.checkout.sessions.create>[0] = {
        payment_method_types: ['card'],
        line_items: [{ price: priceId, quantity: 1 }],
        mode: 'subscription',
        success_url: `${APP_URL}/dashboard/settings/billing?success=1`,
        cancel_url: `${APP_URL}/dashboard/settings/billing`,
        allow_promotion_codes: true,
        billing_address_collection: 'required',
      };
      if (agency?.stripe_customer_id) {
        sessionParams.customer = agency.stripe_customer_id;
      } else {
        const { data: profile } = await admin.from('profiles').select('email').eq('id', user.id).single();
        if (profile?.email) sessionParams.customer_email = profile.email;
      }

      const session = await stripe.checkout.sessions.create(sessionParams);
      return NextResponse.json({ url: session.url });
    }

    // ── Cancel at period end ──────────────────────────────────────────────
    if (action === 'cancel') {
      if (!agency?.stripe_subscription_id) {
        return NextResponse.json({ error: 'No active subscription' }, { status: 400 });
      }
      await stripe.subscriptions.update(agency.stripe_subscription_id, {
        cancel_at_period_end: true,
      });
      return NextResponse.json({ success: true });
    }

    // ── Resume (undo cancel) ──────────────────────────────────────────────
    if (action === 'resume') {
      if (!agency?.stripe_subscription_id) {
        return NextResponse.json({ error: 'No active subscription' }, { status: 400 });
      }
      await stripe.subscriptions.update(agency.stripe_subscription_id, {
        cancel_at_period_end: false,
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Server error';
    console.error('[POST /api/billing]', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
