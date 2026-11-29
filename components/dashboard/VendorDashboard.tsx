'use client';

import {
  Truck, CheckCircle2, DollarSign, FileText, AlertTriangle, Send, Radio,
} from 'lucide-react';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';

const MY_EVENTS = [
  { id: '1', name: 'Smith-Johnson Wedding',  date: 'Oct 15, 2026', role: 'Catering', status: 'Confirmed' },
  { id: '2', name: 'TechCorp Annual Summit', date: 'Nov 02, 2026', role: 'Catering', status: 'Pending Contract' },
];

const MY_TASKS = [
  { label: 'Submit final menu selections', event: 'Smith-Johnson Wedding', due: 'Oct 08', done: false, urgent: true  },
  { label: 'Confirm headcount allocation', event: 'Smith-Johnson Wedding', due: 'Oct 10', done: false, urgent: false },
  { label: 'Submit W-9 for TechCorp event', event: 'TechCorp Summit',       due: 'Oct 20', done: true,  urgent: false },
];

const MY_INVOICES = [
  { event: 'Smith-Johnson Wedding',  amount: '$18,200', status: 'Approved — Awaiting Payout', statusColor: 'text-emerald-400' },
  { event: 'TechCorp Annual Summit', amount: '$9,400',  status: 'Draft — Pending Submission', statusColor: 'text-zinc-400'    },
];

export default function VendorDashboard() {
  const { addToast } = useAppStore();

  return (
    <div className="w-full space-y-3">
      {/* Compact Header */}
      <div className="px-4 py-3 rounded-2xl border border-amber-500/25 bg-amber-500/5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[9.5px] font-black text-amber-400 uppercase tracking-widest">Vendor Portal</p>
          <h1 className="text-base sm:text-lg font-black text-white leading-tight">Elite Catering NY</h1>
          <p className="text-zinc-400 text-xs">Food & Beverage · 2 assigned events · 1 invoice awaiting payout</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => addToast('Invoice submitted for review.', 'success')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-xs"
          >
            <FileText className="w-3.5 h-3.5" /> Submit Invoice
          </button>
          <button
            onClick={() => addToast('Message sent to coordinator.', 'info')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 rounded-xl font-bold text-xs"
          >
            <Send className="w-3.5 h-3.5" /> Message Coordinator
          </button>
        </div>
      </div>

      {/* 2-Column Landscape Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
        {/* Assigned Events & Invoices */}
        <div className="space-y-3">
          <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
            <div className="px-4 py-2 border-b border-white/10 bg-white/[0.03] text-[10px] font-black uppercase tracking-widest text-zinc-400">
              Assigned Events
            </div>
            <div className="divide-y divide-white/5">
              {MY_EVENTS.map(ev => (
                <div key={ev.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
                      <Truck className="w-4 h-4 text-amber-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{ev.name}</p>
                      <p className="text-[10px] text-zinc-500">{ev.date} · {ev.role}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[9.5px] font-bold px-2 py-0.5 rounded border ${
                      ev.status === 'Confirmed'
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                        : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                    }`}>{ev.status}</span>
                    <Link href={`/dashboard/events/${ev.id}/timeline`} className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                      <Radio className="w-3 h-3" /> Live
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
            <div className="px-4 py-2 border-b border-white/10 bg-white/[0.03] text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-indigo-400" /> Invoices & Payouts
            </div>
            <div className="divide-y divide-white/5">
              {MY_INVOICES.map((inv, i) => (
                <div key={i} className="px-4 py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-white">{inv.event}</p>
                    <p className={`text-[10px] font-bold ${inv.statusColor}`}>{inv.status}</p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-black text-white">{inv.amount}</span>
                    <button
                      onClick={() => addToast('Invoice action triggered.', 'info')}
                      className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold"
                    >
                      {i === 0 ? 'Track' : 'Submit'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Open Tasks Table */}
        <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
          <div className="px-4 py-2 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Open Deliverables & Tasks
            </span>
            <Link href="/dashboard/documents" className="text-[10.5px] font-bold text-indigo-400 hover:text-indigo-300">
              Documents →
            </Link>
          </div>
          <div className="divide-y divide-white/5">
            {MY_TASKS.map((t, i) => (
              <div key={i} className={`px-4 py-2.5 flex items-center justify-between gap-2 ${t.done ? 'opacity-45' : ''}`}>
                <div className="flex items-center gap-2.5">
                  {t.urgent && !t.done && <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                  {t.done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                  {!t.urgent && !t.done && <div className="w-3.5 h-3.5 rounded-full border border-zinc-600 shrink-0" />}
                  <div>
                    <p className={`text-xs font-semibold ${t.done ? 'line-through text-zinc-500' : 'text-zinc-200'}`}>{t.label}</p>
                    <p className="text-[10px] text-zinc-500">{t.event}</p>
                  </div>
                </div>
                <span className={`text-[10px] font-bold shrink-0 ${t.urgent ? 'text-amber-400' : 'text-zinc-500'}`}>Due {t.due}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
