'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion, AnimatePresence } from 'framer-motion';
import { CreditCard, DollarSign, CheckCircle2, Clock, AlertTriangle, Plus, Bell, ChevronDown, Send, Calendar, ArrowRight, Zap, X } from 'lucide-react';
import { useState, useMemo } from 'react';
import { useAppStore } from '@/lib/store';
import { useFinancials } from '@/hooks/useFinancials';

// ── Types ────────────────────────────────────────────────────────────────────

type MilestoneStatus = 'paid' | 'due' | 'upcoming' | 'overdue';

interface PaymentMilestone {
  id: string;
  label: string;
  amount: number;
  dueDate: string;
  status: MilestoneStatus;
  paidDate?: string;
  autoReminder: boolean;
}

interface PaymentSchedule {
  id: string;
  clientName: string;
  eventName: string;
  totalAmount: number;
  milestones: PaymentMilestone[];
}

// ── Rich Mock Fallback ────────────────────────────────────────────────────────

const RICH_SCHEDULES: PaymentSchedule[] = [
  {
    id: 'ps1',
    clientName: 'Sarah & James Smith-Johnson',
    eventName: 'Smith-Johnson Wedding',
    totalAmount: 45000,
    milestones: [
      { id: 'm1', label: 'Booking Deposit (50%)',     amount: 22500, dueDate: 'Jul 15, 2026', status: 'paid',     paidDate: 'Jul 14, 2026', autoReminder: true },
      { id: 'm2', label: 'Midpoint Payment (25%)',    amount: 11250, dueDate: 'Sep 01, 2026', status: 'due',      autoReminder: true },
      { id: 'm3', label: 'Final Balance (25%)',       amount: 11250, dueDate: 'Oct 08, 2026', status: 'upcoming', autoReminder: true },
    ],
  },
  {
    id: 'ps2',
    clientName: 'TechCorp Inc.',
    eventName: 'TechCorp Annual Summit',
    totalAmount: 48000,
    milestones: [
      { id: 'm4', label: 'Retainer',                  amount: 14400, dueDate: 'Aug 01, 2026', status: 'paid',     paidDate: 'Aug 01, 2026', autoReminder: true },
      { id: 'm5', label: 'Pre-Production (40%)',      amount: 19200, dueDate: 'Oct 01, 2026', status: 'overdue',  autoReminder: true },
      { id: 'm6', label: 'Post-Event Balance (30%)',  amount: 14400, dueDate: 'Nov 15, 2026', status: 'upcoming', autoReminder: true },
    ],
  },
  {
    id: 'ps3',
    clientName: 'Marcus & Julia Davis',
    eventName: 'Davis Anniversary Gala',
    totalAmount: 15000,
    milestones: [
      { id: 'm7', label: 'Full Payment',              amount: 15000, dueDate: 'Sep 20, 2026', status: 'paid',     paidDate: 'Sep 18, 2026', autoReminder: false },
    ],
  },
];

