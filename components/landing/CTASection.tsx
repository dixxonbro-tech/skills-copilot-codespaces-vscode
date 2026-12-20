'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { DEMO_DOMAIN_URL } from '@/lib/demo-data';

export default function CTASection() {
  return (
    <section className="relative py-10 sm:py-14 md:py-16 overflow-hidden">
      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="relative rounded-2xl sm:rounded-3xl border border-indigo-500/25 bg-gradient-to-b from-indigo-500/[0.08] via-[#0c0c14] to-[#0a0a0f] px-5 py-8 sm:px-10 sm:py-12 text-center overflow-hidden shadow-2xl shadow-indigo-500/5"
        >
          <div className="inline-flex items-center gap-2 pl-2 pr-3.5 py-1 rounded-full bg-[#0d0d14] border border-indigo-500/30 text-[12px] font-medium text-indigo-300 mb-4">
            <span className="w-4 h-4 rounded-full overflow-hidden bg-[#0d0d0f] ring-1 ring-indigo-500/50 flex items-center justify-center shrink-0">
              <LogoIcon className="w-full h-full object-cover" />
            </span>
            <span>Ready to transform your events?</span>
          </div>

          <h2 className="text-[24px] leading-tight sm:text-3xl md:text-4xl font-bold tracking-tight text-white">
            Start building extraordinary events <span className="text-zinc-500">today.</span>
          </h2>

          <p className="mt-2.5 sm:mt-3 text-[14px] sm:text-[15px] text-zinc-400 max-w-xl mx-auto">
            Join hundreds of event agencies already using upQue to deliver
            flawless productions on time and under budget.
          </p>

          <div className="mt-6 flex flex-row items-center justify-center gap-2.5 sm:gap-3.5">
            <Link
              href="/onboarding"
              id="cta-bottom-primary"
              className="group flex-1 sm:flex-initial inline-flex h-11 sm:h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-5 sm:px-8 text-[14px] sm:text-[15px] font-semibold text-white shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <span>Get Started Free</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <a
              href={DEMO_DOMAIN_URL}
              id="cta-bottom-demo"
              className="flex-1 sm:flex-initial inline-flex h-11 sm:h-12 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.03] px-5 sm:px-7 text-[14px] sm:text-[15px] font-medium text-zinc-200 hover:text-white hover:bg-white/[0.06] hover:border-indigo-500/30 transition-all active:scale-[0.98]"
            >
              Start Demo
            </a>
          </div>

          <div className="mt-4 pt-4 border-t border-white/[0.06] flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[12px] text-zinc-500">
            <span>Plans from $19/month · Pick your billing date · Cancel anytime</span>
            <span className="hidden sm:inline text-white/15">|</span>
            <div className="flex items-center gap-3">
              <Link href="/login" id="cta-planner-login" className="text-indigo-400 hover:text-indigo-300 font-medium transition-colors">
                Planner Login
              </Link>
              <span className="text-white/15">·</span>
              <Link href="/login/client" id="cta-client-login" className="text-violet-400 hover:text-violet-300 font-medium transition-colors">
                Client Portal
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
