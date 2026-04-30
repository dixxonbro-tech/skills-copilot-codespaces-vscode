'use client';

import { motion } from 'framer-motion';
import { UserPlus, Layers, Rocket } from 'lucide-react';

const steps = [
  {
    step: '01',
    icon: UserPlus,
    title: 'Onboard Your Team',
    description: 'Create your agency, invite coordinators, and configure roles in under 5 minutes. Zynn AI pre-populates templates tailored to your event types.',
    gradient: 'from-indigo-500 to-blue-500',
  },
  {
    step: '02',
    icon: Layers,
    title: 'Build Your Events',
    description: 'Add events, assign vendors, set budgets, and build timelines with drag-and-drop simplicity. Clients access their own branded portal.',
    gradient: 'from-purple-500 to-pink-500',
  },
  {
    step: '03',
    icon: Rocket,
    title: 'Execute Flawlessly',
    description: 'Go live with real-time task tracking, vendor coordination, and AI-powered alerts. Post-event analytics show exactly what drove success.',
    gradient: 'from-amber-500 to-orange-500',
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="relative py-16 sm:py-24 md:py-32">
      {/* Divider line */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1px] h-16 sm:h-20 bg-gradient-to-b from-transparent via-white/10 to-transparent" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10 sm:mb-16 md:mb-20"
        >
          <p className="text-[12px] sm:text-[13px] font-semibold uppercase tracking-widest text-purple-400 mb-3">
            How It Works
          </p>
          <h2 className="text-[26px] sm:text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-white">
            Three steps to
            <span className="text-white/40"> production mastery.</span>
          </h2>
        </motion.div>

        {/* Steps — Vertical stack on mobile, horizontal on desktop */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-8 md:gap-6">
          {steps.map((item, i) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.12 }}
              className="relative group"
            >
              {/* Connector line (desktop) */}
              {i < steps.length - 1 && (
                <div className="hidden md:block absolute top-12 left-[calc(50%+40px)] right-0 h-[1px] bg-gradient-to-r from-white/10 to-transparent" />
              )}

              {/* Mobile connector dot */}
              {i < steps.length - 1 && (
                <div className="md:hidden absolute -bottom-2 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-white/10" />
              )}

              <div className="relative rounded-xl sm:rounded-2xl border border-white/[0.06] bg-white/[0.015] p-6 sm:p-8 hover:bg-white/[0.03] transition-all duration-300 text-center">
                {/* Step number */}
                <div className="text-[48px] sm:text-[64px] font-black text-white/[0.04] leading-none absolute top-3 sm:top-4 right-4 sm:right-6 select-none">
                  {item.step}
                </div>

                {/* Icon */}
                <div className={`inline-flex w-11 h-11 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-gradient-to-br ${item.gradient} items-center justify-center mb-4 sm:mb-5 shadow-lg mx-auto`}>
                  <item.icon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </div>

                <h3 className="text-base sm:text-lg font-semibold text-white mb-2 sm:mb-3">{item.title}</h3>
                <p className="text-[13px] sm:text-[14px] leading-relaxed text-white/40 max-w-sm mx-auto">
                  {item.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
