'use client';

import { motion } from 'framer-motion';
import {
  Zap, Shield, Globe, BarChart3,
} from 'lucide-react';

const stats = [
  { icon: Zap, value: '99.9%', label: 'Uptime SLA', color: 'text-amber-400' },
  { icon: Shield, value: 'SOC 2', label: 'Type II Certified', color: 'text-emerald-400' },
  { icon: Globe, value: '140+', label: 'Countries Served', color: 'text-blue-400' },
  { icon: BarChart3, value: '50K+', label: 'Events Managed', color: 'text-purple-400' },
];

export default function StatsSection() {
  return (
    <section className="relative py-14 sm:py-20 border-y border-white/[0.04]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 md:gap-12">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="text-center"
            >
              <stat.icon className={`w-4 h-4 sm:w-5 sm:h-5 ${stat.color} mx-auto mb-2 sm:mb-3 opacity-70`} />
              <p className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-0.5 sm:mb-1">{stat.value}</p>
              <p className="text-[11px] sm:text-[13px] text-white/35 font-medium">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
