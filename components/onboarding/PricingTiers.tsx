'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface PricingTiersProps {
  onSelect?: (tier: string) => void;
}

const tiers = [
  {
    name: 'Starter',
    price: 'Free',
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
    name: 'Professional',
    price: '$29',
    popular: true,
    description: 'For growing planners and small teams.',
    features: [
      'Unlimited events',
      'Up to 10 team members',
      'Advanced financial ledger',
      'Vendor management suite',
      'Document vault & e-sign',
      'AI timeline generation (Zynn AI)',
      'Client portal access',
      'Priority email support',
    ],
  },
  {
    name: 'Enterprise',
    price: '$79',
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
  const router = useRouter();

  const handleSelect = async (tierName: string) => {
    setLoadingTier(tierName);
    
    if (onSelect) {
      onSelect(tierName);
      // Wait for parent handler if provided, then proceed
      return;
    }

    try {
      const response = await fetch('/api/checkout_sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tier: tierName }),
      });

      const data = await response.json();

      if (data.url) {
        window.location.href = data.url; // Redirect to Stripe Checkout
      } else {
        console.error('Failed to create checkout session:', data.error);
        setLoadingTier(null);
      }
    } catch (error) {
      console.error('Error:', error);
      setLoadingTier(null);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-16">
        <motion.h2 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-4xl font-extrabold text-white tracking-tight"
        >
          Choose your Zyntune Plan
        </motion.h2>
        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mt-4 text-xl text-zinc-400"
        >
          Unlock the full power of Zynn for your event company.
        </motion.p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {tiers.map((tier, index) => (
          <motion.div
            key={tier.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.15 + 0.3 }}
            className={`relative rounded-3xl border p-8 flex flex-col ${
              tier.popular 
                ? 'bg-indigo-950/20 border-indigo-500 shadow-2xl shadow-indigo-500/10 scale-105 z-10' 
                : 'bg-black/40 border-white/10 backdrop-blur-sm'
            }`}
          >
            {tier.popular && (
              <div className="absolute -top-4 left-0 right-0 flex justify-center">
                <span className="bg-indigo-500 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1">
                  <LogoIcon className="w-3 h-3" /> Most Popular
                </span>
              </div>
            )}

            <div className="mb-6">
              <h3 className="text-2xl font-semibold text-white">{tier.name}</h3>
              <p className="text-zinc-400 mt-2 text-sm">{tier.description}</p>
            </div>

            <div className="mb-8 flex items-baseline text-white">
              <span className="text-5xl font-extrabold tracking-tight">{tier.price}</span>
              <span className="text-zinc-400 ml-1 font-medium">{tier.price === 'Free' ? 'forever' : '/mo'}</span>
            </div>

            <ul className="flex-1 space-y-4 mb-8">
              {tier.features.map((feature) => (
                <li key={feature} className="flex items-start">
                  <Check className={`w-5 h-5 shrink-0 mr-3 ${tier.popular ? 'text-indigo-400' : 'text-zinc-500'}`} />
                  <span className="text-zinc-300 text-sm">{feature}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={() => handleSelect(tier.name)}
              disabled={loadingTier !== null}
              className={`w-full py-4 rounded-xl font-semibold transition-all flex justify-center items-center ${
                tier.popular
                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/25'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              } disabled:opacity-70 disabled:cursor-not-allowed`}
            >
              {loadingTier === tier.name ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                `Select ${tier.name}`
              )}
            </button>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
