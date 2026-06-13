'use client';

import { use } from 'react';
import { motion } from 'framer-motion';
import { DollarSign, Download, Share2 } from 'lucide-react';
import BudgetPlanner from '@/components/budget/BudgetPlanner';
import { useAppStore } from '@/lib/store';

export default function EventBudgetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: eventId } = use(params);
  const { role } = useAppStore();

  const budgetRole = (role === 'Client') ? 'client' : 'coordinator';

  return (
    <div className="max-w-6xl mx-auto pb-20">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-white flex items-center gap-2">
              <DollarSign className="w-6 h-6 text-emerald-400" />
              Budget Planner
            </h1>
            <p className="text-sm text-zinc-500 mt-1">
              Collaborative budget — both coordinator and client can edit. Changes sync in real time.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-[10px] font-black uppercase px-2 py-1 rounded border ${
              budgetRole === 'coordinator'
                ? 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20'
                : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
            }`}>
              {budgetRole === 'coordinator' ? '⚡ Coordinator View' : '👤 Client View'}
            </span>
            <button className="flex items-center gap-1.5 px-3 py-2 bg-white/5 border border-white/10 hover:bg-white/10 text-zinc-400 hover:text-white text-xs font-bold rounded-lg transition-all">
              <Share2 className="w-3.5 h-3.5" /> Share
            </button>
            <button className="flex items-center gap-1.5 px-3 py-2 bg-white/5 border border-white/10 hover:bg-white/10 text-zinc-400 hover:text-white text-xs font-bold rounded-lg transition-all">
              <Download className="w-3.5 h-3.5" /> Export
            </button>
          </div>
        </div>

        <BudgetPlanner eventId={eventId} role={budgetRole} />
      </motion.div>
    </div>
  );
}
