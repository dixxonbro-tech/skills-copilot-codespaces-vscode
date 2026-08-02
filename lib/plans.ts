/**
 * lib/plans.ts — Single source of truth for upQue pricing plans.
 *
 * Both the landing page (PricingSection) and the onboarding flow (PricingTiers)
 * import from here. Update once → reflected everywhere.
 */

export type PlanId = 'starter' | 'preferred';
export type StripeId = 'Z1' | 'Z3';

export interface Plan {
  /** Canonical plan ID used throughout the app */
  id: PlanId;
  /** Stripe Price ID — null for the free tier */
  stripeId: StripeId;
  name: string;
  price: string;
  priceNum: number | null;
  /** Period label shown next to price */
  period: string;
  description: string;
  features: string[];
  popular?: boolean;
  /** Badge shown above the card (e.g. "Most Popular") */
  badge?: string;
  /** CTA button text used inside the onboarding flow */
  cta: string;
  /** CTA button text used on the public landing page */
  ctaLanding: string;
  /** href for landing page pricing card buttons */
  href: string;
}

export const PLANS: Plan[] = [
  {
    id: 'starter',
    stripeId: 'Z1',
    name: 'Starter Solo Agency Premier',
    price: '$29',
    priceNum: 29,
    period: '/month',
    description: 'Perfect for solo planners just getting started.',
    features: [
      'Up to 3 active events',
      '1 team member',
      'Basic financial tracking',
      'Client mood board',
      'Offline mode',
      'Community support',
    ],
    cta: 'Start Premier',
    ctaLanding: 'Start Free Trial',
    href: '/onboarding?plan=starter',
    popular: false,
  },
  {
    id: 'preferred',
    stripeId: 'Z3',
    name: 'Team Agency Preferred',
    price: '$49',
    priceNum: 49,
    period: '/month',
    description: 'For growing planners and small teams.',
    features: [
      'Unlimited events',
      'Up to 10 team members',
      'Advanced financial ledger',
      'Vendor management suite',
      'Document vault & e-sign',
      'iQue timeline generation',
      'Client portal access',
      'Priority email support',
    ],
    cta: 'Start Preferred',
    ctaLanding: 'Start Free Trial',
    href: '/onboarding?plan=preferred',
    popular: true,
    badge: 'Most Popular',
  },
];

/** Look up a plan by ID — falls back to the free plan if not found */
export function getPlan(id: string | null | undefined): Plan {
  return PLANS.find((p) => p.id === id) ?? PLANS[0];
}
