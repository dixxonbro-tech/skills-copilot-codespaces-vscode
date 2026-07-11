'use client';

import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/lib/store';
import { LogoIcon } from '@/components/ui/LogoIcon';
import {
  Calendar, Users, Clock, ArrowRight, Sparkles,
  CheckCircle2, Circle, ChevronRight, Zap,
} from 'lucide-react';
import { useState } from 'react';

const CHECKLIST = [
  {
    id: 'event',
    label: 'Create your first event',
    description: 'Set up your event with date, location & details.',
    href: '/dashboard/events',
    icon: Calendar,
    color: 'indigo',
  },
  {
    id: 'guests',
    label: 'Add guests or attendees',
    description: 'Import or manually add your guest list.',
    href: '/dashboard/events',
    icon: Users,
    color: 'purple',
  },
  {
    id: 'timeline',
    label: 'Generate your run-of-show',
    description: 'Let Zynn AI build your event timeline instantly.',
    href: '/dashboard/run-of-show',
    icon: Clock,
    color: 'emerald',
  },
];

const COLOR_MAP: Record<string, { bg: string; text: string; border: string; glow: string }> = {
  indigo:  { bg: 'bg-indigo-500/10',  text: 'text-indigo-400',  border: 'border-indigo-500/20',  glow: 'shadow-indigo-500/20'  },
  purple:  { bg: 'bg-purple-500/10',  text: 'text-purple-400',  border: 'border-purple-500/20',  glow: 'shadow-purple-500/20'  },
  emerald: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20', glow: 'shadow-emerald-500/20' },
};

export default function SoloPlannerQuickStart() {
  const router = useRouter();
  const { setLiteMode, openTaskModal } = useAppStore();
  const [completed, setCompleted] = useState<Set<string>>(new Set());

  const toggle = (id: string) =>
    setCompleted(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const progress = Math.round((completed.size / CHECKLIST.length) * 100);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative overflow-hidden rounded-2xl border border-indigo-500/20 bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-transparent p-6 sm:p-8"
      >
        {/* Background orb */}
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-12 left-1/3 h-40 w-40 rounded-full bg-purple-500/8 blur-2xl" />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/25">
              <LogoIcon className="h-6 w-6 text-white" />
            </div>
            <div>
              <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-widest text-indigo-400">
                <Sparkles className="h-3 w-3" />
                Solo Mode Active
              </div>
              <h1 className="text-xl font-black tracking-tight text-white sm:text-2xl">
                Welcome to Zyntune ✦
              </h1>
              <p className="mt-1 text-sm text-zinc-400 max-w-md">
                You're in Solo Mode — a focused, clutter-free experience built for individual event planners.
              </p>
            </div>
          </div>

          {/* Escape hatch to full mode */}
          <button
            onClick={() => setLiteMode(false)}
            className="group flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-zinc-400 transition-all hover:border-indigo-500/30 hover:bg-indigo-500/10 hover:text-indigo-300"
          >
            <Zap className="h-3.5 w-3.5" />
            Switch to Full Mode
            <ChevronRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </motion.div>

      {/* Quick-Start Checklist */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.1 }}
        className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-6"
      >
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">3-Step Quick Start</h2>
            <p className="mt-0.5 text-sm text-zinc-500">
              Get your first event live in minutes.
            </p>
          </div>
          <div className="text-right">
            <span className="text-2xl font-black text-white">{progress}%</span>
            <p className="text-[11px] text-zinc-500">complete</p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mb-6 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </div>

        {/* Steps */}
        <div className="space-y-3">
          {CHECKLIST.map((step, i) => {
            const done = completed.has(step.id);
            const c = COLOR_MAP[step.color];
            const Icon = step.icon;

            return (
              <motion.div
                key={step.id}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.35, delay: 0.15 + i * 0.08 }}
                className={`group flex items-center gap-4 rounded-xl border p-4 transition-all duration-200 cursor-pointer
                  ${done
                    ? 'border-emerald-500/20 bg-emerald-500/5 opacity-70'
                    : 'border-white/[0.06] bg-white/[0.015] hover:border-white/[0.12] hover:bg-white/[0.04]'
                  }`}
                onClick={() => toggle(step.id)}
              >
                {/* Check icon */}
                <div className="shrink-0">
                  {done
                    ? <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    : <Circle className="h-5 w-5 text-zinc-600 group-hover:text-zinc-400 transition-colors" />
                  }
                </div>

                {/* Step icon */}
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${c.bg} ${c.border} border`}>
                  <Icon className={`h-4 w-4 ${c.text}`} />
                </div>

                {/* Label */}
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold transition-colors ${done ? 'text-zinc-500 line-through' : 'text-white'}`}>
                    {step.label}
                  </p>
                  <p className="text-xs text-zinc-500 mt-0.5">{step.description}</p>
                </div>

                {/* Navigate arrow */}
                {!done && (
                  <button
                    onClick={(e) => { e.stopPropagation(); router.push(step.href); }}
                    className={`hidden group-hover:flex shrink-0 items-center gap-1 rounded-full ${c.bg} border ${c.border} px-3 py-1.5 text-[11px] font-bold ${c.text} transition-all`}
                  >
                    Go <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      {/* Zynn AI Tip Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.25 }}
        className="flex items-start gap-4 rounded-2xl border border-indigo-500/15 bg-indigo-500/5 p-5"
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow shadow-indigo-500/30">
          <LogoIcon className="h-4 w-4 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-400 mb-1">Zynn AI Tip</p>
          <p className="text-sm text-zinc-300 leading-relaxed">
            Solo planners move fastest when they start with a timeline. Once you create your event,
            ask me to <span className="font-semibold text-indigo-300">"generate a run-of-show"</span> and I'll build your entire schedule in seconds.
          </p>
        </div>
        <button
          onClick={() => openTaskModal()}
          className="shrink-0 rounded-full bg-indigo-500/10 border border-indigo-500/20 px-3 py-1.5 text-[11px] font-bold text-indigo-400 hover:bg-indigo-500/20 transition-colors"
        >
          + Task
        </button>
      </motion.div>
    </div>
  );
}
