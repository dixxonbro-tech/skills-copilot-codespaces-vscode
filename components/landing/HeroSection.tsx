'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion } from 'framer-motion';
import Link from 'next/link';
import DashboardPreview from '@/components/landing/DashboardPreview';
import { ArrowRight, Play } from 'lucide-react';

export default function HeroSection() {
  return (
    <section className="relative pt-24 pb-16 sm:pt-32 sm:pb-20 md:pt-40 md:pb-32 overflow-hidden">
      {/* Ambient Background */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Top gradient wash */}
        <div className="absolute top-0 inset-x-0 h-[400px] sm:h-[600px] bg-gradient-to-b from-indigo-600/8 via-purple-600/4 to-transparent" />
        {/* Left orb - smaller on mobile */}
        <div className="absolute top-32 left-[5%] sm:left-[10%] w-[280px] sm:w-[500px] h-[280px] sm:h-[500px] bg-indigo-500/15 blur-[100px] sm:blur-[150px] rounded-full" />
        {/* Right orb - smaller on mobile */}
        <div className="absolute top-48 right-[5%] sm:right-[10%] w-[220px] sm:w-[400px] h-[220px] sm:h-[400px] bg-purple-500/12 blur-[80px] sm:blur-[130px] rounded-full" />
        {/* Grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
            backgroundSize: '60px 60px',
          }}
        />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 text-[12px] sm:text-sm font-medium text-indigo-300 mb-6 sm:mb-8"
          >
            <LogoIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 flex-shrink-0" />
            <span className="whitespace-nowrap">Powered by iQue</span>
          </motion.div>

          {/* Heading */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-[32px] leading-[1.12] sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight max-w-5xl"
          >
            <span className="text-white">Plan, Manage, Connect,{' '}</span>
            <br className="hidden sm:block" />
            <span className="text-white">Coordinate, Follow-Up,</span>
            <br className="hidden sm:block" />
            <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              {' '}all on upQue.
            </span>
          </motion.h1>

          {/* Subheading */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-5 sm:mt-6 text-[15px] sm:text-lg md:text-xl text-white/50 max-w-2xl leading-relaxed px-2"
          >
            upQue unifies planning, coordination, financials, and vendor management
            into one intelligent workspace. Built for every planner who refuses to settle.

          </motion.p>

          {/* CTA Row */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center gap-3 sm:gap-4 w-full sm:w-auto px-4 sm:px-0"
          >
            <Link
              href="/onboarding"
              id="hero-cta-primary"
              className="group relative w-full sm:w-auto inline-flex h-[52px] sm:h-13 items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 px-8 text-[15px] sm:text-[15px] font-semibold text-white shadow-xl shadow-indigo-500/25 hover:shadow-indigo-500/40 transition-all hover:scale-[1.03] active:scale-[0.97]"
            >
              <span>Get Started Free</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>
            <button
              id="hero-cta-demo"
              className="group w-full sm:w-auto inline-flex h-[52px] sm:h-13 items-center justify-center gap-2.5 rounded-full border border-white/[0.12] bg-white/[0.03] px-8 text-[15px] font-medium text-white/80 hover:text-white hover:bg-white/[0.06] hover:border-white/[0.18] transition-all active:scale-[0.97]"
            >
              <Play className="w-4 h-4 text-indigo-400" />
              <span>Watch Demo</span>
            </button>
          </motion.div>

          {/* Trust badges */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="mt-8 sm:mt-12 flex flex-wrap items-center justify-center gap-x-6 sm:gap-x-8 gap-y-2.5 sm:gap-y-3 text-[12px] sm:text-[13px] text-white/30 px-4"
          >
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/80" />
              Free 14-day trial
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/80" />
              No credit card required
            </span>
            <span className="flex items-center gap-1.5 hidden xs:flex">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/80" />
              SOC 2 compliant
            </span>
            <span className="flex items-center gap-1.5 hidden xs:flex">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/80" />
              Works offline
            </span>
          </motion.div>

          {/* Secondary login row */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.7 }}
            className="mt-4 flex items-center justify-center gap-2 text-[13px] text-white/30"
          >
            Already have an account?{' '}
            <Link href="/login" className="text-violet-400/70 hover:text-violet-400 transition-colors">Planner Login</Link>
            <span className="text-white/15">·</span>
            <Link href="/login/client" className="text-rose-400/70 hover:text-rose-400 transition-colors">Client Portal</Link>
          </motion.div>

          {/* Dashboard Preview */}
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="relative mt-12 sm:mt-20 w-full max-w-5xl"
          >
            {/* Glow behind */}
            <div className="absolute -inset-4 bg-gradient-to-r from-indigo-500/20 via-purple-500/15 to-pink-500/10 blur-3xl rounded-3xl opacity-60" />
            {/* Frame */}
            <div className="relative rounded-2xl border border-white/[0.08] bg-[#0c0c0f]/80 backdrop-blur-sm p-1 sm:p-1.5 shadow-2xl shadow-black/50">
              {/* Browser chrome */}
              <div className="flex items-center gap-2 px-3 sm:px-4 py-2 sm:py-2.5 border-b border-white/[0.06]">
                <div className="flex gap-1.5">
                  <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-white/10" />
                  <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-white/10" />
                  <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-white/10" />
                </div>
                <div className="ml-2 sm:ml-3 flex-1 h-5 sm:h-6 rounded-md bg-white/[0.04] flex items-center px-2 sm:px-3">
                  <span className="text-[10px] sm:text-[11px] text-white/20 font-mono">upque.site/dashboard</span>
                </div>
              </div>
              {/* Live Dashboard */}
              <DashboardPreview />
              {/* Shine overlay */}
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-white/[0.03] to-transparent pointer-events-none" />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
