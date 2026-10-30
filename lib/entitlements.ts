/**
 * lib/entitlements.ts — Plan-based feature gating.
 *
 * `agencies.subscription_tier` was written by the Stripe webhook but never read
 * anywhere, so paid entitlements were unenforced. This module is the single
 * place that turns a stored tier into an allow/deny decision.
 *
 * Gates two kinds of limit:
 *   - Metered:  event staff on payroll (A1 allows 100, SP1 allows none).
 *   - Boolean:  the A1-only capabilities in `PlanFeature` (lib/plans.ts).
 */

import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  normalizeTier,
  planByCode,
  eventStaffLimitForTier,
  planHasFeature,
  featureMapForTier,
  FEATURE_REQUIRED_PLAN,
  PLAN_FEATURE_META,
  type SubscriptionTier,
  type PlanFeature,
} from '@/lib/plans';

export interface AgencyEntitlements {
  agencyId: string | null;
  tier: SubscriptionTier;
  planName: string;
  /** Event staff allowed on payroll; 0 means the feature is not included. */
  eventStaffLimit: number;
  /** Allow/deny for every plan-gated capability. */
  features: Record<PlanFeature, boolean>;
  /** True when the subscription is in a state that should grant access. */
  active: boolean;
}

const ACTIVE_STATUSES = new Set(['active', 'trialing', 'past_due']);

/** Load the entitlements for the agency owned by `ownerId`. */
export async function getEntitlementsForOwner(
  db: SupabaseClient,
  ownerId: string
): Promise<AgencyEntitlements> {
  const { data: agency } = await db
    .from('agencies')
    .select('id, subscription_tier, subscription_status')
    .eq('owner_id', ownerId)
    .maybeSingle();

  return toEntitlements(
    agency?.id ?? null,
    agency?.subscription_tier as string | null,
    agency?.subscription_status as string | null
  );
}

/** Load the entitlements for a specific agency row. */
export async function getEntitlementsForAgency(
  db: SupabaseClient,
  agencyId: string
): Promise<AgencyEntitlements> {
  const { data: agency } = await db
    .from('agencies')
    .select('id, subscription_tier, subscription_status')
    .eq('id', agencyId)
    .maybeSingle();

  return toEntitlements(
    agency?.id ?? null,
    agency?.subscription_tier as string | null,
    agency?.subscription_status as string | null
  );
}

function toEntitlements(
  agencyId: string | null,
  rawTier: string | null,
  status: string | null
): AgencyEntitlements {
  const tier = normalizeTier(rawTier);
  const plan = planByCode(tier);
  return {
    agencyId,
    tier,
    planName: plan?.name ?? 'No plan',
    eventStaffLimit: eventStaffLimitForTier(tier),
    features: featureMapForTier(tier),
    // No status recorded yet is treated as active so that provisioning races do
    // not lock a paying customer out of their own account.
    active: status === null || ACTIVE_STATUSES.has(status),
  };
}

export interface StaffCapResult {
  allowed: boolean;
  /** HTTP status to return when `allowed` is false. */
  status: number;
  error?: string;
  current: number;
  limit: number;
}

/**
 * Check whether one more event staff member can be added under the plan.
 *
 * `EventStaff` is the payroll role the A1 plan meters. Other roles
 * (Coordinator, DJ, Assistant, ...) are not counted against the cap.
 */
export async function checkEventStaffCapacity(
  db: SupabaseClient,
  entitlements: AgencyEntitlements,
  role: string
): Promise<StaffCapResult> {
  const limit = entitlements.eventStaffLimit;

  if (role !== 'EventStaff') {
    return { allowed: true, status: 200, current: 0, limit };
  }

  if (limit === 0) {
    return {
      allowed: false,
      status: 402,
      error:
        `Event staff payroll is part of the Agency Plan (A1). ` +
        `Your current plan is ${entitlements.planName}. Upgrade to add staff to payroll.`,
      current: 0,
      limit,
    };
  }

  if (!entitlements.active) {
    return {
      allowed: false,
      status: 402,
      error: 'Your subscription is not active. Update billing to add event staff.',
      current: 0,
      limit,
    };
  }

  let query = db
    .from('staff')
    .select('id', { count: 'exact', head: true })
    .eq('role', 'EventStaff');

  // Scope the count to the agency when we know it; otherwise fall back to a
  // global count, which is still safer than not counting at all.
  if (entitlements.agencyId) {
    query = query.eq('agency_id', entitlements.agencyId);
  }

  const { count, error } = await query;

  if (error) {
    // Never block a legitimate add because the count query failed.
    console.error('[entitlements] Failed to count event staff:', error.message);
    return { allowed: true, status: 200, current: 0, limit };
  }

  const current = count ?? 0;

  if (current >= limit) {
    return {
      allowed: false,
      status: 402,
      error: `Your plan includes up to ${limit} event staff on payroll and you have ${current}. Remove a member or contact us to raise the limit.`,
      current,
      limit,
    };
  }

  return { allowed: true, status: 200, current, limit };
}

// ── Boolean feature gating ───────────────────────────────────────────────────

/** True when the loaded entitlements include `feature`. */
export function hasFeature(
  entitlements: AgencyEntitlements,
  feature: PlanFeature
): boolean {
  return entitlements.features[feature] ?? planHasFeature(entitlements.tier, feature);
}

export interface FeatureDenial {
  error: string;
  feature: PlanFeature;
  featureLabel: string;
  requiredPlan: string;
  currentPlan: SubscriptionTier;
  upgradeUrl: string;
}

/**
 * Guard a route on a plan-gated feature.
 *
 * Returns `null` when access is allowed, or a ready-to-return 402 response when
 * it is not. 402 (Payment Required) rather than 403 so the client can tell an
 * upgrade prompt apart from a genuine permission error.
 *
 *   const denied = await requireFeature(admin, user.id, 'event_staff_manager');
 *   if (denied) return denied;
 */
export async function requireFeature(
  db: SupabaseClient,
  ownerId: string,
  feature: PlanFeature
): Promise<NextResponse | null> {
  const entitlements = await getEntitlementsForOwner(db, ownerId);
  return featureDenialResponse(entitlements, feature);
}

/** Same check as `requireFeature` for callers that already loaded entitlements. */
export function featureDenialResponse(
  entitlements: AgencyEntitlements,
  feature: PlanFeature
): NextResponse | null {
  if (hasFeature(entitlements, feature) && entitlements.active) return null;

  const required = FEATURE_REQUIRED_PLAN[feature];
  const label = PLAN_FEATURE_META[feature].label;

  // An A1 customer whose payment lapsed gets a distinct message: the plan is
  // right, the billing is not, so telling them to upgrade would be wrong.
  const error = hasFeature(entitlements, feature)
    ? `Your subscription is not active. Update billing to use ${label}.`
    : `${label} is part of the Agency Plan (${required}). ` +
      `Your current plan is ${entitlements.planName}.`;

  const body: FeatureDenial = {
    error,
    feature,
    featureLabel: label,
    requiredPlan: required,
    currentPlan: entitlements.tier,
    upgradeUrl: '/dashboard/settings/billing',
  };

  return NextResponse.json(body, { status: 402 });
}
