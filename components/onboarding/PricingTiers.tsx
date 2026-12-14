'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Loader2, User, Users, CalendarDays, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import {
  PLANS,
  BILLING_DAY_MIN,
  BILLING_DAY_MAX,
  annualSavingsPct,
  type PlanId,
  type BillingInterval,
} from '@/lib/plans';

const PLAN_ICONS = [
  { icon: User,  iconColor: 'text-indigo-400', iconBg: 'bg-indigo-500/10', roleHeadline: 'I am a Solo Planner' },
  { icon: Users, iconColor: 'text-purple-400', iconBg: 'bg-purple-500/10', roleHeadline: 'We are an Agency'    },
];

const PLAN_STYLES = [
  {
    border: 'border-white/10',
    selectedBorder: 'border-indigo-500/70 ring-2 ring-indigo-500/25',
    bg: 'bg-white/[0.02]',
    ctaStyle: 'bg-white/10 hover:bg-white/20 text-white',
    selectedCta: 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/25',
  },
  {
    border: 'border-indigo-500/40',
    selectedBorder: 'border-purple-500/80 ring-2 ring-purple-500/25',
    bg: 'bg-indigo-950/20',
    ctaStyle: 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/25',
    selectedCta: 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-lg shadow-indigo-500/30',
  },
];

const BILLING_DAYS = Array.from(
  { length: BILLING_DAY_MAX - BILLING_DAY_MIN + 1 },
  (_, i) => BILLING_DAY_MIN + i
);

function ordinal(n: number) {
  const suffix = n % 100 >= 11 && n % 100 <= 13 ? 'th'
    : n % 10 === 1 ? 'st'
    : n % 10 === 2 ? 'nd'
    : n % 10 === 3 ? 'rd'
    : 'th';
  return `${n}${suffix}`;
}

export interface BillingSelection {
  planId: PlanId;
  interval: BillingInterval;
  billingDay: number | null;
}

interface PricingTiersProps {
  /** Called when the user confirms checkout for a plan (used when already authenticated). */
  onSelect?: (planId: PlanId, options: { interval: BillingInterval; billingDay: number | null }) => void;
  /** Controlled selection callback (used when unauthenticated so user selects a plan before signup). */
  selectedPlanId?: PlanId;
  onPlanSelectChange?: (selection: BillingSelection) => void;
  /** Pre-highlight a plan by ID (from ?plan= query param) */
  initialPlanId?: PlanId | string;
  /** Optional busy plan ID controlled by parent */
  busyPlanId?: PlanId | null;
  /** Whether the user is already signed in (changes button text cleanly) */
  isAuthenticated?: boolean;
}

