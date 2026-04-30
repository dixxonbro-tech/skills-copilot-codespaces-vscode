'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { Check, ArrowRight } from 'lucide-react';

const plans = [
  {
    name: 'Starter',
    price: 'Free',
    period: 'forever',
    description: 'Perfect for solo planners just getting started.',
    features: [
      'Up to 3 active events',
      '1 team member',
      'Basic financial tracking',
      'Client mood board',
      'Offline mode',
      'Community support',
    ],
    cta: 'Get Started',
    href: '/onboarding',
    highlighted: false,
  },
  {
    name: 'Professional',
    price: '$29',
    period: '/month',
    description: 'For growing planners and small teams.',
    features: [
      'Unlimited events',
      'Up to 10 team members',
      'Advanced financial ledger',
      'Vendor management suite',
      'Document vault & e-sign',
      'AI timeline generation',
      'Client portal access',
      'Priority email support',
    ],
    cta: 'Start Free Trial',
    href: '/onboarding',
    highlighted: true,
    badge: 'Most Popular',
  },
  {
    name: 'Enterprise',
    price: '$79',
    period: '/month',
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
    cta: 'Contact Sales',
    href: '/onboarding',
    highlighted: false,
  },
];

export default function PricingSection() {
  return (
    <section id="pricing" className="relative py-24 md:py-32">
      {/* Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        <div className="absolute top-1/3 left-1/4 w-[500px] h-[500px] bg-indigo-500/[0.04] blur-[200px] rounded-full" />
        <div className="absolute bottom-1/3 right-1/4 w-[400px] h-[400px] bg-purple-500/[0.04] blur-[180px] rounded-full" />
      </div>

      <div className="relative max-w-7xl mx-auto px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16 md:mb-20"
        >
          <p className="text-[13px] font-semibold uppercase tracking-widest text-emerald-400 mb-3">
            Pricing
          </p>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-white">
            Simple, transparent
            <span className="text-white/40"> pricing.</span>
          </h2>
          <p className="mt-4 text-lg text-white/40 max-w-xl mx-auto">
            No hidden fees. No per-event charges. Scale as you grow.
          </p>
        </motion.div>

        {/* Plans */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className={`relative group rounded-2xl p-8 transition-all duration-300 ${
                plan.highlighted
                  ? 'border-2 border-indigo-500/40 bg-gradient-to-b from-indigo-500/[0.08] to-transparent shadow-xl shadow-indigo-500/10'
                  : 'border border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.04] hover:border-white/[0.1]'
              }`}
            >
              {/* Badge */}
              {plan.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 text-[11px] font-semibold text-white uppercase tracking-wider">
                  {plan.badge}
                </div>
              )}

              <div className="mb-6">
                <h3 className="text-lg font-semibold text-white mb-1">{plan.name}</h3>
                <p className="text-[13px] text-white/35">{plan.description}</p>
              </div>

              <div className="flex items-baseline gap-1 mb-8">
                <span className="text-4xl font-bold text-white">{plan.price}</span>
                <span className="text-[14px] text-white/35">{plan.period}</span>
              </div>

              <Link
                href={plan.href}
                className={`group/btn w-full inline-flex h-11 items-center justify-center gap-2 rounded-full text-[14px] font-semibold transition-all ${
                  plan.highlighted
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:scale-[1.02] active:scale-[0.98]'
                    : 'border border-white/[0.12] text-white/80 hover:text-white hover:bg-white/[0.06] hover:border-white/[0.18]'
                }`}
              >
                <span>{plan.cta}</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
              </Link>

              <ul className="mt-8 space-y-3">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-3 text-[13px] text-white/50">
                    <Check className="w-4 h-4 text-emerald-400/80 mt-0.5 flex-shrink-0" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
