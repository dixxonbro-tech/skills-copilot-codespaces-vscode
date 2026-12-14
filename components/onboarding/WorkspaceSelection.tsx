'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { User, Users, ArrowRight, Loader2, Briefcase } from 'lucide-react';
import { LogoIcon } from '@/components/ui/LogoIcon';
import type { WorkspaceType } from '@/app/actions/onboarding';

interface WorkspaceSelectionProps {
  onSelect: (type: WorkspaceType) => Promise<void>;
}

export default function WorkspaceSelection({ onSelect }: WorkspaceSelectionProps) {
  const [loading, setLoading] = useState<WorkspaceType | null>(null);

  const handleSelect = async (type: WorkspaceType) => {
    setLoading(type);
    try {
      await onSelect(type);
    } catch {
      setLoading(null);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto py-10">
      <div className="text-center mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 mb-6">
          <LogoIcon className="w-4 h-4 text-indigo-400" />
          <span className="text-xs font-bold text-indigo-300 uppercase tracking-widest">Welcome to upQue</span>
        </div>
        <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight mb-4">
          How do you run your events?
        </h1>
        <p className="text-zinc-400 text-lg max-w-2xl mx-auto">
          We&apos;ll customize your dashboard to show you exactly what you need.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Solo Planner */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleSelect('solo_planner')}
          disabled={loading !== null}
          className="relative text-left group overflow-hidden rounded-3xl border border-white/10 bg-[#111] hover:bg-white/[0.03] p-8 transition-all"
        >
          {loading === 'solo_planner' && (
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-3xl">
              <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
            </div>
          )}
          <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-500">
            <User className="w-8 h-8 text-indigo-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-3">I am a Solo Planner</h2>
          <p className="text-zinc-400 text-sm leading-relaxed mb-8">
            I manage my own events. I need a streamlined, fast experience without the complexity of managing a large team or complex financials.
          </p>
          <div className="flex items-center text-indigo-400 font-bold text-sm">
            Start simple <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
          </div>
        </motion.button>

        {/* Agency */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleSelect('agency')}
          disabled={loading !== null}
          className="relative text-left group overflow-hidden rounded-3xl border border-white/10 bg-[#111] hover:bg-white/[0.03] p-8 transition-all"
        >
          {loading === 'agency' && (
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-3xl">
              <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
            </div>
          )}
          <div className="w-16 h-16 rounded-2xl bg-purple-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-500">
            <Users className="w-8 h-8 text-purple-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-3">We are an Agency</h2>
          <p className="text-zinc-400 text-sm leading-relaxed mb-8">
            I run an event agency. I need full access to multi-tenant features, vendor routing, team management, and advanced financial ledgers.
          </p>
          <div className="flex items-center text-purple-400 font-bold text-sm">
            Set up agency <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
          </div>
        </motion.button>

        {/* Join Team (Staff) */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleSelect('staff')}
          disabled={loading !== null}
          className="relative text-left group overflow-hidden rounded-3xl border border-white/10 bg-[#111] hover:bg-white/[0.03] p-8 transition-all"
        >
          {loading === 'staff' && (
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-3xl">
              <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
            </div>
          )}
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-500">
            <Briefcase className="w-8 h-8 text-emerald-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-3">I am joining a Team</h2>
          <p className="text-zinc-400 text-sm leading-relaxed mb-8">
            I am a staff member (Coordinator, DJ, Vendor) joining an existing agency. I have an invite code from my Mastermind.
          </p>
          <div className="flex items-center text-emerald-400 font-bold text-sm">
            Enter invite code <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
          </div>
        </motion.button>
      </div>
    </div>
  );
}
