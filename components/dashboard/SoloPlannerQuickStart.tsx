'use client';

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
    description: 'Let iQue build your event timeline instantly.',
    href: '/dashboard/run-of-show',
    icon: Clock,
    color: 'emerald',
  },
];

const COLOR_MAP: Record<string, { bg: string; text: string; border: string }> = {
  indigo:  { bg: 'bg-indigo-500/10',  text: 'text-indigo-400',  border: 'border-indigo-500/20'  },
  purple:  { bg: 'bg-purple-500/10',  text: 'text-purple-400',  border: 'border-purple-500/20'  },
  emerald: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20' },
};

export default function SoloPlannerQuickStart() {
  const router = useRouter();
  const { setLiteMode, openTaskModal } = useAppStore();
  const [completed, setCompleted] = useState<Set<string>>(new Set());

  const toggle = (id: string) =>
    setCompleted(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const progress = Math.round((completed.size / CHECKLIST.length) * 100);

  return (
    <div className="w-full space-y-3">
      {/* Compact Welcome Banner */}
      <div className="rounded-2xl border border-indigo-500/25 bg-gradient-to-r from-indigo-500/10 via-purple-500/5 to-transparent p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl overflow-hidden bg-[#0d0d0f] ring-1 ring-indigo-500/50 flex items-center justify-center shrink-0">
            <LogoIcon className="w-full h-full object-cover" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-widest text-indigo-400 mb-0.5">
              <Sparkles className="h-2.5 w-2.5" /> Solo Mode Active
            </div>
            <h1 className="text-base sm:text-lg font-black text-white leading-tight">Welcome to upQue ✦</h1>
            <p className="text-xs text-zinc-400">Focused, single-screen command workspace built for individual event planners.</p>
          </div>
        </div>

        <button
          onClick={() => setLiteMode(false)}
          className="group flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-bold text-zinc-300 hover:border-indigo-500/35 hover:bg-indigo-500/10 hover:text-indigo-300 transition-all self-start sm:self-auto"
        >
          <Zap className="h-3.5 w-3.5 text-indigo-400" />
          Switch to Full Agency Mode
          <ChevronRight className="h-3 w-3" />
        </button>
      </div>

      {/* 3-Step Checklist in a horizontal 3-col landscape grid */}
      <div className="rounded-2xl border border-white/10 bg-[#0b0b10] p-4">
        <div className="flex items-center justify-between mb-2.5">
          <div>
            <h2 className="text-xs font-bold text-white uppercase tracking-widest">3-Step Quick Start</h2>
            <p className="text-[11px] text-zinc-500">Get your first event live in minutes.</p>
          </div>
          <span className="text-sm font-black text-indigo-400 font-mono">{progress}% Complete</span>
        </div>

        <div className="mb-3.5 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {CHECKLIST.map((step) => {
            const done = completed.has(step.id);
            const c = COLOR_MAP[step.color];
            const Icon = step.icon;

            return (
              <div
                key={step.id}
                onClick={() => toggle(step.id)}
                className={`group flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition-all cursor-pointer ${
                  done
                    ? 'border-emerald-500/25 bg-emerald-500/5 opacity-75'
                    : 'border-white/[0.07] bg-white/[0.02] hover:border-indigo-500/30'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${c.bg} ${c.border} border`}>
                    <Icon className={`h-4 w-4 ${c.text}`} />
                  </div>
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Circle className="h-4 w-4 text-zinc-600 group-hover:text-zinc-400" />
                  )}
                </div>

                <div>
                  <p className={`text-xs font-bold ${done ? 'text-zinc-500 line-through' : 'text-white'}`}>{step.label}</p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">{step.description}</p>
                </div>

                <button
                  onClick={(e) => { e.stopPropagation(); router.push(step.href); }}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg ${c.bg} border ${c.border} px-2.5 py-1 text-[11px] font-bold ${c.text} transition-all`}
                >
                  Open <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Compact iQue Tip Bar */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg overflow-hidden bg-[#0d0d0f] ring-1 ring-indigo-500/50 flex items-center justify-center shrink-0">
            <LogoIcon className="w-full h-full object-cover" />
          </div>
          <p className="text-xs text-zinc-300 truncate">
            <strong className="text-indigo-300">iQue Tip:</strong> Ask me to &ldquo;generate a run-of-show&rdquo; after creating your event to build your timeline in seconds.
          </p>
        </div>
        <button
          onClick={() => openTaskModal()}
          className="shrink-0 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-bold text-white transition-colors"
        >
          + Task
        </button>
      </div>
    </div>
  );
}
