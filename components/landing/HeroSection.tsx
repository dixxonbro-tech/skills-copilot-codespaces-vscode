'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Sparkles, Play } from 'lucide-react';

export default function HeroSection() {
  return (
    <section className="relative pt-32 pb-20 md:pt-40 md:pb-32 overflow-hidden">
      {/* Ambient Background */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Top gradient wash */}
        <div className="absolute top-0 inset-x-0 h-[600px] bg-gradient-to-b from-indigo-600/8 via-purple-600/4 to-transparent" />
        {/* Left orb */}
        <div className="absolute top-32 left-[10%] w-[500px] h-[500px] bg-indigo-500/15 blur-[150px] rounded-full" />
        {/* Right orb */}
        <div className="absolute top-48 right-[10%] w-[400px] h-[400px] bg-purple-500/12 blur-[130px] rounded-full" />
        {/* Grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
            backgroundSize: '60px 60px',
          }}
        />
      </div>

      <div className="relative max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex flex-col items-center text-center">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 text-sm font-medium text-indigo-300 mb-8"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Powered by Zynn AI — Your Event Intelligence Engine</span>
          </motion.div>

          {/* Heading */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.08] max-w-5xl"
          >
            <span className="text-white">The production engine for</span>
            <br className="hidden sm:block" />
            <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              world-class events.
            </span>
          </motion.h1>

          {/* Subheading */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-6 text-lg md:text-xl text-white/50 max-w-2xl leading-relaxed"
          >
            Zyntune unifies planning, coordination, financials, and vendor management
            into one intelligent workspace. Built for agencies that refuse to settle.
          </motion.p>

          {/* CTA Row */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-10 flex flex-col sm:flex-row items-center gap-4"
          >
            <Link
              href="/onboarding"
              id="hero-cta-primary"
              className="group relative inline-flex h-13 items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 px-8 text-[15px] font-semibold text-white shadow-xl shadow-indigo-500/25 hover:shadow-indigo-500/40 transition-all hover:scale-[1.03] active:scale-[0.97]"
            >
              <span>Get Started Free</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>
            <button
              id="hero-cta-demo"
              className="group inline-flex h-13 items-center justify-center gap-2.5 rounded-full border border-white/[0.12] bg-white/[0.03] px-8 text-[15px] font-medium text-white/80 hover:text-white hover:bg-white/[0.06] hover:border-white/[0.18] transition-all"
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
            className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[13px] text-white/30"
          >
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/80" />
              Free 14-day trial
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/80" />
              No credit card required
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/80" />
              SOC 2 compliant
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/80" />
              Works offline
            </span>
          </motion.div>

          {/* Dashboard Preview */}
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="relative mt-20 w-full max-w-5xl"
          >
            {/* Glow behind */}
            <div className="absolute -inset-4 bg-gradient-to-r from-indigo-500/20 via-purple-500/15 to-pink-500/10 blur-3xl rounded-3xl opacity-60" />
            {/* Frame */}
            <div className="relative rounded-2xl border border-white/[0.08] bg-[#0c0c0f]/80 backdrop-blur-sm p-1.5 shadow-2xl shadow-black/50">
              {/* Browser chrome */}
              <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/[0.06]">
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
                  <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
                  <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
                </div>
                <div className="ml-3 flex-1 h-6 rounded-md bg-white/[0.04] flex items-center px-3">
                  <span className="text-[11px] text-white/20 font-mono">zyntune.site/dashboard</span>
                </div>
              </div>
              {/* Image */}
              <div className="rounded-b-xl overflow-hidden">
                <Image
                  src="/dashboard-preview.png"
                  alt="Zyntune Dashboard — Event management analytics, task boards, and financial summaries"
                  width={1200}
                  height={675}
                  className="w-full h-auto"
                  priority
                />
              </div>
              {/* Shine overlay */}
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-white/[0.03] to-transparent pointer-events-none" />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
