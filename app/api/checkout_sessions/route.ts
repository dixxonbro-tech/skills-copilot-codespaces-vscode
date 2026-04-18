import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';

// Map tier names to Stripe Price IDs
// In production, these should come from environment variables or your database
const TIER_PRICE_MAP: Record<string, string> = {
  'Starter': process.env.STRIPE_PRICE_ID_STARTER || 'price_mock_starter',
  'Professional': process.env.STRIPE_PRICE_ID_PRO || 'price_mock_pro',
  'Enterprise': process.env.STRIPE_PRICE_ID_ENTERPRISE || 'price_mock_enterprise',
};

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { tier } = body;

    if (!tier || !TIER_PRICE_MAP[tier]) {
      return NextResponse.json({ error: 'Invalid tier selected' }, { status: 400 });
    }

    const priceId = TIER_PRICE_MAP[tier];

    // If Stripe isn't fully configured (e.g., local dev without keys), 
    // we can return a mock URL to bypass actual checkout for demonstration.
    if (!process.env.STRIPE_SECRET_KEY) {
       console.log('No Stripe Secret Key found. Bypassing actual Stripe Checkout for demo purposes.');
       const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
       return NextResponse.json({ url: `${appUrl}/onboarding/success?session_id=mock_session_123` });
    }

    // Create Checkout Sessions from body params.
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/onboarding/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/onboarding`,
    });

    return NextResponse.json({ url: session.url });
  } catch (err: any) {
    console.error('Error creating checkout session:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
