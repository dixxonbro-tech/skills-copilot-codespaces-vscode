import { NextResponse } from "next/server";
import { getStripeServer } from "@/lib/stripe";
import { getSupabaseAdmin } from "@/lib/supabase";
import { sendEmail, paymentReceivedTemplate, paymentFailedTemplate } from "@/lib/email";
import Stripe from "stripe";
import { logger } from "@/lib/logger";
import { amountFor, planFromPriceId, planByCode, priceIdFor, isValidBillingDay } from "@/lib/plans";

/**
 * Stripe Webhook Handler
 *
 * Register this endpoint in your Stripe dashboard:
 *   https://dashboard.stripe.com/webhooks
 *
 * Endpoint URL (production):  https://upque.app/api/webhooks/stripe
 * Endpoint URL (local):       Use `stripe listen --forward-to localhost:3000/api/webhooks/stripe`
 *
 * Required env var: STRIPE_WEBHOOK_SECRET (whsec_...)
 *
 * Events handled:
 *  - checkout.session.completed       → provision agency subscription,
 *                                       confirm event deposit, or record
 *                                       a client invoice payment
 *  - customer.subscription.created   → sync subscription state
 *  - customer.subscription.updated   → sync subscription state + tier
 *  - customer.subscription.deleted   → mark subscription canceled
 *  - invoice.payment_failed           → flag past_due status
 */

/**
 * Maps a Stripe Price ID to the plan code stored in agencies.subscription_tier.
 * Resolution (including legacy Z1/Z3 price IDs) lives in lib/plans.ts so pricing
 * has exactly one source of truth.
 */
