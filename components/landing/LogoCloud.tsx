'use client';

import { motion } from 'framer-motion';

const logos = [
  'Wedding Wire', 'The Knot', 'Eventbrite', 'Honeybook', 'Aisle Planner',
  'Social Tables', 'AllSeated', 'Bizzabo',
];

export default function LogoCloud() {
  return (
    <section className="relative py-5 sm:py-7 border-y border-white/[0.05] bg-white/[0.01]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-center text-[10px] sm:text-[11px] font-semibold text-zinc-500 uppercase tracking-widest mb-3.5 sm:mb-4"
        >
          Trusted by teams who produce unforgettable events
        </motion.p>
        <div className="flex flex-wrap items-center justify-center gap-x-5 sm:gap-x-9 md:gap-x-11 gap-y-2">
          {logos.map((name) => (
            <div
              key={name}
              className="text-zinc-600 hover:text-zinc-400 transition-colors text-[12px] sm:text-[14px] font-semibold tracking-wide"
            >
              {name}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
