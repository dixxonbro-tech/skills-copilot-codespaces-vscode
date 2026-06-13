'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion, AnimatePresence } from 'framer-motion';
import { CreditCard, DollarSign, TrendingUp, ArrowDownRight, ArrowUpRight, Upload, AlertTriangle, Users, Plus, Filter, ChevronDown, CheckCircle2, Clock, FileText, BarChart3, Lock, Activity, Download } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { useState, useEffect, useMemo } from 'react';
import { useFinancials, type UILedgerItem } from '@/hooks/useFinancials';

type LedgerItemStatus = 'paid' | 'pending' | 'overdue' | 'disputed';
type LedgerItemType = 'income' | 'expense';

interface LedgerItem {
  id: string;
  vendor: string;
  description: string;
  amount: number;
  type: LedgerItemType;
  status: LedgerItemStatus;
  event: string;
  date: string;
  marginImpact?: number;
}

const MOCK_LEDGER_ITEMS: LedgerItem[] = [
  { id: 'li1', vendor: 'TechCorp Inc.', description: 'Annual Summit — Full Package', amount: 48000, type: 'income', status: 'paid', event: 'TechCorp Annual Summit', date: 'Nov 02', marginImpact: 0 },
  { id: 'li2', vendor: 'Sarah Smith', description: 'Smith-Johnson Wedding — 50% Deposit', amount: 22500, type: 'income', status: 'paid', event: 'Smith-Johnson Wedding', date: 'Oct 15', marginImpact: 0 },
  { id: 'li3', vendor: 'LiveMusic Productions', description: 'Summer Vibes — Stage Fee', amount: 95000, type: 'income', status: 'pending', event: 'Summer Vibes Festival', date: 'Jul 20', marginImpact: 0 },
  { id: 'li4', vendor: 'Elite Catering NY', description: 'Smith-Johnson — Catering Services', amount: -18200, type: 'expense', status: 'paid', event: 'Smith-Johnson Wedding', date: 'Oct 15', marginImpact: -0.4 },
  { id: 'li5', vendor: 'Grand Estate Venue', description: 'Venue Rental — Full Day', amount: -12500, type: 'expense', status: 'pending', event: 'TechCorp Annual Summit', date: 'Nov 02', marginImpact: 0 },
  { id: 'li6', vendor: 'Elite Catering NY', description: 'Catering Surcharge — Last-minute +12 guests', amount: -1200, type: 'expense', status: 'overdue', event: 'Smith-Johnson Wedding', date: 'Oct 15', marginImpact: -2.7 },
  { id: 'li7', vendor: 'Lumina Pro Audio', description: 'AV Package & Setup', amount: -6800, type: 'expense', status: 'paid', event: 'TechCorp Annual Summit', date: 'Nov 02', marginImpact: 0 },
  { id: 'li8', vendor: 'Bloom Florals', description: 'Floral Design & Install', amount: -4200, type: 'expense', status: 'disputed', event: 'Smith-Johnson Wedding', date: 'Oct 15', marginImpact: -0.9 },
];

function uiToLedgerItem(item: UILedgerItem): LedgerItem {
  return {
    id: item.id, vendor: item.category, description: item.description,
    amount: item.type === 'expense' ? -Math.abs(item.amount) : item.amount,
    type: item.type, status: item.status as LedgerItemStatus,
    event: item.eventId ?? '', date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
  };
}

const EVENT_PROFITABILITY = [
  { event: 'Smith-Johnson Wedding', revenue: 45000, expenses: 36700, margin: 18.4, budgeted: 20.0, status: 'warning' as const },
  { event: 'TechCorp Annual Summit', revenue: 48000, expenses: 27800, margin: 42.1, budgeted: 40.0, status: 'good' as const },
  { event: 'Summer Vibes Festival', revenue: 95000, expenses: 54200, margin: 42.9, budgeted: 38.0, status: 'great' as const },
  { event: 'Davis Anniversary Gala', revenue: 15000, expenses: 7200, margin: 52.0, budgeted: 45.0, status: 'great' as const },
];

