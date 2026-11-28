'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { Check, ArrowRight } from 'lucide-react';
import { LogoIcon } from '@/components/ui/LogoIcon';
import { PLANS, annualSavingsPct } from '@/lib/plans';

const PLAN_STYLES = [
  {
    card: 'border border-white/[0.07] bg-[#0c0c12]/80 hover:border-white/[0.14]',
    btn:  'border border-white/[0.12] bg-white/[0.03] text-zinc-200 hover:text-white hover:bg-white/[0.07]',
  },
  {
    card: 'border border-indigo-500/45 bg-gradient-to-b from-indigo-500/[0.09] via-[#0c0c14] to-[#0c0c12] shadow-xl shadow-indigo-500/10',
    btn:  'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:scale-[1.01]',
  },
];

export default function PricingSection() {
  return (
    <section id="pricing" className="relative py-10 sm:py-14 md:py-18 border-t border-white/[0.04]">
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="text-center mb-6 sm:mb-8"
        >
          <p className="text-[11px] sm:text-[12px] font-semibold uppercase tracking-widest text-indigo-400 mb-2">
            Pricing
          </p>
          <h2 className="text-[24px] sm:text-3xl md:text-4xl font-bold tracking-tight text-white">
            Simple, transparent <span className="text-zinc-500">pricing.</span>
          </h2>
          <p className="mt-2 text-[14px] sm:text-[15px] text-zinc-400 max-w-xl mx-auto">
            No hidden fees. No per-event charges. Choose your billing date.
          </p>
        </motion.div>

        {/* Plans — pt-5 ensures the top-mounted badge is never clipped on mobile overflow scroll */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 max-w-3xl mx-auto pt-4">
          {PLANS.map((plan, i) => {
            const styles = PLAN_STYLES[i];
            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.45, delay: i * 0.08 }}
                className={`relative rounded-2xl p-5 sm:p-6 transition-all duration-200 flex flex-col ${styles.card}`}
              >
                {/* Badge */}
                {plan.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 pl-2 pr-3 py-0.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 text-[10px] font-bold text-white uppercase tracking-wider whitespace-nowrap flex items-center gap-1.5 shadow-md shadow-indigo-500/30">
                    <span className="w-3.5 h-3.5 rounded-full overflow-hidden bg-[#0d0d0f] flex items-center justify-center">
                      <LogoIcon className="w-full h-full object-cover" />
                    </span>
                    {plan.badge}
                  </div>
                )}

                <div className="flex items-start justify-between gap-3 mb-4">
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-white">{plan.name}</h3>
                    <p className="text-[12px] text-zinc-400 mt-0.5">{plan.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="flex items-baseline justify-end gap-0.5">
                      <span className="text-2xl sm:text-3xl font-extrabold text-white">{plan.monthly.label}</span>
                      <span className="text-[12px] text-zinc-400">{plan.monthly.period}</span>
                    </div>
                    <p className="text-[11px] text-indigo-300/80">
                      {plan.annual.label}/yr · save {annualSavingsPct(plan.code)}%
                    </p>
                  </div>
                </div>

                <Link
                  href={plan.href}
                  id={`pricing-cta-${plan.id}`}
                  className={`group/btn w-full inline-flex h-10 items-center justify-center gap-2 rounded-full text-[13.5px] font-semibold transition-all active:scale-[0.98] ${styles.btn}`}
                >
                  <span>{plan.ctaLanding}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
                </Link>

                <ul className="mt-4 pt-4 border-t border-white/[0.06] grid grid-cols-1 gap-2">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-[12px] sm:text-[12.5px] text-zinc-300">
                      <Check className="w-3.5 h-3.5 text-indigo-400 mt-0.5 shrink-0" />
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
