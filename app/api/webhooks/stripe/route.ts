import { NextResponse } from "next/server";
import { getStripeServer } from "@/lib/stripe";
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
 */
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

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        // TODO: Provision subscription in Supabase
        // e.g. await provisionSubscription(session.customer, session.subscription)
        console.log("[Stripe Webhook] Checkout complete:", session.id);
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        // TODO: Sync subscription status to Supabase user record
        console.log("[Stripe Webhook] Subscription updated:", sub.id, sub.status);
        break;
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        // TODO: Downgrade or deactivate user account in Supabase
        console.log("[Stripe Webhook] Subscription canceled:", sub.id);
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        // TODO: Send payment failure notification email via Zynn
        console.log("[Stripe Webhook] Payment failed for invoice:", invoice.id);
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
