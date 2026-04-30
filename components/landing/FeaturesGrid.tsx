'use client';

import { motion } from 'framer-motion';
import {
  LayoutDashboard, DollarSign, Users, FileText,
  CalendarDays, Palette, ClipboardList, Wifi,
} from 'lucide-react';

const features = [
  {
    icon: LayoutDashboard,
    title: 'Multi-Tenant Dashboards',
    description: 'Role-based views for Masterminds, Coordinators, Clients, and Vendors — all under one roof.',
    gradient: 'from-indigo-500 to-blue-500',
    glow: 'bg-indigo-500/20',
  },
  {
    icon: DollarSign,
    title: 'Financial Command Center',
    description: 'Track revenue, expenses, vendor payments, and profit margins with real-time ledger analytics.',
    gradient: 'from-emerald-500 to-teal-500',
    glow: 'bg-emerald-500/20',
  },
  {
    icon: Users,
    title: 'Vendor Ecosystem',
    description: 'Manage vendor contracts, ratings, availability, and communication from a single pipeline.',
    gradient: 'from-purple-500 to-pink-500',
    glow: 'bg-purple-500/20',
  },
  {
    icon: FileText,
    title: 'Document Vault',
    description: 'Store, organize, and share contracts, BEOs, permits, and mood boards securely.',
    gradient: 'from-amber-500 to-orange-500',
    glow: 'bg-amber-500/20',
  },
  {
    icon: CalendarDays,
    title: 'Smart Timeline Engine',
    description: 'AI-generated run-of-show timelines that adapt in real time as plans change.',
    gradient: 'from-cyan-500 to-blue-500',
    glow: 'bg-cyan-500/20',
  },
  {
    icon: Palette,
    title: 'Client Mood Board',
    description: 'Drag-and-drop creative canvas for clients to curate their event vision collaboratively.',
    gradient: 'from-pink-500 to-rose-500',
    glow: 'bg-pink-500/20',
  },
  {
    icon: ClipboardList,
    title: 'Task Orchestration',
    description: 'Kanban boards, checklists, assignments, and deadline tracking across your entire team.',
    gradient: 'from-violet-500 to-purple-500',
    glow: 'bg-violet-500/20',
  },
  {
    icon: Wifi,
    title: 'Offline-First Architecture',
    description: 'Full functionality without internet. Changes sync seamlessly when connectivity returns.',
    gradient: 'from-sky-500 to-indigo-500',
    glow: 'bg-sky-500/20',
  },
];

const cardVariants = {
  offscreen: { opacity: 0, y: 30 },
  onscreen: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

export default function FeaturesGrid() {
  return (
    <section id="features" className="relative py-16 sm:py-24 md:py-32">
      {/* Background orb */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] sm:w-[800px] h-[300px] sm:h-[600px] bg-indigo-500/[0.05] blur-[120px] sm:blur-[200px] rounded-full pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10 sm:mb-16 md:mb-20"
        >
          <p className="text-[12px] sm:text-[13px] font-semibold uppercase tracking-widest text-indigo-400 mb-3">
            Features
          </p>
          <h2 className="text-[26px] sm:text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-white">
            Everything your agency needs.
            <br className="hidden md:block" />
            <span className="text-white/40"> Nothing it doesn&apos;t.</span>
          </h2>
          <p className="mt-3 sm:mt-4 text-[15px] sm:text-lg text-white/40 max-w-2xl mx-auto">
            From planning to post-event analytics, Zyntune gives your team a competitive edge
            with purpose-built tools for every stage of production.
          </p>
        </motion.div>

        {/* Features Grid — 2 columns on mobile, 4 on desktop */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {features.map((feat, i) => (
            <motion.div
              key={feat.title}
              custom={i}
              initial="offscreen"
              whileInView="onscreen"
              viewport={{ once: true, amount: 0.3 }}
              variants={cardVariants}
              className="group relative rounded-xl sm:rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 sm:p-6 hover:bg-white/[0.04] hover:border-white/[0.1] transition-all duration-300"
            >
              {/* Hover glow — disabled on mobile for GPU savings */}
              <div className={`absolute -inset-px rounded-2xl ${feat.glow} blur-xl opacity-0 group-hover:opacity-30 transition-opacity duration-500 hidden sm:block`} />

              <div className="relative">
                <div className={`inline-flex w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-gradient-to-br ${feat.gradient} items-center justify-center mb-3 sm:mb-4 shadow-lg`}>
                  <feat.icon className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                </div>
                <h3 className="text-[13px] sm:text-[15px] font-semibold text-white mb-1.5 sm:mb-2">
                  {feat.title}
                </h3>
                <p className="text-[11px] sm:text-[13px] leading-relaxed text-white/40">
                  {feat.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
