'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Loader2, Sparkles, Zap, Building2 } from 'lucide-react';
import { PLANS, type PlanId } from '@/lib/plans';

// Icon map — parallel to PLANS array order
const PLAN_ICONS = [
  { icon: Sparkles, iconColor: 'text-zinc-400',   iconBg: 'bg-zinc-500/10'  },
  { icon: Zap,      iconColor: 'text-indigo-400',  iconBg: 'bg-indigo-500/10'},
];

const PLAN_STYLES = [
  { border: 'border-white/10',       bg: 'bg-white/[0.02]',   ctaStyle: 'bg-white/10 hover:bg-white/20 text-white' },
  { border: 'border-indigo-500/40',  bg: 'bg-indigo-950/20',  ctaStyle: 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/25' },
];

interface PricingTiersProps {
  /** Called with the plan ID when user selects a tier. Parent handles Stripe / free flow. */
  onSelect?: (planId: string) => void;
  /** Pre-highlight a plan by ID (from ?plan= query param) */
  initialPlanId?: PlanId | string;
}

export default function PricingTiers({ onSelect, initialPlanId }: PricingTiersProps) {
  const [loadingTier, setLoadingTier] = useState<string | null>(null);

  const handleSelect = async (planId: string) => {
    if (loadingTier) return;
    setLoadingTier(planId);

    // Delegate to parent (onboarding page handles the business logic)
    if (onSelect) {
      onSelect(planId);
      return;
    }

    try {
      const plan = PLANS.find((p) => p.id === planId);
      const stripeId = plan?.stripeId;
      if (!stripeId) {
        setLoadingTier(null);
        return;
      }
      const res = await fetch('/api/checkout_sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier: stripeId }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        console.error('[PricingTiers] No checkout URL returned:', data.error);
        setLoadingTier(null);
      }
    } catch (err) {
      console.error('[PricingTiers] Checkout error:', err);
      setLoadingTier(null);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {PLANS.map((plan, index) => {
          const { icon: Icon, iconColor, iconBg } = PLAN_ICONS[index];
          const { border, bg, ctaStyle } = PLAN_STYLES[index];
          const isLoading = loadingTier === plan.id;
          const isHighlighted = initialPlanId ? plan.id === initialPlanId : plan.popular;

          return (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 + 0.15, duration: 0.45 }}
              className={`relative rounded-2xl border p-7 flex flex-col transition-all ${bg} ${border} ${
                isHighlighted ? 'shadow-2xl shadow-indigo-500/10 scale-[1.02] z-10' : ''
              }`}
            >
              {/* Popular / pre-selected badge */}
              {(plan.popular || plan.id === initialPlanId) && (
                <div className="absolute -top-3.5 left-0 right-0 flex justify-center">
                  <span className="bg-indigo-500 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1.5">
                    <LogoIcon className="w-3 h-3" />
                    {plan.id === initialPlanId && plan.id !== 'preferred' ? 'Selected' : (plan.badge ?? 'Most Popular')}
                  </span>
                </div>
              )}

              {/* Icon + Name */}
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 ${iconColor}`} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                  <p className="text-[11px] text-zinc-500">{plan.description}</p>
                </div>
              </div>

              {/* Price */}
              <div className="mb-6 flex items-baseline gap-1">
                <span className="text-4xl font-black text-white">{plan.price}</span>
                {plan.priceNum ? (
                  <span className="text-zinc-500 text-sm font-medium">/mo</span>
                ) : (
                  <span className="text-zinc-500 text-sm font-medium">forever</span>
                )}
              </div>

              {/* Features */}
              <ul className="flex-1 space-y-3 mb-7">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <Check className={`w-4 h-4 shrink-0 mt-0.5 ${plan.popular ? 'text-indigo-400' : 'text-zinc-500'}`} />
                    <span className="text-zinc-300 text-sm leading-snug">{feature}</span>
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <button
                onClick={() => handleSelect(plan.id)}
                disabled={loadingTier !== null}
                className={`w-full py-3 rounded-xl font-bold text-sm transition-all flex justify-center items-center gap-2 ${ctaStyle} disabled:opacity-60 disabled:cursor-not-allowed`}
              >
                {isLoading ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Redirecting…</>
                ) : (
                  plan.cta
                )}
              </button>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
