/**
 * lib/plans.ts — Single source of truth for upQue pricing.
 *
 * Two plans, each billable monthly or annually:
 *
 *   SP1  Single Planner Plan  $19/mo  or  $119/yr
 *   A1   Agency Plan          $49/mo  or  $249/yr
 *
 * Both include full feature access and one mastermind account role seat.
 * A1 adds up to 100 event staff on payroll through the Event Staff Manager.
 *
 * Monthly subscribers choose their recurring billing date (1st–28th). The 28th
 * ceiling is deliberate: Stripe bills on the last day of shorter months, so an
 * anchor of 29–31 would drift for February.
 *
 * Everything that displays or charges a price must read from this file:
 * the landing page (PricingSection), onboarding (PricingTiers), the billing
 * settings page, /api/checkout_sessions, /api/billing, and the Stripe webhook.
 */

export type PlanId = 'sp1' | 'a1';
export type PlanCode = 'SP1' | 'A1';
export type BillingInterval = 'monthly' | 'annual';

/** Value stored in agencies.subscription_tier */
export type SubscriptionTier = 'none' | PlanCode;

// ── Plan-gated capabilities ──────────────────────────────────────────────────
//
// SP1 is a solo-planner product: the full planning suite for one person. The
// agency-scale capabilities below are what A1 adds, so they are the only
// features gated by plan. Everything else in the platform is available to both.
//
// Adding a feature here is all it takes to gate it: `planHasFeature` drives the
// API guards (lib/entitlements.ts), the client hook (lib/useEntitlements.ts)
// and the <PlanGate> UI, so server and client can never disagree.

export type PlanFeature =
  /** Event Staff Manager: hiring/managing an event staff roster. */
  | 'event_staff_manager'
  /** Per-role permission matrix for staff accounts. */
  | 'staff_permissions'
  /** Assigning payout split percentages to vendors. */
  | 'vendor_payout_splits';

export const PLAN_FEATURES: readonly PlanFeature[] = [
  'event_staff_manager',
  'staff_permissions',
  'vendor_payout_splits',
] as const;

/** Copy used by upgrade prompts, so the wording is identical everywhere. */
export const PLAN_FEATURE_META: Record<PlanFeature, { label: string; blurb: string }> = {
  event_staff_manager: {
    label: 'Event Staff Manager',
    blurb: 'Build a staff roster and put up to 100 event staff on payroll.',
  },
  staff_permissions: {
    label: 'Staff Roles & Permissions',
    blurb: 'Control what each role can see and edit across your agency.',
  },
  vendor_payout_splits: {
    label: 'Vendor Payout Splits',
    blurb: 'Assign payout percentages so vendors are paid automatically.',
  },
};

/** The plan a customer must be on to use each gated feature. */
export const FEATURE_REQUIRED_PLAN: Record<PlanFeature, PlanCode> = {
  event_staff_manager: 'A1',
  staff_permissions: 'A1',
  vendor_payout_splits: 'A1',
};

/** True when `tier` includes `feature`. Tier 'none' includes nothing gated. */
export function planHasFeature(
  tier: SubscriptionTier | string | null | undefined,
  feature: PlanFeature
): boolean {
  const normalized = normalizeTier(tier);
  if (normalized === 'none') return false;
  return planByCode(normalized)?.gatedFeatures.includes(feature) ?? false;
}

/** Every gated feature as an allow/deny map — handy for API and hook payloads. */
export function featureMapForTier(
  tier: SubscriptionTier | string | null | undefined
): Record<PlanFeature, boolean> {
  return PLAN_FEATURES.reduce(
    (acc, feature) => ({ ...acc, [feature]: planHasFeature(tier, feature) }),
    {} as Record<PlanFeature, boolean>
  );
}

/** Monthly subscribers may anchor billing to any of these days. */
export const BILLING_DAY_MIN = 1;
export const BILLING_DAY_MAX = 28;

export interface PlanPrice {
  /** Amount in cents, as sent to Stripe */
  amount: number;
  /** Display string, e.g. "$19" */
  label: string;
  /** Period label shown next to the price */
  period: string;
  /** Env var holding the Stripe Price ID for this plan + interval */
  envVar: string;
}

export interface Plan {
  /** Canonical lowercase ID used in URLs and request bodies */
  id: PlanId;
  /** Uppercase plan code stored in agencies.subscription_tier */
  code: PlanCode;
  name: string;
  /** Short name for tight UI spots */
  shortName: string;
  description: string;
  monthly: PlanPrice;
  annual: PlanPrice;
  /** Mastermind account role seats included */
  mastermindSeats: number;
  /** Event staff allowed on payroll via Event Staff Manager (0 = not included) */
  eventStaffLimit: number;
  /** Plan-gated capabilities this plan unlocks. */
  gatedFeatures: PlanFeature[];
  features: string[];
  popular?: boolean;
  badge?: string;
  /** CTA inside the onboarding flow */
  cta: string;
  /** CTA on the public landing page */
  ctaLanding: string;
  href: string;

  // ── Back-compat display fields (monthly) ───────────────────────────────────
  /** Monthly display price, e.g. "$19" */
  price: string;
  /** Monthly price as a number, for comparisons */
  priceNum: number;
  /** Monthly period label */
  period: string;
}

