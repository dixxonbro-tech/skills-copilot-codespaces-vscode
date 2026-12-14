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
import {
  getPlan,
  planFromPriceId,
  priceIdFor,
  isValidBillingDay,
  BILLING_DAY_MIN,
  BILLING_DAY_MAX,
  type PlanId,
  type BillingInterval,
} from '@/lib/plans';
import { createPlanCheckoutSession } from '@/lib/planCheckout';
import { resolveAppOrigin } from '@/lib/security';

const billingSchema = z.object({
  action: z.enum(['portal', 'checkout', 'cancel', 'resume']),
  // Accepts current ids (sp1, a1) and the legacy keys older clients still send.
  planKey: z
    .enum(['sp1', 'a1', 'starter', 'professional', 'enterprise', 'Z1', 'Z3'])
    .optional(),
  interval: z.enum(['monthly', 'annual']).optional(),
  billingDay: z.number().int().optional(),
}).strict();

const LEGACY_APP_URL_FALLBACK = 'https://upque.app';
void LEGACY_APP_URL_FALLBACK;

/**
 * Plan definitions and Stripe Price IDs come from lib/plans.ts. This route used
 * to hard-code price IDs belonging to a different Stripe account, which meant
 * every checkout started here failed with "no such price".
 */
function tierFromPriceId(priceId: string): PlanId | null {
  return planFromPriceId(priceId)?.plan.id ?? null;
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
      description: inv.lines.data[0]?.description ?? 'upQue subscription',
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
    .select('id, stripe_customer_id, stripe_subscription_id')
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

  const { action, planKey, interval: intervalInput, billingDay } = parsed.data;
  const interval: BillingInterval = intervalInput === 'annual' ? 'annual' : 'monthly';
  const stripe = getStripeServer();
  const appUrl = resolveAppOrigin(req);

  try {
    // ── Customer Portal (manage payment method, cancel, view invoices) ────
    if (action === 'portal') {
      if (!agency?.stripe_customer_id) {
        return NextResponse.json({ error: 'No billing account found' }, { status: 400 });
      }
      const session = await stripe.billingPortal.sessions.create({
        customer: agency.stripe_customer_id,
        return_url: `${appUrl}/dashboard/settings/billing`,
      });
      return NextResponse.json({ url: session.url });
    }

    // ── New checkout (upgrade / subscribe) ────────────────────────────────
    if (action === 'checkout') {
      if (!planKey) {
        return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
      }
      const plan = getPlan(planKey);
      const priceId = priceIdFor(plan.code, interval);

      if (billingDay !== undefined && !isValidBillingDay(billingDay)) {
        return NextResponse.json(
          { error: `billingDay must be an integer between ${BILLING_DAY_MIN} and ${BILLING_DAY_MAX}` },
          { status: 400 }
        );
      }

      // If already a customer, use subscription update flow
      if (agency?.stripe_subscription_id) {
        if (!priceId) {
          console.error(`[POST /api/billing] No Stripe Price ID configured for ${plan.code}/${interval}`);
          return NextResponse.json(
            { error: 'This plan upgrade price is not configured yet' },
            { status: 503 }
          );
        }
        const sub = await stripe.subscriptions.retrieve(agency.stripe_subscription_id);
        const itemId = sub.items.data[0]?.id;
        await stripe.subscriptions.update(agency.stripe_subscription_id, {
          items: [{ id: itemId, price: priceId }],
          proration_behavior: 'create_prorations',
          metadata: { agency_id: agency.id, plan_code: plan.code, interval },
        });

        // Keep our record in step with Stripe. The subscription.updated webhook
        // does this too, but writing now avoids a stale billing page.
        await admin
          .from('agencies')
          .update({ subscription_tier: plan.code })
          .eq('id', agency.id);

        return NextResponse.json({ success: true, message: 'Plan updated', plan: plan.code, interval });
      }

      // Brand new subscriber — create a checkout session. Monthly purchases
      // with a chosen billing day go through the prepay flow (see
      // lib/planCheckout.ts for why a single session cannot do it).
      let customerEmail: string | null = user.email ?? null;
      if (!agency?.stripe_customer_id && !customerEmail) {
        const { data: profile } = await admin.from('profiles').select('email').eq('id', user.id).single();
        customerEmail = profile?.email ?? null;
      }

      let resolvedAgency = agency;
      if (!resolvedAgency?.id) {
        const now = new Date().toISOString();
        const { data: createdAgency } = await admin
          .from('agencies')
          .upsert(
            {
              owner_id: user.id,
              name: customerEmail ? `${customerEmail.split('@')[0]}'s Workspace` : 'My Event Workspace',
              subscription_tier: 'none',
              subscription_status: 'inactive',
              created_at: now,
              updated_at: now,
            },
            { onConflict: 'owner_id' }
          )
          .select('id, stripe_customer_id, stripe_subscription_id')
          .maybeSingle();
        resolvedAgency = createdAgency;
      }

      if (!resolvedAgency?.id) {
        return NextResponse.json(
          { error: 'Unable to initialize billing workspace' },
          { status: 500 }
        );
      }

      const session = await createPlanCheckoutSession(stripe, {
        plan,
        interval,
        priceId,
        agencyId: resolvedAgency.id,
        customerId: resolvedAgency.stripe_customer_id,
        customerEmail,
        billingDay: billingDay ?? null,
        successUrl: `${appUrl}/dashboard/settings/billing?success=1`,
        cancelUrl: `${appUrl}/dashboard/settings/billing`,
      });

      return NextResponse.json({ url: session.url, plan: plan.code, interval });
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
