'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { CreditCard, Download, CheckCircle2, AlertTriangle, Zap, Crown, Clock, Plus, ExternalLink } from 'lucide-react';
import { useAppStore } from '@/lib/store';

const INVOICES = [
  { id: 'inv_001', date: 'May 1, 2026',  amount: 149, status: 'paid',   desc: 'Zyntune Pro — Monthly' },
  { id: 'inv_002', date: 'Apr 1, 2026',  amount: 149, status: 'paid',   desc: 'Zyntune Pro — Monthly' },
  { id: 'inv_003', date: 'Mar 1, 2026',  amount: 149, status: 'paid',   desc: 'Zyntune Pro — Monthly' },
  { id: 'inv_004', date: 'Feb 1, 2026',  amount: 149, status: 'paid',   desc: 'Zyntune Pro — Monthly' },
];

const PLANS = [
  { id: 'starter',  name: 'Starter',  price: 49,  features: ['5 events/mo', '2 coordinators', 'Basic templates', 'Email support'] },
  { id: 'pro',      name: 'Pro',       price: 149, features: ['Unlimited events', '10 coordinators', 'Full template editor', 'CRM + Budget Planner', 'Priority support'], current: true },
  { id: 'agency',   name: 'Agency',   price: 349, features: ['Unlimited everything', 'White-label branding', 'Custom domain', 'Dedicated account manager', 'API access'] },
];

export default function BillingPage() {
  const { addToast } = useAppStore();
  const [showAddCard, setShowAddCard] = useState(false);

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <div>
        <h1 className="text-2xl font-black text-white">Billing & Subscription</h1>
        <p className="text-sm text-zinc-500 mt-1">Manage your plan, payment methods, and invoices.</p>
      </div>

      {/* Current Plan */}
      <div className="p-6 rounded-2xl border border-indigo-500/30 bg-indigo-500/5 relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Crown className="w-4 h-4 text-indigo-400" />
              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">Current Plan</span>
            </div>
            <h2 className="text-2xl font-black text-white">Zyntune Pro</h2>
            <p className="text-zinc-400 text-sm mt-1">$149 / month · Renews Jun 1, 2026</p>
            <div className="flex items-center gap-2 mt-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-xs text-emerald-400 font-bold">Active</span>
            </div>
          </div>
          <div className="flex flex-col gap-2 shrink-0">
            <button onClick={() => addToast('Redirecting to Stripe billing portal…', 'info')}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-bold transition-all">
              <ExternalLink className="w-4 h-4" /> Manage Plan
            </button>
            <button onClick={() => addToast('Cancellation flow coming soon.', 'info')}
              className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-lg text-sm font-medium transition-all border border-white/10">
              Cancel Subscription
            </button>
          </div>
        </div>
      </div>

      {/* Plan Comparison */}
      <div>
        <h2 className="text-sm font-black text-zinc-400 uppercase tracking-widest mb-4">Available Plans</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PLANS.map((plan, i) => (
            <motion.div key={plan.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
              className={`p-5 rounded-2xl border transition-all ${plan.current ? 'border-indigo-500/40 bg-indigo-500/10' : 'border-white/10 bg-white/3 hover:border-white/20'}`}>
              {plan.current && (
                <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 rounded mb-3 inline-block">Current</span>
              )}
              <h3 className="text-lg font-black text-white">{plan.name}</h3>
              <p className="text-2xl font-black text-white mt-1">${plan.price}<span className="text-sm text-zinc-500 font-normal">/mo</span></p>
              <ul className="mt-4 space-y-2">
                {plan.features.map(f => (
                  <li key={f} className="flex items-start gap-2 text-xs text-zinc-400">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />{f}
                  </li>
                ))}
              </ul>
              {!plan.current && (
                <button onClick={() => addToast(`Switching to ${plan.name}…`, 'info')}
                  className="w-full mt-5 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg text-xs font-bold transition-all border border-white/10">
                  {plan.price > 149 ? 'Upgrade' : 'Downgrade'}
                </button>
              )}
            </motion.div>
          ))}
        </div>
      </div>

      {/* Payment Method */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-black text-zinc-400 uppercase tracking-widest">Payment Method</h2>
          <button onClick={() => setShowAddCard(!showAddCard)} className="flex items-center gap-1.5 text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors">
            <Plus className="w-3.5 h-3.5" /> Add Card
          </button>
        </div>
        <div className="p-5 rounded-xl border border-white/10 bg-white/3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-8 bg-gradient-to-br from-zinc-700 to-zinc-800 rounded-md flex items-center justify-center">
              <CreditCard className="w-5 h-5 text-zinc-400" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Visa ending in 4242</p>
              <p className="text-xs text-zinc-500">Expires 12/2028 · Default</p>
            </div>
          </div>
          <button onClick={() => addToast('Update card coming soon.', 'info')} className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors font-bold">Edit</button>
        </div>
      </div>

      {/* Invoices */}
      <div>
        <h2 className="text-sm font-black text-zinc-400 uppercase tracking-widest mb-4">Invoice History</h2>
        <div className="rounded-xl border border-white/10 overflow-hidden">
          <table className="w-full">
            <thead className="border-b border-white/10 bg-white/3">
              <tr>
                {['Date', 'Description', 'Amount', 'Status', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-[10px] font-black uppercase tracking-widest text-zinc-500">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {INVOICES.map(inv => (
                <tr key={inv.id} className="border-t border-white/5 hover:bg-white/3 transition-colors">
                  <td className="px-4 py-3 text-xs text-zinc-400">{inv.date}</td>
                  <td className="px-4 py-3 text-xs text-white font-medium">{inv.desc}</td>
                  <td className="px-4 py-3 text-xs text-zinc-300">${inv.amount}</td>
                  <td className="px-4 py-3">
                    <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded border text-emerald-400 bg-emerald-500/10 border-emerald-500/20">Paid</span>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => addToast(`Downloading ${inv.id}…`, 'info')} className="flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-300 transition-colors">
                      <Download className="w-3 h-3" /> PDF
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
