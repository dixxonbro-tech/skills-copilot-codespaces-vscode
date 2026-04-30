'use client';

import { motion } from 'framer-motion';
import { Star } from 'lucide-react';

const testimonials = [
  {
    quote: "Zyntune replaced 6 different tools for us. Our coordinators spend 40% less time on admin and our clients rave about the mood board portal.",
    name: 'Jasmine Moreau',
    role: 'Founder, Luxe Productions',
    rating: 5,
  },
  {
    quote: "The offline capability is a game-changer. We produce events at venues with zero WiFi — Zyntune never skips a beat. Everything syncs perfectly later.",
    name: 'Marcus Chen',
    role: 'Lead Coordinator, Élan Events',
    rating: 5,
  },
  {
    quote: "Our financial visibility went from chaos to crystal clear. I can see every vendor payment, profit margin, and outstanding invoice in real time.",
    name: 'Adriana Ruiz',
    role: 'CEO, Elevate Group',
    rating: 5,
  },
];

export default function Testimonials() {
  return (
    <section id="testimonials" className="relative py-16 sm:py-24 md:py-32">
      {/* Background accent */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] sm:w-[600px] h-[250px] sm:h-[400px] bg-purple-500/[0.04] blur-[120px] sm:blur-[180px] rounded-full pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10 sm:mb-16"
        >
          <p className="text-[12px] sm:text-[13px] font-semibold uppercase tracking-widest text-pink-400 mb-3">
            Testimonials
          </p>
          <h2 className="text-[26px] sm:text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-white">
            Loved by event
            <span className="text-white/40"> professionals.</span>
          </h2>
        </motion.div>

        {/* Cards — Horizontal scroll snap on mobile */}
        <div className="flex md:grid md:grid-cols-3 gap-4 sm:gap-6 overflow-x-auto snap-x snap-mandatory md:overflow-visible pb-4 md:pb-0 -mx-4 px-4 md:mx-0 scrollbar-hide">
          {testimonials.map((t, i) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="group relative rounded-xl sm:rounded-2xl border border-white/[0.06] bg-white/[0.02] p-6 sm:p-8 hover:bg-white/[0.04] hover:border-white/[0.1] transition-all duration-300 snap-center min-w-[280px] sm:min-w-[300px] md:min-w-0 flex-shrink-0 md:flex-shrink"
            >
              {/* Stars */}
              <div className="flex gap-1 mb-4 sm:mb-5">
                {Array.from({ length: t.rating }).map((_, j) => (
                  <Star key={j} className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-amber-400 text-amber-400" />
                ))}
              </div>

              <blockquote className="text-[14px] sm:text-[15px] leading-relaxed text-white/60 mb-6 sm:mb-8">
                &ldquo;{t.quote}&rdquo;
              </blockquote>

              <div className="flex items-center gap-3">
                {/* Avatar placeholder */}
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-indigo-500/40 to-purple-500/40 flex items-center justify-center text-white/70 text-[13px] sm:text-[14px] font-semibold flex-shrink-0">
                  {t.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <p className="text-[13px] sm:text-[14px] font-semibold text-white">{t.name}</p>
                  <p className="text-[11px] sm:text-[12px] text-white/35">{t.role}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
