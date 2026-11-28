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
    accent: 'text-indigo-400 bg-indigo-500/12 border-indigo-500/25',
  },
  {
    icon: DollarSign,
    title: 'Financial Command Center',
    description: 'Track revenue, expenses, vendor payments, and profit margins with real-time ledger analytics.',
    accent: 'text-emerald-400 bg-emerald-500/12 border-emerald-500/25',
  },
  {
    icon: Users,
    title: 'Vendor Ecosystem',
    description: 'Manage vendor contracts, ratings, availability, and communication from a single pipeline.',
    accent: 'text-violet-400 bg-violet-500/12 border-violet-500/25',
  },
  {
    icon: FileText,
    title: 'Document Vault',
    description: 'Store, organize, and share contracts, BEOs, permits, and mood boards securely.',
    accent: 'text-amber-400 bg-amber-500/12 border-amber-500/25',
  },
  {
    icon: CalendarDays,
    title: 'Smart Timeline Engine',
    description: 'AI-generated run-of-show timelines that adapt in real time as plans change.',
    accent: 'text-cyan-400 bg-cyan-500/12 border-cyan-500/25',
  },
  {
    icon: Palette,
    title: 'Client Mood Board',
    description: 'Drag-and-drop creative canvas for clients to curate their event vision collaboratively.',
    accent: 'text-pink-400 bg-pink-500/12 border-pink-500/25',
  },
  {
    icon: ClipboardList,
    title: 'Task Orchestration',
    description: 'Kanban boards, checklists, assignments, and deadline tracking across your entire team.',
    accent: 'text-purple-400 bg-purple-500/12 border-purple-500/25',
  },
  {
    icon: Wifi,
    title: 'Offline-First Architecture',
    description: 'Full functionality without internet. Changes sync seamlessly when connectivity returns.',
    accent: 'text-sky-400 bg-sky-500/12 border-sky-500/25',
  },
];

export default function FeaturesGrid() {
  return (
    <section id="features" className="relative py-10 sm:py-14 md:py-18">
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
          className="text-center mb-7 sm:mb-10"
        >
          <p className="text-[11px] sm:text-[12px] font-semibold uppercase tracking-widest text-indigo-400 mb-2">
            Features
          </p>
          <h2 className="text-[24px] sm:text-3xl md:text-4xl font-bold tracking-tight text-white">
            Everything your agency needs.{' '}
            <span className="text-zinc-500">Nothing it doesn&apos;t.</span>
          </h2>
          <p className="mt-2.5 text-[14px] sm:text-[15px] text-zinc-400 max-w-2xl mx-auto">
            From planning to post-event analytics, upQue gives your team a competitive edge
            with purpose-built tools for every stage of production.
          </p>
        </motion.div>

        {/* Features Grid — 2 cols mobile, 2/4 cols tablet/desktop */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3.5">
          {features.map((feat, i) => (
            <motion.div
              key={feat.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: i * 0.04 }}
              className="group relative rounded-xl sm:rounded-2xl border border-white/[0.06] bg-[#0c0c12]/80 p-3.5 sm:p-5 hover:bg-white/[0.04] hover:border-indigo-500/30 transition-all duration-200"
            >
              <div className="flex items-center gap-2.5 mb-2 sm:mb-2.5">
                <div className={`inline-flex w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl border items-center justify-center shrink-0 ${feat.accent}`}>
                  <feat.icon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                </div>
                <h3 className="text-[12.5px] sm:text-[14px] font-semibold text-white leading-snug">
                  {feat.title}
                </h3>
              </div>
              <p className="text-[11px] sm:text-[12.5px] leading-relaxed text-zinc-400">
                {feat.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