export default function PricingTiers({
  onSelect,
  selectedPlanId,
  onPlanSelectChange,
  initialPlanId,
  busyPlanId = null,
  isAuthenticated = true,
}: PricingTiersProps) {
  const [localLoadingTier, setLocalLoadingTier] = useState<string | null>(null);
  const [interval, setInterval] = useState<BillingInterval>('monthly');
  const [internalSelected, setInternalSelected] = useState<PlanId>(
    initialPlanId === 'a1' ? 'a1' : 'sp1'
  );
  const [billingDay, setBillingDay] = useState<number>(() =>
    Math.min(new Date().getDate(), BILLING_DAY_MAX)
  );

  const activePlan = selectedPlanId ?? internalSelected;
  const activeLoading = busyPlanId ?? localLoadingTier;

  const notifyPlanChange = (nextPlan: PlanId, nextInterval: BillingInterval, nextDay: number) => {
    setInternalSelected(nextPlan);
    onPlanSelectChange?.({
      planId: nextPlan,
      interval: nextInterval,
      billingDay: nextInterval === 'monthly' ? nextDay : null,
    });
  };

  const handleIntervalChange = (nextInterval: BillingInterval) => {
    setInterval(nextInterval);
    notifyPlanChange(activePlan, nextInterval, billingDay);
  };

  const handleDayChange = (nextDay: number) => {
    setBillingDay(nextDay);
    notifyPlanChange(activePlan, interval, nextDay);
  };

  const handleSelect = async (planId: PlanId) => {
    if (activeLoading) return;
    const selectedDay = interval === 'monthly' ? billingDay : null;

    notifyPlanChange(planId, interval, billingDay);

    // When unauthenticated in combined onboarding mode, choosing a plan selects it for signup + checkout
    if (!isAuthenticated && onPlanSelectChange) {
      return;
    }

    if (onSelect) {
      onSelect(planId, { interval, billingDay: selectedDay });
      return;
    }

    setLocalLoadingTier(planId);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        window.location.assign(`/onboarding?plan=${encodeURIComponent(planId)}`);
        return;
      }
      const res = await fetch('/api/checkout_sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ plan: planId, interval, billingDay: selectedDay }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.assign(data.url);
      } else {
        console.error('[PricingTiers] No checkout URL returned:', data.error);
        setLocalLoadingTier(null);
      }
    } catch (err) {
      console.error('[PricingTiers] Checkout error:', err);
      setLocalLoadingTier(null);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto">
      {/* Billing interval toggle */}
      <div className="flex justify-center mb-5">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10">
          {(['monthly', 'annual'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => handleIntervalChange(option)}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                interval === option
                  ? 'bg-white text-zinc-900'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {option === 'monthly' ? 'Monthly' : 'Annual'}
              {option === 'annual' && (
                <span className={`ml-1.5 text-[10px] font-black uppercase tracking-wider ${
                  interval === 'annual' ? 'text-indigo-600' : 'text-indigo-400'
                }`}>
                  Save {annualSavingsPct('A1')}%
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Recurring billing date — monthly only */}
      {interval === 'monthly' ? (
        <div className="flex flex-wrap items-center justify-center gap-2 mb-6 text-sm">
          <CalendarDays className="w-4 h-4 text-zinc-500" />
          <label htmlFor="billing-day" className="text-zinc-400">
            Bill me on the
          </label>
          <select
            id="billing-day"
            value={billingDay}
            onChange={(e) => handleDayChange(Number(e.target.value))}
            className="bg-white/[0.06] border border-white/10 rounded-lg px-2.5 py-1.5 text-white font-semibold focus:outline-none focus:border-indigo-500/60"
          >
            {BILLING_DAYS.map((day) => (
              <option key={day} value={day} className="bg-zinc-900">
                {ordinal(day)}
              </option>
            ))}
          </select>
          <span className="text-zinc-400">of each month.</span>
          <span className="text-zinc-500 text-xs w-full text-center mt-1">
            Pay for your first month today, then on the {ordinal(billingDay)} from then on.
          </span>
        </div>
      ) : (
        <p className="text-center text-zinc-500 text-xs mb-6">
          Billed once today, then every year on this date.
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
        {PLANS.map((plan, index) => {
          const { icon: Icon, iconColor, iconBg, roleHeadline } = PLAN_ICONS[index];
          const { border, selectedBorder, bg, ctaStyle, selectedCta } = PLAN_STYLES[index];
          const isLoading = activeLoading === plan.id;
          const isSelected = activePlan === plan.id;

          return (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 + 0.1, duration: 0.4 }}
              onClick={() => notifyPlanChange(plan.id, interval, billingDay)}
              className={`relative rounded-2xl border p-6 sm:p-7 flex flex-col transition-all cursor-pointer ${bg} ${
                isSelected ? `${selectedBorder} shadow-2xl shadow-indigo-500/15` : `${border} hover:border-white/25`
              }`}
            >
              {/* Popular / selected badge */}
              {(plan.popular || isSelected) && (
                <div className="absolute -top-3.5 left-0 right-0 flex justify-center">
                  <span className="bg-indigo-500 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1.5 shadow-md shadow-indigo-500/30">
                    <LogoIcon className="w-3 h-3" />
                    {isSelected ? 'Selected Plan' : (plan.badge ?? 'Most Popular')}
                  </span>
                </div>
              )}

              {/* Icon + Role + Plan Name */}
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-11 h-11 rounded-xl ${iconBg} flex items-center justify-center shrink-0`}>
                  <Icon className={`w-5 h-5 ${iconColor}`} />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-300">{roleHeadline}</p>
                  <h3 className="text-lg font-bold text-white">{plan.name} ({plan.shortName})</h3>
                  <p className="text-[11px] text-zinc-500">{plan.description}</p>
                </div>
              </div>

              {/* Price */}
              <div className="mb-5 flex items-baseline gap-1">
                <span className="text-4xl font-black text-white">
                  {interval === 'annual' ? plan.annual.label : plan.monthly.label}
                </span>
                <span className="text-zinc-500 text-sm font-medium">
                  {interval === 'annual' ? '/year' : '/month'}
                </span>
              </div>

              {/* Features */}
              <ul className="flex-1 space-y-2.5 mb-6">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <Check className={`w-4 h-4 shrink-0 mt-0.5 ${isSelected || plan.popular ? 'text-indigo-400' : 'text-zinc-500'}`} />
                    <span className="text-zinc-300 text-sm leading-snug">{feature}</span>
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void handleSelect(plan.id);
                }}
                disabled={activeLoading !== null}
                className={`w-full py-3 rounded-xl font-bold text-sm transition-all flex justify-center items-center gap-2 ${
                  isSelected ? selectedCta : ctaStyle
                } disabled:opacity-60 disabled:cursor-not-allowed`}
              >
                {isLoading ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Redirecting to Checkout…</>
                ) : isAuthenticated ? (
                  <>
                    <span>Continue to Payment ({plan.shortName})</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                ) : isSelected ? (
                  <span>Selected — Sign Up Below ↓</span>
                ) : (
                  <span>Select {plan.shortName}</span>
                )}
              </button>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
