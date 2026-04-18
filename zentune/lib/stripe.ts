import Stripe from 'stripe';
import { loadStripe, Stripe as StripeJs } from '@stripe/stripe-js';

// Server-side Stripe client
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2025-02-24.acacia', // Use the latest API version or whatever is default
  appInfo: {
    name: 'Zyntune',
    version: '0.1.0',
  },
});

// Client-side Stripe promise
let stripePromise: Promise<StripeJs | null>;

export const getStripe = () => {
  if (!stripePromise) {
    stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '');
  }
  return stripePromise;
};
