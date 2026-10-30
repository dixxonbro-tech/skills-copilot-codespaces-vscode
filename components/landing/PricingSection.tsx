'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { Check, ArrowRight } from 'lucide-react';
import { PLANS, annualSavingsPct } from '@/lib/plans';

// Visual styles per plan — matches PLANS array order (SP1, A1)
const PLAN_STYLES = [
  {
    card: 'border border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.04] hover:border-white/[0.1]',
    btn:  'border border-white/[0.12] text-white/80 hover:text-white hover:bg-white/[0.06] hover:border-white/[0.18]',
  },
  {
    card: 'border-2 border-indigo-500/40 bg-gradient-to-b from-indigo-500/[0.08] to-transparent shadow-xl shadow-indigo-500/10',
    btn:  'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:scale-[1.02] active:scale-[0.98]',
  },
];

export default function PricingSection() {
  return (
    <section id="pricing" className="relative py-16 sm:py-24 md:py-32">
      {/* Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        <div className="absolute top-1/3 left-1/4 w-[300px] sm:w-[500px] h-[300px] sm:h-[500px] bg-indigo-500/[0.04] blur-[120px] sm:blur-[200px] rounded-full" />
        <div className="absolute bottom-1/3 right-1/4 w-[250px] sm:w-[400px] h-[250px] sm:h-[400px] bg-purple-500/[0.04] blur-[100px] sm:blur-[180px] rounded-full" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10 sm:mb-16 md:mb-20"
        >
          <p className="text-[12px] sm:text-[13px] font-semibold uppercase tracking-widest text-emerald-400 mb-3">
            Pricing
          </p>
          <h2 className="text-[26px] sm:text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-white">
            Simple, transparent
            <span className="text-white/40"> pricing.</span>
          </h2>
          <p className="mt-3 sm:mt-4 text-[15px] sm:text-lg text-white/40 max-w-xl mx-auto">
            No hidden fees. No per-event charges. Choose your billing date.
          </p>
        </motion.div>

        {/* Plans — Horizontal scroll snap on mobile */}
        <div className="flex md:grid md:grid-cols-2 gap-4 sm:gap-6 max-w-3xl mx-auto overflow-x-auto snap-x snap-mandatory md:overflow-visible pb-4 md:pb-0 -mx-4 px-4 md:mx-auto scrollbar-hide">
          {PLANS.map((plan, i) => {
            const styles = PLAN_STYLES[i];
            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className={`relative group rounded-2xl p-6 sm:p-8 transition-all duration-300 snap-center min-w-[280px] sm:min-w-[300px] md:min-w-0 flex-shrink-0 md:flex-shrink ${styles.card}`}
              >
                {/* Badge */}
                {plan.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 text-[11px] font-semibold text-white uppercase tracking-wider whitespace-nowrap">
                    {plan.badge}
                  </div>
                )}

                <div className="mb-5 sm:mb-6">
                  <h3 className="text-base sm:text-lg font-semibold text-white mb-1">{plan.name}</h3>
                  <p className="text-[12px] sm:text-[13px] text-white/35">{plan.description}</p>
                </div>

                <div className="mb-6 sm:mb-8">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl sm:text-4xl font-bold text-white">{plan.monthly.label}</span>
                    <span className="text-[13px] sm:text-[14px] text-white/35">{plan.monthly.period}</span>
                  </div>
                  <p className="mt-1.5 text-[12px] sm:text-[13px] text-white/35">
                    or {plan.annual.label}/year — save {annualSavingsPct(plan.code)}%
                  </p>
                </div>

                <Link
                  href={plan.href}
                  id={`pricing-cta-${plan.id}`}
                  className={`group/btn w-full inline-flex h-11 items-center justify-center gap-2 rounded-full text-[14px] font-semibold transition-all active:scale-[0.97] ${styles.btn}`}
                >
                  <span>{plan.ctaLanding}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
                </Link>

                <ul className="mt-6 sm:mt-8 space-y-2.5 sm:space-y-3">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5 sm:gap-3 text-[12px] sm:text-[13px] text-white/50">
                      <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400/80 mt-0.5 flex-shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
