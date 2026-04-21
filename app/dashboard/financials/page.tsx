'use client';

import { CreditCard, DollarSign, TrendingUp, ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { motion } from 'framer-motion';

export default function FinancialsPage() {
  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
          <CreditCard className="w-8 h-8 text-indigo-400" />
          Financial Ledger
        </h1>
        <p className="text-zinc-400 mt-1">Real-time profitability tracking and vendor payout management.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-zinc-400">Total Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-white">$124,500.00</p>
          <div className="mt-2 flex items-center gap-1 text-xs font-medium text-emerald-400">
            <TrendingUp className="w-3 h-3" /> +12% from last month
          </div>
        </div>
        <div className="p-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-zinc-400">Vendor Expenses</span>
            <ArrowDownRight className="w-4 h-4 text-red-400" />
          </div>
          <p className="text-2xl font-bold text-white">$82,340.00</p>
          <div className="mt-2 flex items-center gap-1 text-xs font-medium text-red-400">
            Pending: 3 invoices
          </div>
        </div>
        <div className="p-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-zinc-400">Net Profit Margin</span>
            <ArrowUpRight className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold text-white">34.2%</p>
          <div className="mt-2 flex items-center gap-1 text-xs font-medium text-indigo-400">
            Target: 35.0%
          </div>
        </div>
      </div>

      <div className="p-12 border border-dashed border-white/10 rounded-2xl bg-white/[0.02] flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4">
          <CreditCard className="w-8 h-8 text-zinc-600" />
        </div>
        <h3 className="text-xl font-medium text-white mb-2">Detailed Ledger Placeholder</h3>
        <p className="text-zinc-500 max-w-sm">
          The real-time profitability ledger is currently being integrated with the Zynn AI engine. 
          Detailed itemized views will be available shortly.
        </p>
      </div>
    </div>
  );
}
