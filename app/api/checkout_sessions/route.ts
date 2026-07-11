import { NextResponse } from "next/server";
import { getStripeServer } from "@/lib/stripe";
import { getSupabaseAdmin } from '@/lib/supabase';

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

async function getUser(req: Request) {
  const admin = getSupabaseAdmin();
  const { data: { user }, error } = await admin.auth.getUser(getToken(req));
  if (error || !user) return null;
  return user;
}

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://zyntune.site";

// Zyntune subscription tier → Stripe Price ID mapping
// Set these in your Vercel environment variables (or .env.local for dev)
const TIER_PRICE_MAP: Record<string, string | undefined> = {
  Z1: process.env.STRIPE_PRICE_ID_Z1,
  Z3: process.env.STRIPE_PRICE_ID_Z3,
  // Legacy names kept for backwards compat during migration
  Starter: process.env.STRIPE_PRICE_ID_Z1,
  Professional: process.env.STRIPE_PRICE_ID_Z3,
};

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const { tier } = body as { tier: string };

    if (!tier || !TIER_PRICE_MAP[tier]) {
      return NextResponse.json({ error: "Invalid tier selected" }, { status: 400 });
    }

    const priceId = TIER_PRICE_MAP[tier];

    // Dev bypass — allows testing the onboarding flow without real Stripe keys
    if (!process.env.STRIPE_SECRET_KEY || !priceId) {
      console.warn(
        "[Checkout] No Stripe key or Price ID found — returning mock URL for dev"
      );
      return NextResponse.json({
        url: `${APP_URL}/onboarding/success?session_id=mock_session_dev`,
      });
    }

    const session = await getStripeServer().checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      mode: "subscription",
      success_url: `${APP_URL}/onboarding/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${APP_URL}/onboarding`,
      // Auto-collect billing address for tax purposes
      billing_address_collection: "required",
      // Allow promo codes
      allow_promotion_codes: true,
    });

    return NextResponse.json({ url: session.url });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Internal server error";
    console.error("[Checkout] Error creating session:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
