import { NextResponse } from "next/server";
import { getStripeServer } from "@/lib/stripe";
import { getSupabaseAdmin } from "@/lib/supabase";
import Stripe from "stripe";

/**
 * Stripe Webhook Handler
 *
 * Register this endpoint in your Stripe dashboard:
 *   https://dashboard.stripe.com/webhooks
 *
 * Endpoint URL (production):  https://zyntune.site/api/webhooks/stripe
 * Endpoint URL (local):       Use `stripe listen --forward-to localhost:3000/api/webhooks/stripe`
 *
 * Required env var: STRIPE_WEBHOOK_SECRET (whsec_...)
 *
 * Events handled:
 *  - checkout.session.completed       → provision agency subscription
 *  - customer.subscription.created   → sync subscription state
 *  - customer.subscription.updated   → sync subscription state + tier
 *  - customer.subscription.deleted   → mark subscription canceled
 *  - invoice.payment_failed           → flag past_due status
 */

// Maps Stripe Price IDs → our internal tier names
function tierFromPriceId(priceId: string): "Z1" | "Z3" | null {
  const z1 = process.env.STRIPE_PRICE_ID_Z1;
  const z3 = process.env.STRIPE_PRICE_ID_Z3;
  if (priceId === z1) return "Z1";
  if (priceId === z3) return "Z3";
  return null;
}

export async function POST(req: Request) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("[Stripe Webhook] STRIPE_WEBHOOK_SECRET is not set");
    return NextResponse.json(
      { error: "Webhook secret not configured" },
      { status: 500 }
    );
  }

  if (!signature) {
    return NextResponse.json({ error: "No signature provided" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = getStripeServer().webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Invalid signature";
    console.error("[Stripe Webhook] Signature verification failed:", message);
    return NextResponse.json({ error: message }, { status: 400 });
  }

  console.log(`[Stripe Webhook] Received: ${event.type}`);

  const db = getSupabaseAdmin();

  try {
    switch (event.type) {
      // ──────────────────────────────────────────────────────────────────────
      // A customer completes the Stripe Checkout flow (initial subscription)
      // ──────────────────────────────────────────────────────────────────────
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const stripeCustomerId   = session.customer as string;
        const stripeSubscriptionId = session.subscription as string;

        // Retrieve the subscription to get price details
        const rawSub = await getStripeServer().subscriptions.retrieve(stripeSubscriptionId);
        // current_period_end exists at runtime but some SDK versions omit it from the type — cast safely
        const subscription = rawSub as Stripe.Subscription & { current_period_end?: number };
        const priceId = subscription.items.data[0]?.price.id;
        const tier = tierFromPriceId(priceId);

        if (!stripeCustomerId || !stripeSubscriptionId) {
          console.warn("[Stripe Webhook] checkout.session.completed missing customer or subscription ID");
          break;
        }

        // Provision / update the agency record that was pre-created during onboarding
        // The agency row is matched by its stripe_customer_id (set at checkout-session creation)
        const { error } = await db
          .from("agencies")
          .update({
            stripe_customer_id:       stripeCustomerId,
            stripe_subscription_id:   stripeSubscriptionId,
            subscription_tier:        tier ?? "Z1",
            subscription_status:      "active",
            subscription_period_end:  subscription.current_period_end != null ? new Date(subscription.current_period_end * 1000).toISOString() : null,
          })
          .eq("stripe_customer_id", stripeCustomerId);

        if (error) {
          console.error("[Stripe Webhook] Failed to provision subscription:", error.message);
        } else {
          console.log(`[Stripe Webhook] Provisioned subscription ${stripeSubscriptionId} (tier: ${tier}) for customer ${stripeCustomerId}`);
        }
        break;
      }

      // ──────────────────────────────────────────────────────────────────────
      // Subscription created or updated (plan changes, renewals, trials)
      // ──────────────────────────────────────────────────────────────────────
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const priceId = sub.items.data[0]?.price.id;
        const tier = tierFromPriceId(priceId);

        const { error } = await db
          .from("agencies")
          .update({
            stripe_subscription_id:  sub.id,
            subscription_tier:       tier ?? undefined,
            subscription_status:     sub.status as string,
            subscription_period_end: sub.current_period_end != null ? new Date(sub.current_period_end * 1000).toISOString() : null,
          })
          .eq("stripe_customer_id", sub.customer as string);

        if (error) {
          console.error("[Stripe Webhook] Failed to sync subscription:", error.message);
        } else {
          console.log(`[Stripe Webhook] Synced subscription ${sub.id} — status: ${sub.status}, tier: ${tier}`);
        }
        break;
      }

      // ──────────────────────────────────────────────────────────────────────
      // Subscription canceled or expired
      // ──────────────────────────────────────────────────────────────────────
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;

        const { error } = await db
          .from("agencies")
          .update({
            subscription_status: "canceled",
            subscription_tier:   "none",
          })
          .eq("stripe_customer_id", sub.customer as string);

        if (error) {
          console.error("[Stripe Webhook] Failed to cancel subscription:", error.message);
        } else {
          console.log(`[Stripe Webhook] Subscription canceled for customer ${sub.customer}`);
        }
        break;
      }

      // ──────────────────────────────────────────────────────────────────────
      // Invoice payment failure — mark agency as past_due
      // ──────────────────────────────────────────────────────────────────────
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;

        const { error } = await db
          .from("agencies")
          .update({ subscription_status: "past_due" })
          .eq("stripe_customer_id", invoice.customer as string);

        if (error) {
          console.error("[Stripe Webhook] Failed to update past_due status:", error.message);
        } else {
          console.warn(`[Stripe Webhook] Payment failed for customer ${invoice.customer} — invoice ${invoice.id}`);
        }
        break;
      }

      default:
        console.log(`[Stripe Webhook] Unhandled event type: ${event.type}`);
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Handler error";
    console.error("[Stripe Webhook] Handler error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