function statusBadge(status: LedgerItemStatus) {
  switch (status) {
    case 'paid': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    case 'pending': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    case 'overdue': return 'bg-red-500/10 text-red-400 border-red-500/20';
    case 'disputed': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
  }
}

function marginStatusColor(status: 'warning' | 'good' | 'great') {
  switch (status) {
    case 'warning': return { bar: 'bg-amber-500', text: 'text-amber-400' };
    case 'good': return { bar: 'bg-blue-500', text: 'text-blue-400' };
    case 'great': return { bar: 'bg-emerald-500', text: 'text-emerald-400' };
  }
}

export default function FinancialsPage() {
  const { addToast } = useAppStore();
  const { items: hookItems, loading, usingMockData, totalIncome: hookIncome, totalExpenses: hookExpenses } = useFinancials();
  const [filter, setFilter] = useState<'all' | LedgerItemType>('all');
  const [uploadLoading, setUploadLoading] = useState(false);
  const [liveMargin, setLiveMargin] = useState(31.2);
  const [syncTick, setSyncTick] = useState(0);

  // Simulate live margin sync every 8 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setLiveMargin((prev) => +(prev + (Math.random() * 0.4 - 0.2)).toFixed(1));
      setSyncTick((t) => t + 1);
    }, 8000);
    return () => clearInterval(timer);
  }, []);

  const ledgerItems = useMemo(() => {
    if (usingMockData) return MOCK_LEDGER_ITEMS;
    return hookItems.map(uiToLedgerItem);
  }, [hookItems, usingMockData]);

  const filtered = ledgerItems.filter(i => filter === 'all' || i.type === filter);
  const totalRevenue = usingMockData ? ledgerItems.filter(i => i.type === 'income').reduce((s, i) => s + i.amount, 0) : hookIncome;
  const totalExpenses = usingMockData ? Math.abs(ledgerItems.filter(i => i.type === 'expense').reduce((s, i) => s + i.amount, 0)) : hookExpenses;
  const netProfit = totalRevenue - totalExpenses;
  const margin = totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) : '0.0';

  const handleUpload = async () => {
    setUploadLoading(true);
    await new Promise(r => setTimeout(r, 1800));
    setUploadLoading(false);
    addToast('Invoice parsed. Zynn identified 3 line items. Review before posting.', 'info');
  };

  const handleExportCSV = () => {
    const headers = ['Vendor', 'Description', 'Amount', 'Type', 'Status', 'Event', 'Date', 'Margin Impact'];
    const rows = ledgerItems.map(item => [
      item.vendor,
      item.description,
      item.amount,
      item.type,
      item.status,
      item.event,
      item.date,
      item.marginImpact ?? 0
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.map(v => `"${v}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zyntune_financial_ledger_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('📊 Ledger exported as CSV.', 'success');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
            <CreditCard className="w-8 h-8 text-indigo-400" />
            Financial Ledger
          </h1>
          <p className="text-zinc-400 mt-1">Real-time profitability tracking and vendor payout management.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2.5 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-xl text-sm font-bold transition-all"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            Export CSV
          </button>
          <button
            onClick={handleUpload}
            disabled={uploadLoading}
            className="flex items-center gap-2 px-5 py-2.5 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-xl text-sm font-bold transition-all disabled:opacity-60"
          >
            {uploadLoading ? (
              <><LogoIcon className="w-4 h-4 text-indigo-400 animate-spin" />Parsing...</>
            ) : (
              <><Upload className="w-4 h-4 text-indigo-400" />Upload & Parse Invoice</>
            )}
          </button>
          <button
            onClick={() => addToast('New manual entry opened.', 'info')}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20"
          >
            <Plus className="w-4 h-4" />
            Add Entry
          </button>
        </div>
      </div>

      {/* Margin Warning */}
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center gap-4"
        >
          <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-amber-200">Zynn Intelligence: Margin Compression Warning</p>
            <p className="text-xs text-amber-500/80 mt-0.5">
              The <span className="font-bold text-amber-300">Smith-Johnson Wedding</span> margin has dropped to <span className="font-bold">18.4%</span> (below your 20% threshold) due to a $1,200 catering surcharge and a $4,200 disputed floral invoice.
            </p>
          </div>
          <button
            onClick={() => addToast('Zynn is analyzing budget reallocation options...', 'info')}
            className="px-4 py-2 bg-amber-500 text-black rounded-lg text-xs font-black uppercase tracking-tight hover:bg-amber-400 transition-colors whitespace-nowrap"
          >
            Optimize Budget
          </button>
        </motion.div>
      </AnimatePresence>

      {/* Live Profit Margin Sync Banner */}
      <motion.div
        key={syncTick}
        initial={{ opacity: 0.8 }}
        animate={{ opacity: 1 }}
        className="p-5 border border-emerald-500/20 bg-gradient-to-r from-emerald-500/5 to-teal-500/5 rounded-2xl"
      >
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <Activity className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white">Live Profit Margin</span>
                <div className="flex items-center gap-1 px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                  <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest">Live Sync</span>
                </div>
              </div>
              <p className="text-[11px] text-zinc-500 mt-0.5">Syncing across all active events · Updates every 8s</p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            {EVENT_PROFITABILITY.map((ep) => {
              const sc = marginStatusColor(ep.status);
              const liveVal = ep.event === 'Smith-Johnson Wedding' ? liveMargin : ep.margin;
              return (
                <div key={ep.event} className="text-center">
                  <motion.p
                    key={`${ep.event}-${syncTick}`}
                    initial={{ scale: 1.1 }}
                    animate={{ scale: 1 }}
                    className={`text-lg font-black tabular-nums ${sc.text}`}
                  >
                    {liveVal.toFixed(1)}%
                  </motion.p>
                  <p className="text-[9px] text-zinc-600 truncate max-w-[80px]">{ep.event.split(' ')[0]}</p>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-zinc-400">Total Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-white">${totalRevenue.toLocaleString()}</p>
          <div className="mt-2 flex items-center gap-1 text-xs font-medium text-emerald-400">
            <TrendingUp className="w-3 h-3" /> +12% from last month
          </div>
        </div>
        <div className="p-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-zinc-400">Vendor Expenses</span>
            <ArrowDownRight className="w-4 h-4 text-red-400" />
          </div>
          <p className="text-2xl font-bold text-white">${totalExpenses.toLocaleString()}</p>
          <div className="mt-2 flex items-center gap-1 text-xs font-medium text-amber-400">
            3 pending invoices · 1 disputed
          </div>
        </div>
        <div className="p-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-zinc-400">Net Profit Margin</span>
            <ArrowUpRight className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold text-white">{margin}%</p>
          <div className="mt-2 flex items-center gap-1 text-xs font-medium text-indigo-400">
            Target: 35.0% — <span className={parseFloat(margin) >= 35 ? 'text-emerald-400' : 'text-amber-400'}>{parseFloat(margin) >= 35 ? 'On Track' : 'Below Target'}</span>
          </div>
        </div>
      </div>

      {/* Per-Event Profitability */}
      <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-indigo-400" />
            Per-Event Profitability
          </h3>
          <Lock className="w-4 h-4 text-zinc-600" />
        </div>
        <div className="space-y-4">
          {EVENT_PROFITABILITY.map((ep, i) => {
            const sc = marginStatusColor(ep.status);
            return (
              <motion.div key={ep.event} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}>
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <span className="text-sm font-semibold text-white">{ep.event}</span>
                    <div className="text-[10px] text-zinc-500 mt-0.5">
                      Revenue ${(ep.revenue / 1000).toFixed(0)}K · Expenses ${(ep.expenses / 1000).toFixed(0)}K
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`text-sm font-black ${sc.text}`}>{ep.margin.toFixed(1)}%</span>
                    {ep.margin < ep.budgeted && (
                      <div className="text-[9px] text-amber-500 font-bold">vs {ep.budgeted}% target</div>
                    )}
                  </div>
                </div>
                <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden relative">
                  <div className="absolute top-0 h-full border-r-2 border-dashed border-zinc-600" style={{ left: `${ep.budgeted * 2}%` }} />
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(ep.margin * 2, 100)}%` }}
                    transition={{ delay: 0.3 + i * 0.1, duration: 0.7 }}
                    className={`h-full ${sc.bar} rounded-full`}
                  />
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Full Ledger */}
      <div className="p-6 border border-white/10 rounded-2xl bg-white/5">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-400" />
            Transaction Ledger
          </h3>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-zinc-500" />
            {(['all', 'income', 'expense'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-lg text-xs font-bold capitalize transition-all ${
                  filter === f
                    ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                    : 'bg-white/5 text-zinc-500 border border-white/10 hover:border-white/20'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          {filtered.map((item, i) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-center justify-between p-4 bg-black/30 rounded-xl border border-white/5 hover:border-white/10 transition-all group"
            >
              <div className="flex items-center gap-4">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${item.type === 'income' ? 'bg-emerald-500/10' : 'bg-red-500/10'}`}>
                  {item.type === 'income'
                    ? <ArrowUpRight className="w-4 h-4 text-emerald-400" />
                    : <ArrowDownRight className="w-4 h-4 text-red-400" />
                  }
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-white">{item.vendor}</p>
                    {item.marginImpact !== 0 && item.marginImpact !== undefined && (
                      <span className="text-[9px] font-black text-red-400 bg-red-500/10 border border-red-500/20 px-1.5 py-0.5 rounded-md">
                        {item.marginImpact.toFixed(1)}% margin
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-zinc-500">{item.description} · {item.event} · {item.date}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className={`text-sm font-black ${item.type === 'income' ? 'text-emerald-400' : 'text-red-400'}`}>
                  {item.type === 'income' ? '+' : ''}{item.amount < 0 ? `-$${Math.abs(item.amount).toLocaleString()}` : `$${item.amount.toLocaleString()}`}
                </span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${statusBadge(item.status)}`}>
                  {item.status}
                </span>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => addToast(`Payout authorized for ${item.vendor}`, 'success')}
                    className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold"
                  >
                    Authorize
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Vendor Payouts */}
      <div className="p-6 border border-white/10 rounded-2xl bg-white/5">
        <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
          <Users className="w-5 h-5 text-indigo-400" />
          Pending Vendor Payouts (Stripe Connect)
        </h3>
        <div className="space-y-4">
          {[
            { vendor: 'Elite Catering NY', amount: '$18,200', status: 'Approved', event: 'Smith-Johnson' },
            { vendor: 'Grand Estate Venue', amount: '$12,500', status: 'Pending', event: 'TechCorp Summit' },
            { vendor: 'Bloom Florals', amount: '$4,200', status: 'Disputed', event: 'Smith-Johnson' },
          ].map((payout, i) => (
            <div key={i} className="flex items-center justify-between p-4 bg-black/40 rounded-xl border border-white/5">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400 font-bold text-sm">
                  {payout.vendor[0]}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{payout.vendor}</p>
                  <p className="text-[10px] text-zinc-500">{payout.event}</p>
                </div>
              </div>
              <div className="flex items-center gap-6">
                <div className="text-right">
                  <p className="text-sm font-bold text-white">{payout.amount}</p>
                  <p className="text-[10px] text-zinc-500">{payout.status}</p>
                </div>
                <button
                  onClick={() => addToast(`Payout to ${payout.vendor} authorized via Stripe Connect.`, 'success')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                    payout.status === 'Approved' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30 hover:bg-emerald-500/20' :
                    payout.status === 'Disputed' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/30 hover:bg-purple-500/20' :
                    'bg-indigo-600 hover:bg-indigo-500 text-white'
                  }`}
                >
                  {payout.status === 'Disputed' ? 'Resolve Dispute' : 'Authorize Payout'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