export const PLANS: Plan[] = [
  {
    id: 'sp1',
    code: 'SP1',
    name: 'Single Planner Plan',
    shortName: 'SP1',
    description: 'The complete planning suite for one planner.',
    monthly: { amount: 1900, label: '$19', period: '/month', envVar: 'STRIPE_PRICE_ID_SP1_MONTHLY' },
    annual:  { amount: 11900, label: '$119', period: '/year',  envVar: 'STRIPE_PRICE_ID_SP1_ANNUAL' },
    mastermindSeats: 1,
    eventStaffLimit: 0,
    gatedFeatures: [],
    features: [
      'One mastermind account role seat',
      'Unlimited events',
      'Financial ledger & invoicing',
      'Vendor management suite',
      'Document vault & e-sign',
      'iQue timeline generation',
      'Client portals & mood boards',
      'Run of show & floor plans',
      'Choose your billing date (1st–28th)',
    ],
    cta: 'Start SP1',
    ctaLanding: 'Get Started',
    href: '/onboarding?plan=sp1',
    popular: false,
    price: '$19',
    priceNum: 19,
    period: '/month',
  },
  {
    id: 'a1',
    code: 'A1',
    name: 'Agency Plan',
    shortName: 'A1',
    description: 'For agencies running events with staff on payroll.',
    monthly: { amount: 4900, label: '$49', period: '/month', envVar: 'STRIPE_PRICE_ID_A1_MONTHLY' },
    annual:  { amount: 24900, label: '$249', period: '/year',  envVar: 'STRIPE_PRICE_ID_A1_ANNUAL' },
    mastermindSeats: 1,
    eventStaffLimit: 100,
    gatedFeatures: ['event_staff_manager', 'staff_permissions', 'vendor_payout_splits'],
    features: [
      'Everything in SP1',
      'Event Staff Manager & payroll',
      'Up to 100 event staff on payroll',
      'Staff roles & permissions control',
      'Vendor payout splits',
      'Choose your billing date (1st–28th)',
    ],
    cta: 'Start A1',
    ctaLanding: 'Get Started',
    href: '/onboarding?plan=a1',
    popular: true,
    badge: 'Most Popular',
    price: '$49',
    priceNum: 49,
    period: '/month',
  },
];

/**
 * Tier codes used before the SP1/A1 rename. Existing agency rows may still hold
 * these, so reads must normalize rather than assume the new codes.
 */
export const LEGACY_TIER_ALIASES: Record<string, PlanCode> = {
  Z1: 'SP1',
  Z3: 'A1',
};

/** Look up a plan by id or code (case-insensitive). Falls back to SP1. */
export function getPlan(idOrCode: string | null | undefined): Plan {
  if (!idOrCode) return PLANS[0];
  const needle = idOrCode.toLowerCase();
  const aliased = LEGACY_TIER_ALIASES[idOrCode.toUpperCase()];
  return (
    PLANS.find((p) => p.id === needle || p.code.toLowerCase() === needle) ??
    (aliased ? PLANS.find((p) => p.code === aliased)! : undefined) ??
    PLANS[0]
  );
}

/** Strict lookup by plan code — returns null instead of a fallback. */
export function planByCode(code: string | null | undefined): Plan | null {
  if (!code) return null;
  const normalized = normalizeTier(code);
  if (normalized === 'none') return null;
  return PLANS.find((p) => p.code === normalized) ?? null;
}

/** Normalize any stored tier value (including legacy Z1/Z3) to a current code. */
export function normalizeTier(value: string | null | undefined): SubscriptionTier {
  if (!value) return 'none';
  const upper = value.toUpperCase();
  if (upper === 'NONE') return 'none';
  if (upper === 'SP1' || upper === 'A1') return upper as PlanCode;
  return LEGACY_TIER_ALIASES[upper] ?? 'none';
}

/** Resolve the configured Stripe Price ID for a plan + interval. */
export function priceIdFor(code: PlanCode, interval: BillingInterval): string | undefined {
  const plan = PLANS.find((p) => p.code === code);
  if (!plan) return undefined;
  const val = process.env[interval === 'annual' ? plan.annual.envVar : plan.monthly.envVar]?.trim();
  if (!val || val.includes('placeholder')) return undefined;
  return val;
}

/** Reverse lookup: which plan and interval does this Stripe Price ID represent? */
export function planFromPriceId(
  priceId: string | null | undefined
): { plan: Plan; interval: BillingInterval } | null {
  if (!priceId) return null;
  for (const plan of PLANS) {
    if (priceId === process.env[plan.monthly.envVar]) return { plan, interval: 'monthly' };
    if (priceId === process.env[plan.annual.envVar]) return { plan, interval: 'annual' };
  }
  // Legacy single-interval env vars from the Z1/Z3 era.
  if (priceId === process.env.STRIPE_PRICE_ID_Z1) {
    return { plan: getPlan('sp1'), interval: 'monthly' };
  }
  if (priceId === process.env.STRIPE_PRICE_ID_Z3) {
    return { plan: getPlan('a1'), interval: 'monthly' };
  }
  return null;
}

/** Amount in cents for a plan + interval. */
export function amountFor(code: PlanCode, interval: BillingInterval): number {
  const plan = PLANS.find((p) => p.code === code);
  if (!plan) return 0;
  return interval === 'annual' ? plan.annual.amount : plan.monthly.amount;
}

/** True when `day` is a billing anchor day we accept. */
export function isValidBillingDay(day: unknown): day is number {
  return (
    typeof day === 'number' &&
    Number.isInteger(day) &&
    day >= BILLING_DAY_MIN &&
    day <= BILLING_DAY_MAX
  );
}

/** Percentage saved by paying annually instead of monthly. */
export function annualSavingsPct(code: PlanCode): number {
  const plan = PLANS.find((p) => p.code === code);
  if (!plan) return 0;
  const monthlyYearly = plan.monthly.amount * 12;
  if (monthlyYearly === 0) return 0;
  return Math.round(((monthlyYearly - plan.annual.amount) / monthlyYearly) * 100);
}

/** Event staff payroll allowance for a stored tier value. */
export function eventStaffLimitForTier(tier: string | null | undefined): number {
  return planByCode(normalizeTier(tier))?.eventStaffLimit ?? 0;
}
