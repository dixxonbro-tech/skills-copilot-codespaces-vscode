/**
 * lib/planCheckout.ts — Builds the Stripe Checkout Session for a plan purchase.
 *
 * Shared by onboarding (/api/checkout_sessions) and in-app plan changes
 * (/api/billing) so both behave identically.
 *
 * ── Why monthly needs two steps ──────────────────────────────────────────────
 * Customers pick the day of the month they want to be billed on (1st–28th).
 * Setting that anchor in a single Checkout Session is not possible here:
 *
 *  1. Checkout's `subscription_data.billing_cycle_anchor_config` is only
 *     available from API version 2026-06-24.dahlia. This app pins
 *     2026-03-25.dahlia, and the installed Stripe SDK's types confirm the
 *     parameter is absent from Checkout while present on the Subscriptions API.
 *  2. Even on a supporting version, a future anchor allows only two first-period
 *     behaviors: `create_prorations` (charge a partial amount now) or `none`
 *     (free until the anchor). One-off prices are rejected when proration is
 *     `none`, so "charge the full month now, then start billing on day N" cannot
 *     be expressed in one session.
 *
 * So monthly signups are charged the full first month in `payment` mode, and the
 * webhook creates the anchored subscription with `proration_behavior: 'none'`.
 * Annual needs none of this: the anniversary of signup is already the anchor.
 */

import type Stripe from 'stripe';
import { amountFor, isValidBillingDay, type BillingInterval, type Plan } from '@/lib/plans';

export interface PlanCheckoutOptions {
  plan: Plan;
  interval: BillingInterval;
  priceId?: string | null;
  agencyId: string;
  /** Existing Stripe customer, when the agency already has one. */
  customerId?: string | null;
  /** Used when there is no existing customer. */
  customerEmail?: string | null;
  /** Chosen recurring day of month (1–28). Monthly only. */
  billingDay?: number | null;
  workspaceType?: 'solo_planner' | 'agency';
  successUrl: string;
  cancelUrl: string;
}

/** Create the Checkout Session for a plan purchase. */
export async function createPlanCheckoutSession(
  stripe: Stripe,
  opts: PlanCheckoutOptions
): Promise<Stripe.Checkout.Session> {
  const {
    plan, interval, priceId, agencyId,
    customerId, customerEmail, billingDay, workspaceType,
    successUrl, cancelUrl,
  } = opts;

  const validPriceId = priceId && !priceId.includes('placeholder') ? priceId : undefined;

  const shared = {
    payment_method_types: ['card' as const],
    success_url: successUrl,
    cancel_url: cancelUrl,
    billing_address_collection: 'required' as const,
    allow_promotion_codes: true,
    client_reference_id: agencyId,
    ...(customerId
      ? { customer: customerId }
      : { customer_email: customerEmail ?? undefined }),
  };

  // ── ANNUAL, or monthly with no chosen billing day ──────────────────────────
  // A plain subscription session works: Stripe anchors to the signup date.
  if (interval === 'annual' || !isValidBillingDay(billingDay)) {
    const lineItem: Stripe.Checkout.SessionCreateParams.LineItem = validPriceId
      ? { price: validPriceId, quantity: 1 }
      : {
          price_data: {
            currency: 'usd',
            unit_amount: amountFor(plan.code, interval),
            recurring: { interval: interval === 'annual' ? 'year' : 'month' },
            product_data: {
              name: `${plan.name} (${plan.shortName})`,
              description: plan.description,
            },
          },
          quantity: 1,
        };

    return stripe.checkout.sessions.create({
      ...shared,
      mode: 'subscription',
      line_items: [lineItem],
      metadata: {
        agency_id: agencyId,
        payment_type: 'subscription',
        plan_code: plan.code,
        interval,
        ...(workspaceType ? { workspace_type: workspaceType } : {}),
      },
      subscription_data: {
        metadata: {
          agency_id: agencyId,
          plan_code: plan.code,
          interval,
          ...(workspaceType ? { workspace_type: workspaceType } : {}),
        },
      },
    });
  }

  // ── MONTHLY with a chosen billing day: prepay, then anchor in the webhook ──
  return stripe.checkout.sessions.create({
    ...shared,
    mode: 'payment',
    line_items: [
      {
        price_data: {
          currency: 'usd',
          unit_amount: amountFor(plan.code, 'monthly'),
          product_data: {
            name: `${plan.name} (${plan.shortName}) — first month`,
            description: `First month of ${plan.name}. Renews on day ${billingDay} of each month.`,
          },
        },
        quantity: 1,
      },
    ],
    payment_intent_data: {
      // Saves the card so the webhook can charge the subscription off-session.
      setup_future_usage: 'off_session',
      metadata: {
        agency_id: agencyId,
        payment_type: 'plan_prepay',
        plan_code: plan.code,
      },
    },
    metadata: {
      agency_id: agencyId,
      payment_type: 'plan_prepay',
      plan_code: plan.code,
      interval,
      billing_day: String(billingDay),
      ...(validPriceId ? { price_id: validPriceId } : {}),
      ...(workspaceType ? { workspace_type: workspaceType } : {}),
    },
  });
}
