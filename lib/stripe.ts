import Stripe from 'stripe';
import { loadStripe, type Stripe as StripeJs } from '@stripe/stripe-js';

// ── Server-side Stripe client (lazy) ─────────────────────────────────────────
// Instantiated on first call to avoid build-time errors when STRIPE_SECRET_KEY
// is not set in the build environment (e.g. CI, Vercel preview builds).

let _stripeInstance: Stripe | null = null;

export function getStripeServer(): Stripe {
  if (!_stripeInstance) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error('STRIPE_SECRET_KEY is not set');
    _stripeInstance = new Stripe(key, {
      apiVersion: '2026-11-18.endive',
      appInfo: { name: 'upQue', version: '0.1.0' },
    });
  }
  return _stripeInstance;
}

// ── Client-side Stripe promise ────────────────────────────────────────────────

let stripePromise: Promise<StripeJs | null>;

export const getStripe = () => {
  if (!stripePromise) {
    stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '');
  }
  return stripePromise;
};
