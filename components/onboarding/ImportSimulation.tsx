'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Loader2, Database, Calendar, Users, FileText } from 'lucide-react';
import { useRouter } from 'next/navigation';

const SETUP_STEPS = [
  { id: 'payment',   label: 'Processing payment...',                       icon: Loader2  },
  { id: 'workspace', label: 'Provisioning multi-tenant workspace...',       icon: Database },
  { id: 'events',    label: 'Importing historical events & parsing...',     icon: Calendar },
  { id: 'vendors',   label: 'Populating vendor & staff directory...',       icon: Users    },
  { id: 'templates', label: 'Generating company document templates...',     icon: FileText },
  { id: 'tasks',     label: 'iQue is generating your initial task list...', icon: LogoIcon },
];

const iQue_MESSAGES = [
  '✨ Analyzing your event planning workflow…',
  '💼 Setting up your team workspace…',
  '🤖 iQue is ready to assist you.',
];

interface ImportSimulationProps {
  onComplete?: () => void;
}

export default function ImportSimulation({ onComplete }: ImportSimulationProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  // How many iQue messages are visible (0 = none, 1 = first, etc.)
  const [visibleIQueCount, setVisibleIQueCount] = useState(0);
  const [done, setDone] = useState(false);
  const iQueStarted = useRef(false);
  const router = useRouter();

  // Advance through setup steps every 1.5 s
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentStepIndex((prev) => {
        if (prev < SETUP_STEPS.length) {
          return prev + 1;
        }
        clearInterval(timer);
        return prev;
      });
    }, 1500);

    return () => clearInterval(timer);
  }, []);

  // After ≥ 60% (step 3), drip-feed iQue messages once
  useEffect(() => {
    if (currentStepIndex < 3 || iQueStarted.current) return;
    iQueStarted.current = true;

    let count = 0;
    const show = () => {
      count += 1;
      setVisibleIQueCount(count);
      if (count < iQue_MESSAGES.length) {
        setTimeout(show, 1000);
      }
    };
    show();
  }, [currentStepIndex]);

  // When all setup steps complete, navigate
  useEffect(() => {
    if (currentStepIndex !== SETUP_STEPS.length) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) setDone(true);
    });
    const t = setTimeout(() => {
      if (cancelled) return;
      if (onComplete) {
        onComplete();
      } else {
        router.push('/dashboard');
      }
    }, 2200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [currentStepIndex, router, onComplete]);

  const progress = Math.min((currentStepIndex / SETUP_STEPS.length) * 100, 100);

  return (
    <div className="w-full max-w-xl mx-auto py-16 px-6">
      {/* Header */}
      <div className="text-center mb-12">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-violet-500/20 mb-6 relative">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 border-2 border-violet-500 rounded-full border-t-transparent"
          />
          <LogoIcon className="w-8 h-8 text-violet-400" />
        </div>
        <h2 className="text-3xl font-bold text-white mb-2">Setting up your Dashboard</h2>
        <p className="text-zinc-400">iQue is configuring everything based on your selections.</p>
      </div>

      {/* Progress bar */}
      <div className="w-full h-1.5 rounded-full bg-white/10 mb-8 overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500"
          initial={{ width: '0%' }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>

      {/* Setup steps */}
      <div className="space-y-4 mb-8">
        {SETUP_STEPS.map((step, index) => {
          const isComplete = index < currentStepIndex;
          const isCurrent  = index === currentStepIndex;
          const Icon = isComplete ? CheckCircle2 : step.icon;

          return (
            <motion.div
              key={step.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: index <= currentStepIndex ? 1 : 0.3, x: 0 }}
              className={`flex items-center p-4 rounded-xl border ${
                isCurrent
                  ? 'bg-violet-500/10 border-violet-500/30'
                  : isComplete
                    ? 'bg-white/5 border-white/10'
                    : 'bg-transparent border-transparent'
              }`}
            >
              <div className={`mr-4 ${
                isComplete ? 'text-emerald-400' : isCurrent ? 'text-violet-400' : 'text-zinc-600'
              }`}>
                {isCurrent && Icon === Loader2 ? (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  >
                    <Icon className="w-6 h-6" />
                  </motion.div>
                ) : (
                  <Icon className="w-6 h-6" />
                )}
              </div>
              <p className={`font-medium ${
                isComplete ? 'text-zinc-300' : isCurrent ? 'text-white' : 'text-zinc-600'
              }`}>
                {step.label}
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* iQue chat messages */}
      <AnimatePresence>
        {visibleIQueCount > 0 && (
          <div className="space-y-3">
            {iQue_MESSAGES.slice(0, visibleIQueCount).map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
                className="bg-violet-500/10 border border-violet-500/20 rounded-2xl rounded-tl-sm px-4 py-2.5 text-sm text-violet-300"
              >
                <span className="text-violet-400 font-semibold mr-2">• iQue</span>
                {msg}
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* Final CTA */}
      <AnimatePresence>
        {done && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-8 text-center"
          >
            <p className="text-white/60 text-sm mb-4">
              Your workspace is ready. Let&apos;s make something great.
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-500/15 border border-violet-500/25 mb-6">
              <span className="text-xs font-bold text-violet-300">🤖 iQue</span>
            </div>
            <div>
              <button
                onClick={() => onComplete ? onComplete() : router.push('/dashboard')}
                className="bg-gradient-to-r from-violet-600 to-indigo-600 rounded-full px-8 h-12 text-white font-semibold hover:scale-[1.02] transition-all shadow-lg shadow-violet-500/25"
              >
                Your workspace is ready. Open Dashboard →
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
