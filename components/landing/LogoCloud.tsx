'use client';

import { motion } from 'framer-motion';

const logos = [
  'Wedding Wire', 'The Knot', 'Eventbrite', 'Honeybook', 'Aisle Planner',
  'Social Tables', 'AllSeated', 'Bizzabo',
];

export default function LogoCloud() {
  return (
    <section className="relative py-10 sm:py-16 border-y border-white/[0.04]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-center text-[11px] sm:text-[13px] font-medium text-white/25 uppercase tracking-widest mb-6 sm:mb-10"
        >
          Trusted by teams who produce unforgettable events
        </motion.p>
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className="flex flex-wrap items-center justify-center gap-x-6 sm:gap-x-12 gap-y-4 sm:gap-y-6"
        >
          {logos.map((name) => (
            <div
              key={name}
              className="text-white/15 hover:text-white/30 transition-colors text-[13px] sm:text-[15px] font-semibold tracking-wide"
            >
              {name}
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
