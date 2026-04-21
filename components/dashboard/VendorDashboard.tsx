'use client';

import { motion } from 'framer-motion';
import {
  Truck, Clock, CheckCircle2, DollarSign, ArrowRight,
  FileText, AlertTriangle, Send, Radio
} from 'lucide-react';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';

// Vendor Portal Dashboard — shown when role = 'Vendor'

const MY_EVENTS = [
  { id: '1', name: 'Smith-Johnson Wedding', date: 'Oct 15, 2026', role: 'Catering', status: 'Confirmed' },
  { id: '2', name: 'TechCorp Annual Summit', date: 'Nov 02, 2026', role: 'Catering', status: 'Pending Contract' },
];

const MY_TASKS = [
  { label: 'Submit final menu selections', event: 'Smith-Johnson Wedding', due: 'Oct 08', done: false, urgent: true  },
  { label: 'Confirm headcount allocation', event: 'Smith-Johnson Wedding', due: 'Oct 10', done: false, urgent: false },
  { label: 'Submit W-9 for TechCorp event', event: 'TechCorp Summit',    due: 'Oct 20', done: true,  urgent: false },
];

const MY_INVOICES = [
  { event: 'Smith-Johnson Wedding', amount: '$18,200', status: 'Approved — Awaiting Payout', statusColor: 'text-emerald-400' },
  { event: 'TechCorp Annual Summit', amount: '$9,400',  status: 'Draft — Pending Submission', statusColor: 'text-zinc-400'    },
];

export default function VendorDashboard() {
  const { addToast } = useAppStore();

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="p-6 rounded-2xl border border-amber-500/20 bg-amber-500/5 backdrop-blur-sm">
        <p className="text-xs font-bold text-amber-400 uppercase tracking-widest mb-1">Vendor Portal</p>
        <h1 className="text-2xl font-black text-white">Elite Catering NY</h1>
        <p className="text-zinc-400 mt-1 text-sm">Food & Beverage · 2 active events · 1 invoice awaiting payout</p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* My Events */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="lg:col-span-2 space-y-4">
          <h2 className="text-sm font-bold text-zinc-400 uppercase tracking-widest">Your Assigned Events</h2>
          {MY_EVENTS.map(ev => (
            <div key={ev.id} className="p-5 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm flex items-center justify-between group hover:border-amber-500/30 transition-all">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                  <Truck className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">{ev.name}</p>
                  <p className="text-[10px] text-zinc-500">{ev.date} · {ev.role}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className={`text-[10px] font-bold px-2 py-1 rounded-lg border ${
                  ev.status === 'Confirmed'
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                    : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                }`}>{ev.status}</span>
                <Link href={`/dashboard/events/${ev.id}/timeline`}
                  className="flex items-center gap-1 text-xs font-bold text-indigo-400 hover:text-indigo-300 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Radio className="w-3 h-3" /> Timeline
                </Link>
              </div>
            </div>
          ))}
        </motion.div>

        {/* Quick actions */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="space-y-3">
          <h2 className="text-sm font-bold text-zinc-400 uppercase tracking-widest">Actions</h2>
          <button
            onClick={() => addToast('Invoice submitted for review.', 'success')}
            className="w-full flex items-center gap-3 p-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-indigo-500/20">
            <FileText className="w-4 h-4" />
            Submit Invoice
          </button>
          <button
            onClick={() => addToast('Message sent to coordinator.', 'info')}
            className="w-full flex items-center gap-3 p-4 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 rounded-xl font-bold text-sm transition-all">
            <Send className="w-4 h-4" />
            Message Coordinator
          </button>
          <Link href="/dashboard/documents"
            className="flex items-center gap-3 p-4 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 rounded-xl font-bold text-sm transition-all">
            <FileText className="w-4 h-4" />
            My Documents
          </Link>
        </motion.div>
      </div>

      {/* Tasks */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
        <h2 className="text-lg font-bold text-white mb-5 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          Your Open Tasks
        </h2>
        <div className="space-y-3">
          {MY_TASKS.map((t, i) => (
            <div key={i} className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
              t.done ? 'border-white/5 bg-black/20 opacity-40'
              : t.urgent ? 'border-amber-500/30 bg-amber-500/5'
              : 'border-white/10 bg-black/30'
            }`}>
              <div className="flex items-center gap-3">
                {t.urgent && !t.done && <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />}
                {t.done && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                {!t.urgent && !t.done && <div className="w-4 h-4 rounded-full border border-zinc-600 shrink-0" />}
                <div>
                  <p className={`text-sm font-medium ${t.done ? 'line-through text-zinc-500' : 'text-zinc-200'}`}>{t.label}</p>
                  <p className="text-[10px] text-zinc-500">{t.event}</p>
                </div>
              </div>
              <span className={`text-[10px] font-bold ${t.urgent ? 'text-amber-400' : 'text-zinc-500'}`}>Due {t.due}</span>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Invoices / Payouts */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
        className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
        <h2 className="text-lg font-bold text-white mb-5 flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-indigo-400" />
          Invoices & Payouts
        </h2>
        <div className="space-y-3">
          {MY_INVOICES.map((inv, i) => (
            <div key={i} className="flex items-center justify-between p-4 bg-black/40 rounded-xl border border-white/5">
              <div>
                <p className="text-sm font-semibold text-white">{inv.event}</p>
                <p className={`text-[10px] font-bold mt-0.5 ${inv.statusColor}`}>{inv.status}</p>
              </div>
              <div className="flex items-center gap-4">
                <p className="text-sm font-black text-white">{inv.amount}</p>
                <button
                  onClick={() => addToast('Invoice action triggered.', 'info')}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold transition-all">
                  {i === 0 ? 'Track Payout' : 'Submit Invoice'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
