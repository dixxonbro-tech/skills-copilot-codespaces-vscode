'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Lock, ArrowRight, Sparkles } from 'lucide-react';
import { useEntitlements } from '@/lib/useEntitlements';
import { PLAN_FEATURE_META, FEATURE_REQUIRED_PLAN, planByCode, type PlanFeature } from '@/lib/plans';

interface PlanGateProps {
  feature: PlanFeature;
  children: React.ReactNode;
  /** Render nothing at all instead of an upgrade prompt (for nav items etc.) */
  hideWhenLocked?: boolean;
  /** Replacement node to render when locked. */
  fallback?: React.ReactNode;
}

/**
 * Wrap any A1-only UI. While entitlements load we render nothing, so locked
 * features never flash visible for a customer who cannot use them.
 */
export function PlanGate({ feature, children, hideWhenLocked, fallback }: PlanGateProps) {
  const { has, loaded } = useEntitlements();

  if (!loaded) return null;
  if (has(feature)) return <>{children}</>;
  if (hideWhenLocked) return null;
  if (fallback) return <>{fallback}</>;

  return <UpgradePrompt feature={feature} />;
}

/**
 * The standard "this needs A1" panel. Uses shared copy from lib/plans.ts so the
 * feature name and price shown here can never drift from the pricing page.
 */
export function UpgradePrompt({ feature }: { feature: PlanFeature }) {
  const meta = PLAN_FEATURE_META[feature];
  const requiredCode = FEATURE_REQUIRED_PLAN[feature];
  const plan = planByCode(requiredCode);
  const { planName, loaded } = useEntitlements();

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-12 text-center"
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10 ring-1 ring-amber-500/30">
        <Lock className="h-5 w-5 text-amber-400" aria-hidden="true" />
      </div>

      <h3 className="text-lg font-semibold text-white">{meta.label}</h3>

      <p className="mt-2 max-w-md text-sm text-white/60">{meta.blurb}</p>

      <p className="mt-4 max-w-md text-sm text-white/80">
        Included with the{' '}
        <span className="font-semibold text-white">
          {plan?.name ?? 'Agency Plan'} ({requiredCode})
        </span>
        {plan ? (
          <>
            {' '}&mdash; {plan.monthly.label}
            {plan.monthly.period} or {plan.annual.label}
            {plan.annual.period}
          </>
        ) : null}
        .
      </p>

      {loaded && (
        <p className="mt-1 text-xs text-white/40">You&rsquo;re currently on {planName}.</p>
      )}

      <Link
        href="/dashboard/settings/billing"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-semibold text-black transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
      >
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        Upgrade to {requiredCode}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </motion.div>
  );
}

/** Small inline lock badge for nav rows and section headers. */
export function PlanLockBadge({ requiredPlan = 'A1' }: { requiredPlan?: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-400 ring-1 ring-inset ring-amber-500/25"
      title={`Requires the ${requiredPlan} plan`}
    >
      <Lock className="h-2.5 w-2.5" aria-hidden="true" />
      {requiredPlan}
    </span>
  );
}
