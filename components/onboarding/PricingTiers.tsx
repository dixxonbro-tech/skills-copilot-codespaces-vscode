'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Loader2, Sparkles, Zap, Building2 } from 'lucide-react';

interface PricingTiersProps {
  /** If provided, intercepts tier selection (used in standalone landing page) */
  onSelect?: (tier: string) => void;
}

const tiers = [
  {
    id: 'free',
    name: 'Starter',
    price: 'Free',
    priceNum: null,
    icon: Sparkles,
    iconColor: 'text-zinc-400',
    iconBg: 'bg-zinc-500/10',
    border: 'border-white/10',
    bg: 'bg-white/[0.02]',
    cta: 'Get started free',
    ctaStyle: 'bg-white/10 hover:bg-white/20 text-white',
    description: 'Perfect for solo planners just getting started.',
    features: [
      'Up to 3 active events',
      '1 team member',
      'Basic financial tracking',
      'Client mood board',
      'Offline mode',
      'Community support',
    ],
  },
  {
    id: 'Z1',
    name: 'Professional',
    price: '$29',
    priceNum: 29,
    icon: Zap,
    iconColor: 'text-indigo-400',
    iconBg: 'bg-indigo-500/10',
    border: 'border-indigo-500/40',
    bg: 'bg-indigo-950/20',
    popular: true,
    cta: 'Start Professional',
    ctaStyle: 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/25',
    description: 'For growing planners and small teams.',
    features: [
      'Unlimited events',
      'Up to 10 team members',
      'Advanced financial ledger',
      'Vendor management suite',
      'Document vault & e-sign',
      'Zynn AI timeline generation',
      'Client portal access',
      'Priority email support',
    ],
  },
  {
    id: 'Z3',
    name: 'Enterprise',
    price: '$79',
    priceNum: 79,
    icon: Building2,
    iconColor: 'text-amber-400',
    iconBg: 'bg-amber-500/10',
    border: 'border-amber-500/20',
    bg: 'bg-amber-950/10',
    cta: 'Start Enterprise',
    ctaStyle: 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white shadow-lg shadow-amber-500/20',
    description: 'For agencies and production companies at scale.',
    features: [
      'Everything in Professional',
      'Unlimited team members',
      'Multi-agency management',
      'SSO & advanced security',
      'QuickBooks integration',
      'Custom branding & white-label',
      'Dedicated account manager',
      'Custom API access & SLA',
    ],
  },
];

export default function PricingTiers({ onSelect }: PricingTiersProps) {
  const [loadingTier, setLoadingTier] = useState<string | null>(null);

  const handleSelect = async (tierId: string, tierName: string) => {
    if (loadingTier) return;
    setLoadingTier(tierId);

    // If parent wants to handle (e.g. landing page), delegate up
    if (onSelect) {
      onSelect(tierId);
      return;
    }

    // Free tier — skip Stripe, go straight to company setup
    if (tierId === 'free') {
      window.location.href = '/onboarding?step=company&tier=free';
      return;
    }

    try {
      const res = await fetch('/api/checkout_sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier: tierId }),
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {tiers.map((tier, index) => {
          const Icon = tier.icon;
          const isLoading = loadingTier === tier.id;
          return (
            <motion.div
              key={tier.id}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 + 0.15, duration: 0.45 }}
              className={`relative rounded-2xl border p-7 flex flex-col transition-all ${tier.bg} ${tier.border} ${
                tier.popular ? 'shadow-2xl shadow-indigo-500/10 scale-[1.02] z-10' : ''
              }`}
            >
              {/* Popular badge */}
              {tier.popular && (
                <div className="absolute -top-3.5 left-0 right-0 flex justify-center">
                  <span className="bg-indigo-500 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1.5">
                    <LogoIcon className="w-3 h-3" /> Most Popular
                  </span>
                </div>
              )}

              {/* Icon + Name */}
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-10 h-10 rounded-xl ${tier.iconBg} flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 ${tier.iconColor}`} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">{tier.name}</h3>
                  <p className="text-[11px] text-zinc-500">{tier.description}</p>
                </div>
              </div>

              {/* Price */}
              <div className="mb-6 flex items-baseline gap-1">
                <span className="text-4xl font-black text-white">{tier.price}</span>
                {tier.priceNum && (
                  <span className="text-zinc-500 text-sm font-medium">/mo</span>
                )}
                {!tier.priceNum && (
                  <span className="text-zinc-500 text-sm font-medium">forever</span>
                )}
              </div>

              {/* Features */}
              <ul className="flex-1 space-y-3 mb-7">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <Check className={`w-4 h-4 shrink-0 mt-0.5 ${tier.popular ? 'text-indigo-400' : 'text-zinc-500'}`} />
                    <span className="text-zinc-300 text-sm leading-snug">{feature}</span>
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <button
                onClick={() => handleSelect(tier.id, tier.name)}
                disabled={loadingTier !== null}
                className={`w-full py-3 rounded-xl font-bold text-sm transition-all flex justify-center items-center gap-2 ${tier.ctaStyle} disabled:opacity-60 disabled:cursor-not-allowed`}
              >
                {isLoading ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Redirecting…</>
                ) : (
                  tier.cta
                )}
              </button>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
