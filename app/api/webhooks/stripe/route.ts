import { NextResponse } from "next/server";
import { getStripeServer } from "@/lib/stripe";
import { getSupabaseAdmin } from "@/lib/supabase";
import { sendEmail, paymentReceivedTemplate, paymentFailedTemplate } from "@/lib/email";
import Stripe from "stripe";
import { logger } from "@/lib/logger";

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

  logger.info('[Stripe Webhook]', `Received: ${event.type}`);

  const db = getSupabaseAdmin();

  try {
    switch (event.type) {
      // ──────────────────────────────────────────────────────────────────────
      // A customer completes the Stripe Checkout flow (initial subscription)
      // ──────────────────────────────────────────────────────────────────────
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const paymentType = session.metadata?.payment_type;

        // ── EVENT DEPOSIT PAYMENT ─────────────────────────────────────────
        // When a prospect pays their event deposit, promote the event from
        // "prospect" → "engaged" in the pipeline. This triggers:
        //   • Client portal creation
        //   • Vendor management auto-population
        //   • Event coordinator assignment notification
        //   • Staff welcome kit readiness
        if (paymentType === "event_deposit") {
          const eventId = session.metadata?.event_id;
          const paymentIntentId = session.payment_intent as string;

          if (!eventId) {
            console.warn("[Stripe Webhook] event_deposit checkout missing event_id in metadata");
            break;
          }

          // Promote event: prospect → engaged
          const { error: eventError } = await db
            .from("events")
            .update({
              pipeline_stage:       "engaged",
              deposit_status:       "confirmed",
              deposit_confirmed_at: new Date().toISOString(),
              stripe_payment_intent_id: paymentIntentId,
              stripe_session_id:    session.id,
              portal_created:       true,
              vendors_assigned:     true,  // Auto-populate vendor slots
            })
            .eq("id", eventId);

          if (eventError) {
            console.error("[Stripe Webhook] Failed to promote event to engaged:", eventError.message);
          } else {
            logger.info('[Stripe Webhook]', `✅ Event ${eventId} promoted to ENGAGED — deposit confirmed (PI: ${paymentIntentId})`);

            // Create the event portal record
            await db.from("event_portals").upsert({
              event_id: eventId,
              created_at: new Date().toISOString(),
              status: "active",
            });

            logger.info('[Stripe Webhook]', `🌐 Event portal created for ${eventId}`);
          }
          break;
        }

        // ── SUBSCRIPTION PAYMENT (existing logic) ─────────────────────────
        const stripeCustomerId   = session.customer as string;
        const stripeSubscriptionId = session.subscription as string;

        // Only process subscription checkouts
        if (stripeSubscriptionId) {
          // Retrieve the subscription to get price details
          const subscription = await getStripeServer().subscriptions.retrieve(stripeSubscriptionId);
          const priceId = subscription.items.data[0]?.price.id;
          const tier = tierFromPriceId(priceId);

          if (!stripeCustomerId) {
            console.warn("[Stripe Webhook] checkout.session.completed missing customer ID");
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
              subscription_period_end:  new Date(subscription.billing_cycle_anchor * 1000).toISOString(),
            })
            .eq("stripe_customer_id", stripeCustomerId);

          if (error) {
            console.error("[Stripe Webhook] Failed to provision subscription:", error.message);
          } else {
            logger.info('[Stripe Webhook]', `Provisioned subscription ${stripeSubscriptionId} (tier: ${tier}) for customer ${stripeCustomerId}`);
          }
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
            subscription_period_end: new Date(sub.billing_cycle_anchor * 1000).toISOString(),
          })
          .eq("stripe_customer_id", sub.customer as string);

        if (error) {
          console.error("[Stripe Webhook] Failed to sync subscription:", error.message);
        } else {
          logger.info('[Stripe Webhook]', `Synced subscription ${sub.id} — status: ${sub.status}, tier: ${tier}`);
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
          logger.info('[Stripe Webhook]', `Subscription canceled for customer ${sub.customer}`);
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

      // ──────────────────────────────────────────────────────────────────────
      // Event deposit payment intent failed
      // ──────────────────────────────────────────────────────────────────────
      case "payment_intent.payment_failed": {
        const pi = event.data.object as Stripe.PaymentIntent;
        const eventId = pi.metadata?.event_id;

        if (eventId) {
          const { error } = await db
            .from("events")
            .update({ deposit_status: "failed" })
            .eq("id", eventId);

          if (error) {
            console.error("[Stripe Webhook] Failed to flag deposit as failed:", error.message);
          } else {
            console.warn(`[Stripe Webhook] ⚠️ Deposit payment FAILED for event ${eventId} (PI: ${pi.id})`);
          }
        }
        break;
      }

      // ──────────────────────────────────────────────────────────────────────
      // Payment intent succeeded → send client receipt email
      // ──────────────────────────────────────────────────────────────────────
      case "payment_intent.succeeded": {
        const pi = event.data.object as Stripe.PaymentIntent;
        const clientEmail = pi.metadata?.client_email ?? pi.receipt_email;
        const clientName  = pi.metadata?.client_name ?? 'Valued Client';
        const eventName   = pi.metadata?.event_name ?? 'your event';
        const amount      = `$${(pi.amount_received / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

        // Mark ledger item paid if linked
        const ledgerId = pi.metadata?.ledger_item_id;
        if (ledgerId) {
          void (async () => {
            try {
              await db.from('ledger_items').update({ status: 'paid', paid_at: new Date().toISOString() }).eq('id', ledgerId);
            } catch { /* non-blocking */ }
          })();
        }

        // Send receipt
        if (clientEmail) {
          await sendEmail({
            to: clientEmail,
            subject: `Payment Received – ${eventName}`,
            html: paymentReceivedTemplate({
              clientName,
              eventName,
              amount,
              date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
            }),
          }).catch(e => console.error('[Stripe Webhook] Receipt email failed:', e.message));
        }
        break;
      }

      // ──────────────────────────────────────────────────────────────────────
      // Stripe Connect account updated → sync capabilities
      // ──────────────────────────────────────────────────────────────────────
      case "account.updated": {
        const account = event.data.object as Stripe.Account;
        void (async () => {
          try {
            await db
              .from('agencies')
              .update({ stripe_connect_enabled: account.charges_enabled && account.payouts_enabled })
              .eq('stripe_connect_account_id', account.id);
          } catch { /* non-blocking */ }
        })();
        break;
      }

      default:
        logger.info('[Stripe Webhook]', `Unhandled event type: ${event.type}`);
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Handler error";
    console.error("[Stripe Webhook] Handler error:", message);
    // Return 200 to avoid Stripe retrying non-retriable errors
    return NextResponse.json({ received: true, warning: message });
  }

  return NextResponse.json({ received: true });
}
