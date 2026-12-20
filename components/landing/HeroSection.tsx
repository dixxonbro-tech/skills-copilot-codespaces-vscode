'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion } from 'framer-motion';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { ArrowRight, Play } from 'lucide-react';
import { DEMO_DOMAIN_URL } from '@/lib/demo-data';

// Defer heavy dashboard illustration JS until after hero copy paints
const DashboardPreview = dynamic(() => import('@/components/landing/DashboardPreview'), {
  ssr: true,
  loading: () => <div className="h-[340px] bg-[#0b0b10] rounded-b-xl animate-pulse" />,
});

export default function HeroSection() {
  return (
    <section className="relative pt-20 pb-10 sm:pt-24 sm:pb-14 md:pt-28 md:pb-16 overflow-hidden">
      {/* Lightweight Ambient Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 inset-x-0 h-[360px] sm:h-[460px] bg-gradient-to-b from-indigo-600/10 via-violet-600/5 to-transparent" />
        <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[320px] sm:w-[640px] h-[220px] sm:h-[340px] bg-indigo-500/12 blur-[90px] sm:blur-[130px] rounded-full" />
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.12) 1px, transparent 1px)`,
            backgroundSize: '56px 56px',
          }}
        />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="inline-flex items-center gap-2 pl-2 pr-3.5 py-1 rounded-full bg-[#0d0d14] border border-indigo-500/30 shadow-sm shadow-indigo-500/10 text-[12px] sm:text-[13px] font-medium text-indigo-300 mb-4 sm:mb-5"
          >
            <span className="w-5 h-5 rounded-full overflow-hidden bg-[#0d0d0f] ring-1 ring-indigo-500/50 flex items-center justify-center shrink-0">
              <LogoIcon className="w-full h-full object-cover" />
            </span>
            <span className="whitespace-nowrap">Powered by iQue</span>
          </motion.div>

          {/* Heading */}
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05 }}
            className="text-[28px] leading-[1.12] sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight max-w-4xl"
          >
            <span className="text-white">Plan, Manage, Connect,{' '}</span>
            <br className="hidden sm:block" />
            <span className="text-white">Coordinate, Follow-Up,</span>{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-purple-400 bg-clip-text text-transparent">
              all on upQue.
            </span>
          </motion.h1>

          {/* Subheading */}
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-3.5 sm:mt-4 text-[14px] sm:text-base md:text-lg text-zinc-400 max-w-2xl leading-relaxed px-2"
          >
            upQue unifies planning, coordination, financials, and vendor management
            into one intelligent workspace. Built for every planner who refuses to settle.
          </motion.p>

          {/* CTA Row */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="mt-5 sm:mt-6 flex flex-row items-center justify-center gap-2.5 sm:gap-3.5 w-full sm:w-auto px-2 sm:px-0"
          >
            <Link
              href="/onboarding"
              id="hero-cta-primary"
              className="group relative flex-1 sm:flex-initial inline-flex h-11 sm:h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-5 sm:px-7 text-[14px] sm:text-[15px] font-semibold text-white shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <span>Get Started Free</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <a
              href={DEMO_DOMAIN_URL}
              id="hero-cta-demo"
              className="group flex-1 sm:flex-initial inline-flex h-11 sm:h-12 items-center justify-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.03] px-5 sm:px-7 text-[14px] sm:text-[15px] font-medium text-zinc-200 hover:text-white hover:bg-white/[0.06] hover:border-indigo-500/30 transition-all active:scale-[0.98]"
            >
              <Play className="w-3.5 h-3.5 text-indigo-400" />
              <span>Start Demo</span>
            </a>
          </motion.div>

          {/* Trust badges + Login condensed into clean compact rows */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.25 }}
            className="mt-4 sm:mt-5 flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-6 gap-y-1.5 text-[11px] sm:text-[12px] text-zinc-400 px-2"
          >
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
              Plans from $19/month
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
              Cancel anytime
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
              SOC 2 compliant
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
              Works offline
            </span>
          </motion.div>

          <div className="mt-2.5 flex items-center justify-center gap-2 text-[12px] sm:text-[13px] text-zinc-500">
            <span>Already have an account?</span>
            <Link href="/login" className="text-indigo-400 hover:text-indigo-300 font-medium transition-colors">Planner Login</Link>
            <span className="text-white/15">·</span>
            <Link href="/login/client" className="text-violet-400 hover:text-violet-300 font-medium transition-colors">Client Portal</Link>
          </div>

          {/* Dashboard Preview */}
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="relative mt-7 sm:mt-10 w-full max-w-5xl"
          >
            <div className="absolute -inset-3 bg-gradient-to-r from-indigo-500/15 via-violet-500/15 to-purple-500/10 blur-2xl rounded-3xl opacity-60 pointer-events-none" />
            <div className="relative rounded-2xl border border-indigo-500/20 bg-[#0c0c10]/90 p-1 sm:p-1.5 shadow-2xl shadow-black/60">
              {/* Browser chrome */}
              <div className="flex items-center gap-2 px-3 py-1.5 sm:py-2 border-b border-white/[0.06]">
                <div className="flex gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-white/15" />
                  <div className="w-2 h-2 rounded-full bg-white/15" />
                  <div className="w-2 h-2 rounded-full bg-white/15" />
                </div>
                <div className="ml-2 flex-1 h-5 rounded-md bg-white/[0.04] flex items-center justify-center sm:justify-start px-2.5">
                  <span className="text-[10px] text-zinc-500 font-mono">upque.app/dashboard</span>
                </div>
              </div>
              <DashboardPreview />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
