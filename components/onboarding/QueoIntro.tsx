'use client';

import { motion } from 'framer-motion';
import { LogoIcon } from '@/components/ui/LogoIcon';

interface IQueIntroProps {
  onContinue: () => void;
}

export default function IQueIntro({ onContinue }: IQueIntroProps) {
  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center z-50 overflow-hidden"
      style={{
        background:
          'radial-gradient(ellipse 70% 60% at 50% 50%, rgba(109,40,217,0.18) 0%, rgba(79,70,229,0.10) 40%, #09090b 80%)',
        backgroundColor: '#09090b',
      }}
    >
      {/* Orb */}
      <div className="relative flex items-center justify-center mb-10">
        {/* Pulsing rings */}
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="absolute rounded-full"
            style={{
              width: 120 + i * 48,
              height: 120 + i * 48,
              border: '1.5px solid',
              borderColor:
                i === 0
                  ? 'rgba(139,92,246,0.55)'
                  : i === 1
                  ? 'rgba(99,102,241,0.35)'
                  : 'rgba(168,85,247,0.22)',
            }}
            animate={{
              scale: [1, 1.5, 1],
              opacity: [0.5, 0, 0.5],
            }}
            transition={{
              duration: 2.5,
              repeat: Infinity,
              delay: i * 0.55,
              ease: 'easeInOut',
            }}
          />
        ))}

        {/* Core orb */}
        <div
          className="relative w-[120px] h-[120px] rounded-full flex items-center justify-center shadow-2xl"
          style={{
            background: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 50%, #7e22ce 100%)',
            boxShadow:
              '0 0 60px rgba(109,40,217,0.5), 0 0 120px rgba(79,70,229,0.25), inset 0 1px 0 rgba(255,255,255,0.15)',
          }}
        >
          <LogoIcon className="w-16 h-16 object-contain" />
        </div>
      </div>

      {/* Headline block — fades in at 0.8s */}
      <motion.div
        className="text-center"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.8, ease: 'easeOut' }}
      >
        <h1 className="text-4xl font-bold text-white tracking-tight">Hi, I&apos;m iQue.</h1>
        <p className="text-lg text-white/50 mt-2">Let&apos;s build your perfect workspace.</p>
      </motion.div>

      {/* Sub-copy — fades in at 1.6s */}
      <motion.p
        className="text-sm text-white/35 mt-6 text-center max-w-xs leading-relaxed"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 1.6, ease: 'easeOut' }}
      >
        I&apos;ll ask you 4 quick questions to set everything up.
      </motion.p>

      {/* CTA button — available immediately, no delay */}
      <motion.button
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3, ease: 'easeOut' }}
        onClick={onContinue}
        className="mt-10 bg-gradient-to-r from-violet-600 to-indigo-600 rounded-full px-8 h-12 text-white font-semibold hover:scale-[1.02] transition-all shadow-lg shadow-violet-500/25"
        style={{ willChange: 'transform' }}
      >
        Get Started →
      </motion.button>

      {/* Skip link — always visible */}
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.5 }}
        onClick={onContinue}
        className="absolute bottom-8 text-white/20 hover:text-white/40 text-sm transition-colors"
      >
        Skip intro
      </motion.button>
    </div>
  );
}
