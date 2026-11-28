'use client';

import { motion } from 'framer-motion';
import { UserPlus, Layers, Rocket } from 'lucide-react';

const steps = [
  {
    step: '01',
    icon: UserPlus,
    title: 'Onboard Your Team',
    description: 'Create your agency, invite coordinators, and configure roles in under 5 minutes. iQue pre-populates templates tailored to your event types.',
    accent: 'text-indigo-400 bg-indigo-500/12 border-indigo-500/25',
  },
  {
    step: '02',
    icon: Layers,
    title: 'Build Your Events',
    description: 'Add events, assign vendors, set budgets, and build timelines with drag-and-drop simplicity. Clients access their own branded portal.',
    accent: 'text-violet-400 bg-violet-500/12 border-violet-500/25',
  },
  {
    step: '03',
    icon: Rocket,
    title: 'Execute Flawlessly',
    description: 'Go live with real-time task tracking, vendor coordination, and AI-powered alerts. Post-event analytics show exactly what drove success.',
    accent: 'text-purple-400 bg-purple-500/12 border-purple-500/25',
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="relative py-10 sm:py-14 md:py-16 border-t border-white/[0.04]">
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
          className="text-center mb-7 sm:mb-10"
        >
          <p className="text-[11px] sm:text-[12px] font-semibold uppercase tracking-widest text-violet-400 mb-2">
            How It Works
          </p>
          <h2 className="text-[24px] sm:text-3xl md:text-4xl font-bold tracking-tight text-white">
            Three steps to <span className="text-zinc-500">production mastery.</span>
          </h2>
        </motion.div>

        {/* Steps — Compact horizontal cards on tablet/desktop, sleek rows on mobile */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
          {steps.map((item, i) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className="relative rounded-xl sm:rounded-2xl border border-white/[0.06] bg-[#0c0c12]/80 p-4 sm:p-6 hover:border-indigo-500/30 transition-all"
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`inline-flex w-10 h-10 rounded-xl border items-center justify-center ${item.accent}`}>
                  <item.icon className="w-5 h-5" />
                </div>
                <span className="text-2xl sm:text-3xl font-black text-white/[0.07] select-none tracking-tight">
                  {item.step}
                </span>
              </div>
              <h3 className="text-[15px] sm:text-base font-semibold text-white mb-1.5">{item.title}</h3>
              <p className="text-[12.5px] sm:text-[13.5px] leading-relaxed text-zinc-400">
                {item.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