// ── Status Config ────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<MilestoneStatus, { label: string; color: string; bg: string; border: string; icon: React.ElementType }> = {
  paid:     { label: 'Paid',     color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', icon: CheckCircle2 },
  due:      { label: 'Due Now',  color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/20',   icon: Clock },
  upcoming: { label: 'Upcoming', color: 'text-blue-400',    bg: 'bg-blue-500/10',    border: 'border-blue-500/20',    icon: Calendar },
  overdue:  { label: 'Overdue',  color: 'text-red-400',     bg: 'bg-red-500/10',     border: 'border-red-500/20',     icon: AlertTriangle },
};

// ── New Schedule Form ────────────────────────────────────────────────────────

function NewScheduleForm({ onSave, onCancel }: { onSave: (s: PaymentSchedule) => void; onCancel: () => void }) {
  const [client, setClient]     = useState('');
  const [event, setEvent]       = useState('');
  const [total, setTotal]       = useState('');
  const [splits, setSplits]     = useState(3);

  const inputCls = 'w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50';

  const handleSave = () => {
    if (!client.trim() || !event.trim() || !total.trim()) return;
    const amt = Number(total);
    const perSplit = Math.round(amt / splits);
    const labels = splits === 1
      ? ['Full Payment']
      : splits === 2
        ? ['50% Deposit', 'Final Balance']
        : ['Booking Deposit', 'Midpoint Payment', 'Final Balance'];

    const milestones: PaymentMilestone[] = Array.from({ length: splits }, (_, i) => ({
      id: `new_${Date.now()}_${i}`,
      label: labels[i] || `Payment ${i + 1}`,
      amount: i === splits - 1 ? amt - perSplit * (splits - 1) : perSplit,
      dueDate: 'TBD',
      status: 'upcoming' as MilestoneStatus,
      autoReminder: true,
    }));

    onSave({
      id: `ps_${Date.now()}`,
      clientName: client,
      eventName: event,
      totalAmount: amt,
      milestones,
    });
  };

  return (
    <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
      className="p-5 border border-indigo-500/30 rounded-2xl bg-indigo-500/5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-indigo-300 uppercase tracking-widest">New Payment Schedule</h3>
        <button onClick={onCancel} className="p-1 hover:bg-white/10 rounded-lg transition-colors text-zinc-500"><X className="w-4 h-4" /></button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Client Name</label>
          <input value={client} onChange={e => setClient(e.target.value)} placeholder="e.g. Sarah Johnson" className={inputCls} />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Event Name</label>
          <input value={event} onChange={e => setEvent(e.target.value)} placeholder="e.g. Johnson Wedding" className={inputCls} />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Total Amount ($)</label>
          <input type="number" value={total} onChange={e => setTotal(e.target.value)} placeholder="45000" className={inputCls} />
        </div>
      </div>
      <div>
        <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">Payment Split</label>
        <div className="flex gap-2">
          {[1, 2, 3].map(n => (
            <button key={n} onClick={() => setSplits(n)}
              className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${
                splits === n
                  ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300'
                  : 'bg-transparent border-white/10 text-zinc-500 hover:border-white/20'
              }`}>
              {n === 1 ? 'Full' : n === 2 ? '50/50' : '50/25/25'}
            </button>
          ))}
        </div>
      </div>
      <div className="flex justify-end gap-3">
        <button onClick={onCancel} className="px-4 py-2 text-sm text-zinc-400 border border-white/10 rounded-xl font-medium hover:bg-white/5 transition-all">Cancel</button>
        <button onClick={handleSave} disabled={!client.trim() || !event.trim() || !total.trim()}
          className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-xl text-sm font-bold transition-all">
          Create Schedule
        </button>
      </div>
    </motion.div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────

export default function PaymentSchedulesPage() {
  const { addToast } = useAppStore();
  const { items: hookItems, loading, usingMockData } = useFinancials();
  const [localSchedules, setLocalSchedules] = useState<PaymentSchedule[]>(RICH_SCHEDULES);
  const [showForm, setShowForm]   = useState(false);
  const [expanded, setExpanded]   = useState<string | null>(RICH_SCHEDULES[0].id);

  const schedules = useMemo(() => {
    if (usingMockData) return localSchedules;
    // Group ledger items by event as payment schedules
    const byEvent = new Map<string, PaymentSchedule>();
    for (const item of hookItems) {
      const eventKey = item.eventId ?? 'general';
      if (!byEvent.has(eventKey)) {
        byEvent.set(eventKey, {
          id: `ps_${eventKey}`,
          clientName: item.category,
          eventName: eventKey,
          totalAmount: 0,
          milestones: [],
        });
      }
      const sched = byEvent.get(eventKey)!;
      const statusMap: Record<string, MilestoneStatus> = { paid: 'paid', pending: 'due', overdue: 'overdue' };
      sched.milestones.push({
        id: item.id,
        label: item.description,
        amount: Math.abs(item.amount),
        dueDate: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
        status: statusMap[item.status] ?? 'upcoming',
        autoReminder: true,
      });
      sched.totalAmount += Math.abs(item.amount);
    }
    return Array.from(byEvent.values());
  }, [hookItems, usingMockData, localSchedules]);

  const totalCollected = schedules.flatMap(s => s.milestones).filter(m => m.status === 'paid').reduce((s, m) => s + m.amount, 0);
  const totalOutstanding = schedules.flatMap(s => s.milestones).filter(m => m.status !== 'paid').reduce((s, m) => s + m.amount, 0);
  const overdueCount = schedules.flatMap(s => s.milestones).filter(m => m.status === 'overdue').length;

  const addSchedule = (s: PaymentSchedule) => {
    setLocalSchedules(prev => [s, ...prev]);
    setShowForm(false);
    addToast(`Payment schedule for "${s.eventName}" created.`, 'success');
  };

  const markPaid = (scheduleId: string, milestoneId: string) => {
    setLocalSchedules(prev =>
      prev.map(s =>
        s.id === scheduleId
          ? { ...s, milestones: s.milestones.map(m => m.id === milestoneId ? { ...m, status: 'paid' as MilestoneStatus, paidDate: 'Today' } : m) }
          : s
      )
    );
    addToast('✅ Payment marked as received.', 'success');
  };

  const sendReminder = (clientName: string, milestone: PaymentMilestone) => {
    addToast(`📧 Zynn sent payment reminder to ${clientName} for ${milestone.label} ($${milestone.amount.toLocaleString()}).`, 'info');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
            <CreditCard className="w-8 h-8 text-indigo-400" />
            Payment Schedules
          </h1>
          <p className="text-zinc-400 mt-1">Milestone billing with automated Zynn reminders.</p>
        </div>
        <button onClick={() => setShowForm(s => !s)}
          className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20">
          <Plus className="w-4 h-4" /> New Schedule
        </button>
      </div>

      {/* Overdue Alert */}
      {overdueCount > 0 && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-4">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-bold text-red-200">Overdue Payments Detected</p>
            <p className="text-xs text-red-400/80 mt-0.5">
              <span className="font-bold text-red-300">{overdueCount} milestone{overdueCount > 1 ? 's' : ''}</span> past due. Zynn recommends sending chase reminders.
            </p>
          </div>
          <button onClick={() => addToast('📧 Zynn is chasing all overdue payments…', 'info')}
            className="flex items-center gap-2 px-4 py-2 bg-red-500 hover:bg-red-400 text-white rounded-xl text-xs font-black uppercase tracking-tight transition-all whitespace-nowrap">
            <Bell className="w-3.5 h-3.5" /> Chase All
          </button>
        </motion.div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Collected',   value: `$${totalCollected.toLocaleString()}`,   color: 'text-emerald-400' },
          { label: 'Outstanding', value: `$${totalOutstanding.toLocaleString()}`, color: 'text-amber-400' },
          { label: 'Overdue',     value: overdueCount,                            color: 'text-red-400' },
        ].map((kpi, i) => (
          <motion.div key={kpi.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
            className="p-5 rounded-2xl border border-white/10 bg-white/5 text-center">
            <p className={`text-2xl font-black ${kpi.color}`}>{kpi.value}</p>
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">{kpi.label}</p>
          </motion.div>
        ))}
      </div>

      {/* New Schedule Form */}
      <AnimatePresence>
        {showForm && <NewScheduleForm onSave={addSchedule} onCancel={() => setShowForm(false)} />}
      </AnimatePresence>

      {/* Schedule Cards */}
      <div className="space-y-4">
        {schedules.map((schedule, si) => {
          const paid = schedule.milestones.filter(m => m.status === 'paid').reduce((s, m) => s + m.amount, 0);
          const paidPct = Math.round((paid / schedule.totalAmount) * 100);
          const isExpanded = expanded === schedule.id;

          return (
            <motion.div key={schedule.id}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: si * 0.05 }}
              className="border border-white/10 rounded-2xl bg-white/5 overflow-hidden">

              {/* Schedule Header */}
              <button onClick={() => setExpanded(isExpanded ? null : schedule.id)}
                className="w-full flex items-center justify-between p-5 text-left hover:bg-white/[0.02] transition-colors">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
                    <DollarSign className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{schedule.eventName}</p>
                    <p className="text-[10px] text-zinc-500">{schedule.clientName} · {schedule.milestones.length} milestones</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right hidden sm:block">
                    <p className="text-sm font-black text-white">${schedule.totalAmount.toLocaleString()}</p>
                    <p className="text-[10px] text-zinc-500">{paidPct}% collected</p>
                  </div>
                  <div className="w-24 h-2 bg-white/5 rounded-full overflow-hidden hidden sm:block">
                    <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${paidPct}%` }} />
                  </div>
                  <ChevronDown className={`w-4 h-4 text-zinc-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                </div>
              </button>

              {/* Expanded Milestones */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden">
                    <div className="px-5 pb-5 space-y-2">
                      {/* Progress visualization */}
                      <div className="flex gap-1 mb-4">
                        {schedule.milestones.map((m, mi) => {
                          const sc = STATUS_CONFIG[m.status];
                          const widthPct = (m.amount / schedule.totalAmount) * 100;
                          return (
                            <div key={m.id} className="relative group" style={{ width: `${widthPct}%` }}>
                              <div className={`h-3 rounded-full ${sc.bg} border ${sc.border} transition-all`}>
                                {m.status === 'paid' && <div className="h-full bg-emerald-500/60 rounded-full" />}
                              </div>
                              <p className="text-[8px] text-zinc-600 mt-1 truncate text-center">{m.label}</p>
                            </div>
                          );
                        })}
                      </div>

                      {schedule.milestones.map((milestone, mi) => {
                        const sc = STATUS_CONFIG[milestone.status];
                        const Icon = sc.icon;
                        return (
                          <div key={milestone.id}
                            className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                              milestone.status === 'overdue'
                                ? 'border-red-500/20 bg-red-500/5'
                                : milestone.status === 'paid'
                                  ? 'border-white/5 bg-black/20 opacity-70'
                                  : 'border-white/10 bg-black/30'
                            }`}>
                            <div className="flex items-center gap-3 min-w-0">
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${sc.bg} border ${sc.border}`}>
                                <Icon className={`w-3.5 h-3.5 ${sc.color}`} />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="text-sm font-semibold text-white truncate">{milestone.label}</p>
                                  {milestone.autoReminder && milestone.status !== 'paid' && (
                                    <span className="text-[8px] font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded-md flex items-center gap-0.5 shrink-0">
                                      <Zap className="w-2 h-2" /> Auto-remind
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] text-zinc-500">
                                  {milestone.status === 'paid' ? `Paid ${milestone.paidDate}` : `Due ${milestone.dueDate}`}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className={`text-sm font-black ${sc.color}`}>
                                ${milestone.amount.toLocaleString()}
                              </span>
                              <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${sc.color} ${sc.bg} ${sc.border}`}>
                                {sc.label}
                              </span>
                              {milestone.status !== 'paid' && (
                                <div className="flex gap-1">
                                  <button onClick={() => sendReminder(schedule.clientName, milestone)}
                                    className="p-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-all" title="Send reminder">
                                    <Send className="w-3 h-3 text-zinc-400" />
                                  </button>
                                  <button onClick={() => markPaid(schedule.id, milestone.id)}
                                    className="p-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-lg transition-all" title="Mark as paid">
                                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {/* Zynn note */}
                      <div className="flex items-start gap-2 p-3 bg-black/20 border border-white/5 rounded-xl mt-2">
                        <LogoIcon className="w-3.5 h-3.5 text-indigo-400 mt-0.5 shrink-0" />
                        <p className="text-[11px] text-zinc-500">
                          <span className="text-indigo-400 font-bold">Zynn AI:</span>{' '}
                          Auto-reminders fire 7 days and 1 day before each milestone due date via email.
                          Overdue milestones trigger daily follow-ups until resolved.
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
