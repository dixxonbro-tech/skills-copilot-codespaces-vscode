'use client';

import { CreditCard, DollarSign, TrendingUp, ArrowDownRight, ArrowUpRight, Upload, AlertTriangle, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAppStore } from '@/lib/store';

export default function FinancialsPage() {
  const { addToast } = useAppStore();
  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
            <CreditCard className="w-8 h-8 text-indigo-400" />
            Financial Ledger
          </h1>
          <p className="text-zinc-400 mt-1">Real-time profitability tracking and vendor payout management.</p>
        </div>
        <button 
          onClick={() => addToast('Invoice uploaded. Zynn AI is parsing line items...', 'info')}
          className="flex items-center gap-2 px-6 py-2.5 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-xl text-sm font-bold transition-all"
        >
          <Upload className="w-4 h-4 text-indigo-400" />
          Upload & Parse Invoice
        </button>
      </div>

      {/* Phase 4: AI Margin Alert */}
      <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center gap-4">
        <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5 text-amber-500" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-bold text-amber-200">Zynn Intelligence: Margin Compression Warning</p>
          <p className="text-xs text-amber-500/80">The Smith-Johnson Wedding margin has dropped to 18% (Below 20% Threshold) due to a $1,200 increase in catering surcharges.</p>
        </div>
        <button className="px-4 py-2 bg-amber-500 text-black rounded-lg text-xs font-black uppercase tracking-tight hover:bg-amber-400 transition-colors">
          Optimize Budget
        </button>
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

      {/* Vendor Payouts Table */}
      <div className="p-6 border border-white/10 rounded-2xl bg-white/5">
        <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
          <Users className="w-5 h-5 text-indigo-400" />
          Vendor Payouts (Stripe Connect)
        </h3>
        <div className="space-y-4">
          {[
            { vendor: 'Elite Catering NY', amount: '$4,200.00', status: 'Approved', event: 'Smith-Johnson' },
            { vendor: 'Grand Estate Venue', amount: '$12,500.00', status: 'Pending', event: 'TechCorp Summit' },
          ].map((payout, i) => (
            <div key={i} className="flex items-center justify-between p-4 bg-black/40 rounded-xl border border-white/5">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400 font-bold">
                  {payout.vendor[0]}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{payout.vendor}</p>
                  <p className="text-[10px] text-zinc-500">{payout.event}</p>
                </div>
              </div>
              <div className="flex items-center gap-8">
                <div className="text-right">
                  <p className="text-sm font-bold text-white">{payout.amount}</p>
                  <p className="text-[10px] text-zinc-500">{payout.status}</p>
                </div>
                <button 
                  onClick={() => addToast(`Payout to ${payout.vendor} authorized successfully.`, 'success')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                    payout.status === 'Approved' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30' : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                  }`}
                >
                  {payout.status === 'Approved' ? 'Authorize Final' : 'Authorize Payout'}
                </button>
              </div>
            </div>
          ))}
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
