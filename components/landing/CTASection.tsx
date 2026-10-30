'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export default function CTASection() {
  return (
    <section className="relative py-16 sm:py-24 md:py-32 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-indigo-500/[0.04] to-transparent" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] sm:w-[700px] h-[300px] sm:h-[500px] bg-indigo-500/[0.08] blur-[120px] sm:blur-[200px] rounded-full" />
      </div>

      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-[12px] sm:text-sm font-medium text-indigo-300 mb-6 sm:mb-8">
            <LogoIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 flex-shrink-0" />
            <span>Ready to transform your events?</span>
          </div>

          <h2 className="text-[26px] leading-tight sm:text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-white">
            Start building extraordinary
            <br className="hidden md:block" />
            {' '}events <span className="text-white/40">today.</span>
          </h2>

          <p className="mt-4 sm:mt-6 text-[15px] sm:text-lg text-white/40 max-w-xl mx-auto">
            Join hundreds of event agencies already using upQue to deliver
            flawless productions on time and under budget.
          </p>

          <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 px-4 sm:px-0">
            <Link
              href="/onboarding"
              id="cta-bottom-primary"
              className="group relative w-full sm:w-auto inline-flex h-[52px] sm:h-13 items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 px-10 text-[15px] font-semibold text-white shadow-xl shadow-indigo-500/25 hover:shadow-indigo-500/40 transition-all hover:scale-[1.03] active:scale-[0.97]"
            >
              <span>Get Started Free</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>
            <Link
              href="/onboarding?plan=enterprise"
              id="cta-bottom-demo"
              className="w-full sm:w-auto inline-flex h-[52px] sm:h-13 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.03] px-8 text-[15px] font-medium text-white/80 hover:text-white hover:bg-white/[0.06] hover:border-white/[0.18] transition-all active:scale-[0.97]"
            >
              Schedule a Demo
            </Link>
          </div>

          <p className="mt-5 sm:mt-6 text-[12px] sm:text-[13px] text-white/25">
            Plans from $19/month · Pick your billing date · Cancel anytime
          </p>

          <div className="mt-6 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6 text-[13px] text-white/30">
            <span>Already on upQue?</span>
            <div className="flex items-center gap-4">
              <Link href="/login" id="cta-planner-login" className="flex items-center gap-1.5 text-violet-400/60 hover:text-violet-400 transition-colors font-medium">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                Planner Login
              </Link>
              <span className="text-white/10">|</span>
              <Link href="/login/client" id="cta-client-login" className="flex items-center gap-1.5 text-rose-400/60 hover:text-rose-400 transition-colors font-medium">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
                Client Portal
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
