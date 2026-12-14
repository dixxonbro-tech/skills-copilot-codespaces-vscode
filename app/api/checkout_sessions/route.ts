import { NextResponse } from "next/server";
import { getStripeServer } from "@/lib/stripe";
import { getSupabaseAdmin } from '@/lib/supabase';
import {
  getPlan,
  priceIdFor,
  isValidBillingDay,
  BILLING_DAY_MIN,
  BILLING_DAY_MAX,
  type BillingInterval,
} from '@/lib/plans';
import { createPlanCheckoutSession } from '@/lib/planCheckout';

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

async function getUser(req: Request) {
  const admin = getSupabaseAdmin();
  const { data: { user }, error } = await admin.auth.getUser(getToken(req));
  if (error || !user) return null;
  return user;
}

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://upque.app";

/**
 * Subscription checkout — SP1 and A1, monthly or annual.
 *
 * POST /api/checkout_sessions
 * Body: { plan: 'sp1' | 'a1', interval?: 'monthly' | 'annual', billingDay?: 1-28 }
 *
 * Two different flows, because of a hard Stripe constraint:
 *
 * ANNUAL → plain `mode: 'subscription'`. The customer pays the full year at
 * checkout and Stripe renews on the signup anniversary. Nothing special needed.
 *
 * MONTHLY → `mode: 'payment'` for the full first month, then the webhook
 * creates the subscription anchored to the customer's chosen day.
 * Why not do it in one subscription-mode session? With a future billing anchor
 * Stripe only allows two first-period behaviors: `create_prorations` (charge a
 * partial amount now) or `none` (free until the anchor, session becomes
 * `no_payment_required`). One-off prices are rejected outright when proration is
 * `none`, so "charge the full month now, then bill on the chosen day" is not
 * expressible in a single Checkout Session. Charging up front and creating the
 * anchored subscription server-side is the only way to get both.
 * See app/api/webhooks/stripe/route.ts → payment_type: 'plan_prepay'.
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

    const {
      plan: planInput,
      tier,
      interval: intervalInput,
      billingDay,
    } = body as {
      plan?: string;
      tier?: string;
      interval?: string;
      billingDay?: number;
    };

    // `tier` is the legacy field name (Z1/Z3); getPlan() maps it forward.
    const requested = planInput ?? tier;
    if (!requested) {
      return NextResponse.json({ error: 'No plan selected' }, { status: 400 });
    }

    const plan = getPlan(requested);
    const interval: BillingInterval = intervalInput === 'annual' ? 'annual' : 'monthly';
    const priceId = priceIdFor(plan.code, interval);

    // Monthly subscribers may pick their recurring date; annual anchors to the
    // signup anniversary, so a billing day is meaningless there.
    let anchorDay: number | undefined;
    if (interval === 'monthly' && billingDay !== undefined && billingDay !== null) {
      if (!isValidBillingDay(billingDay)) {
        return NextResponse.json(
          { error: `billingDay must be an integer between ${BILLING_DAY_MIN} and ${BILLING_DAY_MAX}` },
          { status: 400 }
        );
      }
      anchorDay = billingDay;
    }

    const admin = getSupabaseAdmin();
    const { data: agency } = await admin
      .from('agencies')
      .select('id, stripe_customer_id')
      .eq('owner_id', user.id)
      .maybeSingle();

    if (!agency) {
      return NextResponse.json(
        { error: 'No agency found for this account — complete onboarding first' },
        { status: 400 }
      );
    }

    // Dev bypass — allows testing the onboarding flow locally without real Stripe keys
    if (!process.env.STRIPE_SECRET_KEY || !priceId) {
      if (process.env.NODE_ENV === 'production') {
        return NextResponse.json(
          { error: 'Stripe billing is not configured for this environment' },
          { status: 503 }
        );
      }
      console.warn(
        `[Checkout] Missing Stripe key or Price ID for ${plan.code}/${interval} — returning mock URL for dev`
      );
      return NextResponse.json({
        url: `${APP_URL}/onboarding/success?session_id=mock_session_dev`,
      });
    }

    const session = await createPlanCheckoutSession(getStripeServer(), {
      plan,
      interval,
      priceId,
      agencyId: agency.id,
      customerId: agency.stripe_customer_id,
      customerEmail: user.email ?? null,
      billingDay: anchorDay ?? null,
      successUrl: `${APP_URL}/onboarding/success?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${APP_URL}/onboarding`,
    });

    return NextResponse.json({
      url: session.url,
      plan: plan.code,
      interval,
      billingDay: anchorDay ?? null,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Internal server error";
    console.error("[Checkout] Error creating session:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