function tierFromPriceId(priceId: string): "SP1" | "A1" | null {
  return planFromPriceId(priceId)?.plan.code ?? null;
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
            await db.from("event_portals").upsert(
              {
                event_id: eventId,
                created_at: new Date().toISOString(),
                status: "active",
              },
              { onConflict: "event_id" }
            );

            logger.info('[Stripe Webhook]', `🌐 Event portal created for ${eventId}`);
          }
          break;
        }

        // ── CLIENT INVOICE PAYMENT ────────────────────────────────────────
        // A client pays an invoice through Checkout. Record the money, then
        // release the event's vendor payouts for processing.
        //
        // Previously lived in the Supabase `stripe-checkout-webhook` edge
        // function, which was retired 2026-08-13 (it was unreachable: Stripe
        // POSTs were rejected by verify_jwt and no endpoint pointed at it).
        //
        // Requires session metadata: { payment_type: 'invoice', invoice_id }
        // `agency_id` is optional — it is read off the invoice when absent.
        if (paymentType === "invoice" || session.metadata?.invoice_id) {
          const invoiceId = session.metadata?.invoice_id;

          if (!invoiceId) {
            console.warn("[Stripe Webhook] invoice checkout missing invoice_id in metadata");
            break;
          }

          // The invoice is the source of truth for agency/event linkage, so we
          // never trust metadata alone.
          const { data: invoice, error: lookupError } = await db
            .from("invoices")
            .select("id, agency_id, event_id, total_amount, status")
            .eq("id", invoiceId)
            .maybeSingle();

          if (lookupError) {
            console.error("[Stripe Webhook] Invoice lookup failed:", lookupError.message);
            break;
          }
          if (!invoice) {
            console.warn(`[Stripe Webhook] No invoice found for id ${invoiceId} — ignoring`);
            break;
          }

          // Idempotency: Stripe retries deliveries, and transaction_id is the
          // Checkout Session id, so a replay must not double-record a payment.
          const { data: alreadyRecorded } = await db
            .from("payments")
            .select("id")
            .eq("transaction_id", session.id)
            .maybeSingle();

          if (alreadyRecorded) {
            logger.info('[Stripe Webhook]', `Invoice payment for session ${session.id} already recorded — skipping`);
            break;
          }

          const amountPaid = (session.amount_total ?? 0) / 100;

          // 1. Record the payment
          const { error: paymentError } = await db.from("payments").insert({
            invoice_id:     invoice.id,
            agency_id:      session.metadata?.agency_id ?? invoice.agency_id,
            amount_paid:    amountPaid,
            payment_method: "stripe",
            transaction_id: session.id,
          });

          if (paymentError) {
            // Bail out before touching invoice/vendor state so a retry can
            // reprocess the whole branch cleanly.
            console.error("[Stripe Webhook] Failed to record invoice payment:", paymentError.message);
            break;
          }

          // 2. Settle the invoice — 'paid' only once the balance is covered,
          //    otherwise 'partial' so deposits and instalments read correctly.
          const { data: allPayments } = await db
            .from("payments")
            .select("amount_paid")
            .eq("invoice_id", invoice.id);

          const totalPaid = (allPayments ?? []).reduce(
            (sum, p) => sum + Number(p.amount_paid ?? 0),
            0
          );
          const invoiceTotal = Number(invoice.total_amount ?? 0);
          const fullySettled = invoiceTotal > 0 ? totalPaid >= invoiceTotal : true;

          const { error: invoiceError } = await db
            .from("invoices")
            .update({ status: fullySettled ? "paid" : "partial" })
            .eq("id", invoice.id);

          if (invoiceError) {
            console.error("[Stripe Webhook] Failed to settle invoice:", invoiceError.message);
          } else {
            logger.info('[Stripe Webhook]', `Invoice ${invoice.id} → ${fullySettled ? "PAID" : "PARTIAL"} ($${totalPaid} of $${invoiceTotal})`);
          }

          // 3. Release vendor payouts for the event, but only once the client
          //    has actually settled in full. Two explicit steps — the retired
          //    edge function passed a callback to .in(), which supabase-js
          //    does not support.
          if (fullySettled && invoice.event_id) {
            const { error: splitsError } = await db
              .from("vendor_splits")
              .update({ status: "processing" })
              .eq("event_id", invoice.event_id)
              .eq("status", "pending");

            if (splitsError) {
              console.error("[Stripe Webhook] Failed to release vendor splits:", splitsError.message);
            } else {
              logger.info('[Stripe Webhook]', `Vendor splits for event ${invoice.event_id} moved to processing`);
            }
          }

          // Receipts are sent from the payment_intent.succeeded case, which
          // reads client_email/client_name/event_name off the PaymentIntent
          // metadata set at session creation.
          break;
        }

        // ── MONTHLY PLAN PREPAY → ANCHORED SUBSCRIPTION ───────────────────
        // The customer just paid their first full month in `payment` mode.
        // Create the real subscription here, anchored to the billing day they
        // chose, with `proration_behavior: 'none'` so Stripe does not charge
        // again for the period already paid for at checkout.
        //
        // This split exists because Checkout cannot express "charge full price
        // now, then bill on day N" in one session — see
        // app/api/checkout_sessions/route.ts for the constraint.
        if (paymentType === "plan_prepay") {
          const agencyId = session.client_reference_id ?? session.metadata?.agency_id;
          const planCode = session.metadata?.plan_code;
          const rawBillingDay = session.metadata?.billing_day;
          const plan = planByCode(planCode);
          let priceId = session.metadata?.price_id || (plan ? priceIdFor(plan.code, "monthly") : undefined);

          if (!agencyId || !plan) {
            console.error(
              `[Stripe Webhook] ⚠️ plan_prepay session ${session.id} missing data — ` +
              `agency=${agencyId ?? "none"} plan=${planCode ?? "none"}. ` +
              `Customer was CHARGED but no subscription was created.`
            );
            break;
          }

          const customerId = session.customer as string | null;
          if (!customerId) {
            console.error(
              `[Stripe Webhook] ⚠️ plan_prepay session ${session.id} has no customer — cannot create subscription. Customer was CHARGED.`
            );
            break;
          }

          // Idempotency: if this agency already has a subscription recorded for
          // this checkout, a retry must not create a second one.
          const { data: existingAgency } = await db
            .from("agencies")
            .select("id, stripe_subscription_id")
            .eq("id", agencyId)
            .maybeSingle();

          if (existingAgency?.stripe_subscription_id) {
            logger.info('[Stripe Webhook]', `Agency ${agencyId} already has subscription ${existingAgency.stripe_subscription_id} — skipping prepay provisioning`);
            break;
          }

          try {
            if (!priceId) {
              const createdPrice = await getStripeServer().prices.create({
                currency: "usd",
                unit_amount: amountFor(plan.code, "monthly"),
                recurring: { interval: "month" },
                product_data: { name: `${plan.name} (${plan.shortName})` },
              });
              priceId = createdPrice.id;
            }
            // Attach the card saved at checkout so the subscription can charge
            // off-session when the anchor date arrives.
            let defaultPaymentMethod: string | undefined;
            if (session.payment_intent) {
              const pi = await getStripeServer().paymentIntents.retrieve(session.payment_intent as string);
              defaultPaymentMethod = (pi.payment_method as string) ?? undefined;
            }

            const billingDay = rawBillingDay ? Number(rawBillingDay) : undefined;

            const subscription = await getStripeServer().subscriptions.create(
              {
                customer: customerId,
                items: [{ price: priceId }],
                // The first month is already paid, so never invoice for the
                // partial period between now and the anchor date.
                proration_behavior: "none",
                ...(isValidBillingDay(billingDay)
                  ? { billing_cycle_anchor_config: { day_of_month: billingDay } }
                  : {}),
                ...(defaultPaymentMethod ? { default_payment_method: defaultPaymentMethod } : {}),
                metadata: {
                  agency_id: agencyId,
                  plan_code: plan.code,
                  interval: "monthly",
                  prepaid_checkout_session: session.id,
                },
              },
              // Stripe-level idempotency, in addition to the DB check above.
              { idempotencyKey: `plan_prepay_${session.id}` }
            );

            const { data: provisioned, error: provisionError } = await db
              .from("agencies")
              .update({
                stripe_customer_id:      customerId,
                stripe_subscription_id:  subscription.id,
                subscription_tier:       plan.code,
                subscription_status:     "active",
                subscription_period_end: new Date(subscription.billing_cycle_anchor * 1000).toISOString(),
              })
              .eq("id", agencyId)
              .select("id");

            if (provisionError) {
              console.error(
                `[Stripe Webhook] ⚠️ Created subscription ${subscription.id} but failed to update agency ${agencyId}:`,
                provisionError.message
              );
            } else if (!provisioned || provisioned.length === 0) {
              console.error(
                `[Stripe Webhook] ⚠️ Created subscription ${subscription.id} but agency ${agencyId} does not exist.`
              );
            } else {
              logger.info('[Stripe Webhook]', `Prepaid ${plan.code} monthly for agency ${agencyId} → subscription ${subscription.id}, renews on day ${rawBillingDay || "signup date"}`);
            }

            // Best-effort: these columns may not exist until the billing_day
            // migration is applied, and provisioning must not depend on them.
            const { error: prefsError } = await db
              .from("agencies")
              .update({
                billing_day: isValidBillingDay(billingDay) ? billingDay : null,
                subscription_interval: "monthly",
              })
              .eq("id", agencyId);

            if (prefsError) {
              logger.info('[Stripe Webhook]', `Could not store billing preferences for agency ${agencyId} (migration may be pending): ${prefsError.message}`);
            }
          } catch (subErr: unknown) {
            const message = subErr instanceof Error ? subErr.message : String(subErr);
            console.error(
              `[Stripe Webhook] ⚠️ Customer was CHARGED for ${plan.code} but subscription creation failed ` +
              `(agency ${agencyId}, session ${session.id}): ${message}`
            );
          }

          break;
        }

        // ── SUBSCRIPTION PAYMENT (annual, and legacy monthly sessions) ─────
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

          // Provision the agency record that was pre-created during onboarding.
          //
          // Match on agency_id, not stripe_customer_id: a first-time subscriber
          // has no stripe_customer_id stored yet (Stripe mints the customer
          // during Checkout), so matching on it silently updated zero rows and
          // the subscription was never provisioned. client_reference_id and
          // metadata.agency_id are both set at session creation; fall back to
          // stripe_customer_id for sessions created before that change.
          const agencyId = session.client_reference_id ?? session.metadata?.agency_id;

          const provisionFields = {
            stripe_customer_id:       stripeCustomerId,
            stripe_subscription_id:   stripeSubscriptionId,
            subscription_tier:        tier ?? "SP1",
            subscription_status:      "active",
            subscription_period_end:  new Date(subscription.billing_cycle_anchor * 1000).toISOString(),
          };

          const query = db.from("agencies").update(provisionFields);
          const { data: provisioned, error } = agencyId
            ? await query.eq("id", agencyId).select("id")
            : await query.eq("stripe_customer_id", stripeCustomerId).select("id");

          if (error) {
            console.error("[Stripe Webhook] Failed to provision subscription:", error.message);
          } else if (!provisioned || provisioned.length === 0) {
            // Loud on purpose: a paid checkout that provisions nothing is a
            // revenue-affecting failure, and Supabase reports no error for an
            // update that matches zero rows.
            console.error(
              `[Stripe Webhook] ⚠️ Provisioned NO agency for subscription ${stripeSubscriptionId} — ` +
              `agency_id=${agencyId ?? "none"} customer=${stripeCustomerId}. Payment succeeded but the account was not upgraded.`
            );
          } else {
            logger.info('[Stripe Webhook]', `Provisioned subscription ${stripeSubscriptionId} (tier: ${tier}) for agency ${provisioned[0].id}`);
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

        // subscription_data.metadata.agency_id is set at checkout so this can
        // resolve the agency even before stripe_customer_id has been stored.
        const subAgencyId = sub.metadata?.agency_id;

        const syncFields = {
          stripe_customer_id:      sub.customer as string,
          stripe_subscription_id:  sub.id,
          subscription_tier:       tier ?? undefined,
          subscription_status:     sub.status as string,
          subscription_period_end: new Date(sub.billing_cycle_anchor * 1000).toISOString(),
        };

        const syncQuery = db.from("agencies").update(syncFields);
        const { error } = subAgencyId
          ? await syncQuery.eq("id", subAgencyId)
          : await syncQuery.eq("stripe_customer_id", sub.customer as string);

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

        const cancelQuery = db.from("agencies").update({
          subscription_status: "canceled",
          subscription_tier:   "none",
        });
        const { error } = sub.metadata?.agency_id
          ? await cancelQuery.eq("id", sub.metadata.agency_id)
          : await cancelQuery.eq("stripe_customer_id", sub.customer as string);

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
          try {
            await db.from('ledger_items').update({ status: 'paid', paid_at: new Date().toISOString() }).eq('id', ledgerId);
          } catch { /* non-blocking */ }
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
        try {
          await db
            .from('agencies')
            .update({ stripe_connect_enabled: account.charges_enabled && account.payouts_enabled })
            .eq('stripe_connect_account_id', account.id);
        } catch { /* non-blocking */ }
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
