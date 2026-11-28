'use client';

import { motion } from 'framer-motion';
import { Star } from 'lucide-react';

const testimonials = [
  {
    quote: "upQue replaced 6 different tools for us. Our coordinators spend 40% less time on admin and our clients rave about the mood board portal.",
    name: 'Jasmine Moreau',
    role: 'Founder, Luxe Productions',
    rating: 5,
  },
  {
    quote: "The offline capability is a game-changer. We produce events at venues with zero WiFi — upQue never skips a beat. Everything syncs perfectly later.",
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
    <section id="testimonials" className="relative py-10 sm:py-14 md:py-16 border-t border-white/[0.04]">
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
          className="text-center mb-7 sm:mb-9"
        >
          <p className="text-[11px] sm:text-[12px] font-semibold uppercase tracking-widest text-violet-400 mb-2">
            Testimonials
          </p>
          <h2 className="text-[24px] sm:text-3xl md:text-4xl font-bold tracking-tight text-white">
            Loved by event <span className="text-zinc-500">professionals.</span>
          </h2>
        </motion.div>

        {/* Cards — Horizontal snap on small phones, 3-col grid on tablet/desktop */}
        <div className="flex md:grid md:grid-cols-3 gap-3.5 sm:gap-4 overflow-x-auto snap-x snap-mandatory md:overflow-visible pb-2 md:pb-0 -mx-4 px-4 md:mx-0 scrollbar-hide">
          {testimonials.map((t, i) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className="rounded-xl sm:rounded-2xl border border-white/[0.06] bg-[#0c0c12]/80 p-4 sm:p-5 hover:border-indigo-500/30 transition-all snap-center min-w-[265px] sm:min-w-[290px] md:min-w-0 shrink-0 md:shrink flex flex-col justify-between"
            >
              <div>
                <div className="flex gap-0.5 mb-3">
                  {Array.from({ length: t.rating }).map((_, j) => (
                    <Star key={j} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>

                <blockquote className="text-[13px] sm:text-[14px] leading-relaxed text-zinc-300 mb-4">
                  &ldquo;{t.quote}&rdquo;
                </blockquote>
              </div>

              <div className="flex items-center gap-2.5 pt-3 border-t border-white/[0.05]">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500/30 to-violet-500/30 border border-indigo-500/30 flex items-center justify-center text-indigo-200 text-[12px] font-semibold shrink-0">
                  {t.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-white leading-tight">{t.name}</p>
                  <p className="text-[11px] text-zinc-500">{t.role}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
