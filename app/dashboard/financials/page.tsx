'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  CreditCard,
  DollarSign,
  TrendingUp,
  ArrowDownRight,
  ArrowUpRight,
  Plus,
  Download,
  Building,
  User,
  BookOpen,
  CheckCircle2,
  RefreshCw,
  Trash2,
  Search,
  Save,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  BarChart3,
  X,
  Loader2,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { useFinancials, type UILedgerItem } from '@/hooks/useFinancials';
import type { LedgerStatus } from '@/lib/db/financials';
import { useEvents } from '@/hooks/useEvents';
import { supabase } from '@/lib/supabase';
import { isDemoModeClient } from '@/lib/demo-data';
import DashboardSectionHeader from '@/components/ui/DashboardSectionHeader';
import type { TenantCompanyProfile } from '@/lib/ique-orchestration';

type FinancialsTab = 'overview' | 'quickbooks' | 'company' | 'profitability';

interface QuickBooksState {
  enabled: boolean;
  connected: boolean;
  realmId: string;
  companyName: string;
  sandbox: boolean;
  lastSyncResult?: {
    invoices?: number;
    payments?: number;
    vendor_splits?: number;
    dryRun?: boolean;
    at?: string;
  } | null;
}

const DEFAULT_COMPANY_PROFILE: Required<TenantCompanyProfile> = {
  planner_mode: 'company',
  legal_name: 'upQue Productions LLC',
  dba_name: 'upQue Events',
  ein_tax_id: '84-3920148',
  billing_email: 'billing@upque.app',
  phone: '(555) 234-8900',
  address: '450 Lexington Ave, Suite 1400, New York, NY 10017',
  website: 'https://upque.app',
  default_payment_terms: 'Net 14',
  tax_rate: 8.25,
  currency: 'USD',
  invoice_prefix: 'UQ-2026-',
};

const STATUS_BADGE: Record<string, string> = {
  paid: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
  pending: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
  overdue: 'bg-rose-500/10 text-rose-400 border-rose-500/25',
  cancelled: 'bg-zinc-800 text-zinc-400 border-zinc-700',
};

function csvCell(value: unknown): string {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
  } catch { /* ignore */ }
  return headers;
}

export default function FinancialsPage() {
  const { addToast, subscriptionTier, agencyName, userEmail, userName } = useAppStore();
  const { items, loading, addItem, updateItem, removeItem, totalIncome, totalExpenses, balance } = useFinancials();
  const { events } = useEvents();

  const [activeTab, setActiveTab] = useState<FinancialsTab>('overview');
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [search, setSearch] = useState('');

  // QuickBooks state
  const [qbo, setQbo] = useState<QuickBooksState>({
    enabled: false,
    connected: false,
    realmId: '',
    companyName: '',
    sandbox: true,
    lastSyncResult: null,
  });
  const [qboManualOpen, setQboManualOpen] = useState(false);
  const [qboConnecting, setQboConnecting] = useState(false);
  const [qboSyncing, setQboSyncing] = useState(false);
  const [syncInvoices, setSyncInvoices] = useState(true);
  const [syncPayments, setSyncPayments] = useState(true);
  const [syncVendors, setSyncVendors] = useState(true);

  // Company / Solo Planner Profile state
  const [company, setCompany] = useState<Required<TenantCompanyProfile>>(() => ({
    ...DEFAULT_COMPANY_PROFILE,
    planner_mode: subscriptionTier === 'SP1' ? 'solo' : 'company',
    legal_name: agencyName || userName || DEFAULT_COMPANY_PROFILE.legal_name,
    billing_email: userEmail || DEFAULT_COMPANY_PROFILE.billing_email,
  }));
  const [savingCompany, setSavingCompany] = useState(false);

  // Add Entry Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [entryForm, setEntryForm] = useState({
    type: 'income' as 'income' | 'expense',
    category: 'Client Retainer',
    description: '',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    status: 'pending' as LedgerStatus,
    paymentMethod: 'Stripe',
    eventId: '',
  });
  const [savingEntry, setSavingEntry] = useState(false);

  // Hydrate URL params (`?tab=quickbooks`, `?qbo=connected`) and agency_settings
  const loadSettings = useCallback(async () => {
    const isDemo = isDemoModeClient();
    const headers = await getAuthHeaders();

    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const t = sp.get('tab');
      if (t === 'quickbooks' || t === 'company' || t === 'profitability' || t === 'overview') {
        setActiveTab(t);
      }
      if (sp.get('qbo') === 'connected') {
        setActiveTab('quickbooks');
        addToast('QuickBooks Online account connected!', 'success');
      }
    }

    if (isDemo || !headers.Authorization) {
      if (typeof window !== 'undefined') {
        try {
          const savedCo = localStorage.getItem('upque_demo_company_profile');
          if (savedCo) setCompany((prev) => ({ ...prev, ...(JSON.parse(savedCo) as Partial<TenantCompanyProfile>) }));
          const savedQbo = localStorage.getItem('upque_demo_qbo');
          if (savedQbo) setQbo((prev) => ({ ...prev, ...(JSON.parse(savedQbo) as Partial<QuickBooksState>) }));
        } catch { /* ignore */ }
      }
      return;
    }

    try {
      const res = await fetch('/api/agency-settings', { headers });
      if (!res.ok) return;
      const data = await res.json();
      const s = data.settings;
      if (s?.company_profile) {
        setCompany((prev) => ({ ...prev, ...s.company_profile }));
      }
      if (s?.integrations?.quickbooks) {
        const qb = s.integrations.quickbooks;
        setQbo((prev) => ({
          ...prev,
          enabled: Boolean(qb.enabled),
          connected: Boolean(qb.connected || qb.realm_id),
          realmId: qb.realm_id || prev.realmId,
          companyName: qb.company_name || prev.companyName,
          sandbox: qb.sandbox ?? true,
        }));
      }
    } catch { /* ignore */ }
  }, [addToast]);

  useEffect(() => {
    let active = true;
    void (async () => {
      if (active) await loadSettings();
    })();
    return () => { active = false; };
  }, [loadSettings]);

  const marginPct = totalIncome > 0 ? Math.round((balance / totalIncome) * 1000) / 10 : 0;

  const eventMap = useMemo(() => {
    const map = new Map<string, string>();
    events.forEach((e) => map.set(e.id, e.name));
    return map;
  }, [events]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filterType !== 'all' && item.type !== filterType) return false;
      if (!q) return true;
      const evName = item.eventId ? (eventMap.get(item.eventId) ?? '').toLowerCase() : '';
      return (
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q) ||
        evName.includes(q)
      );
    });
  }, [items, filterType, search, eventMap]);

  const eventProfitability = useMemo(() => {
    const rows = events.map((ev) => {
      const evItems = items.filter((it) => it.eventId === ev.id);
      const rev = evItems.filter((i) => i.type === 'income').reduce((s, i) => s + i.amount, 0) || ev.budget;
      const exp = evItems.filter((i) => i.type === 'expense').reduce((s, i) => s + i.amount, 0);
      const net = rev - exp;
      const m = rev > 0 ? Math.round((net / rev) * 1000) / 10 : 0;
      return { id: ev.id, name: ev.name, revenue: rev, expenses: exp, net, margin: m };
    });
    return rows;
  }, [events, items]);

  // Actions
  const handleQuickBooksOAuthStart = async () => {
    setQboConnecting(true);
    const headers = await getAuthHeaders();
    if (isDemoModeClient() || !headers.Authorization) {
      setQboConnecting(false);
      setQboManualOpen(true);
      addToast('Sandbox mode: enter your QuickBooks Company / Realm ID below to connect.', 'info');
      return;
    }

    try {
      const res = await fetch('/api/integrations/quickbooks/oauth', { headers });
      const data = await res.json();
      if (res.ok && data.authUrl) {
        window.location.assign(data.authUrl);
        return;
      }
      setQboManualOpen(true);
      addToast(data.error || 'OAuth env keys not present — use Company Realm ID connect below.', 'info');
    } catch {
      setQboManualOpen(true);
    } finally {
      setQboConnecting(false);
    }
  };

  const handleQuickBooksManualSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setQboConnecting(true);
    const realmId = qbo.realmId.trim() || 'sandbox-realm-934145';
    const companyName = qbo.companyName.trim() || company.legal_name;

    const nextQbo: QuickBooksState = {
      ...qbo,
      enabled: true,
      connected: true,
      realmId,
      companyName,
    };

    const headers = await getAuthHeaders();
    if (isDemoModeClient() || !headers.Authorization) {
      setQbo(nextQbo);
      if (typeof window !== 'undefined') {
        localStorage.setItem('upque_demo_qbo', JSON.stringify(nextQbo));
      }
      setQboConnecting(false);
      setQboManualOpen(false);
      addToast(`Connected QuickBooks (${companyName}) in Demo Sandbox!`, 'success');
      return;
    }

    try {
      const res = await fetch('/api/agency-settings', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          integrations: {
            quickbooks: {
              enabled: true,
              realm_id: realmId,
              company_name: companyName,
              sandbox: qbo.sandbox,
            },
          },
        }),
      });
      if (!res.ok) {
        addToast('Failed to save QuickBooks connection.', 'error');
        return;
      }
      setQbo(nextQbo);
      setQboManualOpen(false);
      addToast(`QuickBooks connected for ${companyName}!`, 'success');
    } finally {
      setQboConnecting(false);
    }
  };

  const handleQuickBooksSync = async (dryRun: boolean) => {
    const syncTypes: Array<'invoices' | 'payments' | 'vendor_splits'> = [];
    if (syncInvoices) syncTypes.push('invoices');
    if (syncPayments) syncTypes.push('payments');
    if (syncVendors) syncTypes.push('vendor_splits');
    if (syncTypes.length === 0) {
      addToast('Select at least one QuickBooks record type to sync.', 'warning');
      return;
    }

    setQboSyncing(true);
    const headers = await getAuthHeaders();

    if (isDemoModeClient() || !headers.Authorization) {
      await new Promise((r) => setTimeout(r, 600));
      const nextResult = {
        invoices: syncInvoices ? items.filter((i) => i.type === 'income').length : 0,
        payments: syncPayments ? items.filter((i) => i.status === 'paid').length : 0,
        vendor_splits: syncVendors ? items.filter((i) => i.type === 'expense').length : 0,
        dryRun,
        at: new Date().toISOString(),
      };
      setQbo((prev) => ({ ...prev, lastSyncResult: nextResult }));
      setQboSyncing(false);
      addToast(dryRun ? 'QuickBooks dry-run preview ready.' : 'Synced ledger to QuickBooks Sandbox!', 'success');
      return;
    }

    try {
      const res = await fetch('/api/integrations/quickbooks/sync', {
        method: 'POST',
        headers,
        body: JSON.stringify({ syncTypes, dryRun }),
      });
      const data = await res.json();
      if (!res.ok) {
        addToast(data.error || 'QuickBooks sync failed.', 'error');
        return;
      }
      setQbo((prev) => ({
        ...prev,
        lastSyncResult: { ...(data.synced ?? {}), dryRun, at: new Date().toISOString() },
      }));
      addToast(dryRun ? 'QuickBooks dry-run completed.' : 'QuickBooks sync completed!', 'success');
    } catch {
      addToast('Network error contacting QuickBooks sync endpoint.', 'error');
    } finally {
      setQboSyncing(false);
    }
  };

  const handleDisconnectQuickBooks = async () => {
    const headers = await getAuthHeaders();
    const nextQbo: QuickBooksState = { ...qbo, enabled: false, connected: false };
    setQbo(nextQbo);
    if (isDemoModeClient() || !headers.Authorization) {
      localStorage.setItem('upque_demo_qbo', JSON.stringify(nextQbo));
    } else {
      await fetch('/api/agency-settings', {
        method: 'POST',
        headers,
        body: JSON.stringify({ integrations: { quickbooks: { enabled: false } } }),
      });
    }
    addToast('QuickBooks disconnected.', 'info');
  };

  const handleSaveCompanyProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCompany(true);
    const headers = await getAuthHeaders();

    if (isDemoModeClient() || !headers.Authorization) {
      if (typeof window !== 'undefined') {
        localStorage.setItem('upque_demo_company_profile', JSON.stringify(company));
      }
      setSavingCompany(false);
      addToast('Company / Solo Planner billing profile saved!', 'success');
      return;
    }

    try {
      const res = await fetch('/api/agency-settings', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          company_profile: company,
          payment_terms_summary: `${company.default_payment_terms} · Tax ${company.tax_rate}%`,
        }),
      });
      if (!res.ok) {
        addToast('Failed to save business billing profile.', 'error');
        return;
      }
      addToast('Company / Solo Planner billing profile synced to cloud!', 'success');
    } finally {
      setSavingCompany(false);
    }
  };

  const handleAddLedgerEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number.parseFloat(entryForm.amount);
    if (!entryForm.description.trim() || !Number.isFinite(amt) || amt <= 0) {
      addToast('Enter a valid description and amount.', 'warning');
      return;
    }
    setSavingEntry(true);
    const created = await addItem({
      type: entryForm.type,
      category: entryForm.category.trim() || 'General',
      description: entryForm.description.trim(),
      amount: amt,
      date: entryForm.date,
      status: entryForm.status,
      payment_method: entryForm.paymentMethod,
      event_id: entryForm.eventId || null,
    });
    setSavingEntry(false);
    if (created) {
      addToast(`Added ${entryForm.type} entry ($${amt.toLocaleString()})`, 'success');
      setShowAddModal(false);
      setEntryForm({
        type: 'income',
        category: 'Client Retainer',
        description: '',
        amount: '',
        date: new Date().toISOString().slice(0, 10),
        status: 'pending',
        paymentMethod: 'Stripe',
        eventId: '',
      });
    }
  };

  const handleExportCSV = () => {
    const headers = ['Date', 'Type', 'Category', 'Description', 'Event', 'Amount', 'Status', 'Payment Method'];
    const lines = [
      headers.map(csvCell).join(','),
      ...filteredItems.map((it: UILedgerItem) =>
        [
          it.date,
          it.type,
          it.category,
          it.description,
          it.eventId ? eventMap.get(it.eventId) ?? it.eventId : '',
          it.type === 'expense' ? -Math.abs(it.amount) : it.amount,
          it.status,
          it.paymentMethod,
        ]
          .map(csvCell)
          .join(',')
      ),
    ];
    const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `upque-financials-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast(`Exported ${filteredItems.length} ledger rows to CSV.`, 'success');
  };

  return (
    <div className="max-w-7xl mx-auto space-y-4 pb-12">
      <DashboardSectionHeader
        icon={CreditCard}
        iconColor="text-indigo-400"
        title="Financials & Accounting"
        subtitle={`${company.planner_mode === 'solo' ? 'Solo Planner' : 'Company'} Entity: ${company.legal_name} • Net Margin ${marginPct}%`}
        badge={qbo.connected ? 'QuickBooks Connected' : 'QuickBooks Not Linked'}
        actions={
          <>
            <button
              onClick={() => setActiveTab('quickbooks')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
                qbo.connected
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                  : 'bg-emerald-600/20 hover:bg-emerald-600/30 border-emerald-500/35 text-emerald-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              {qbo.connected ? 'QuickBooks Active' : 'Connect QuickBooks'}
            </button>
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0b0b10] hover:bg-white/5 text-zinc-200 border border-white/10 rounded-lg text-xs font-bold transition-all"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              Export CSV
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all shadow-lg shadow-indigo-500/20"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Entry
            </button>
          </>
        }
        tabs={[
          { id: 'overview', label: 'Ledger & Cash Flow', icon: CreditCard, badge: items.length },
          { id: 'quickbooks', label: 'QuickBooks Sign-In & Sync', icon: BookOpen },
          { id: 'company', label: 'Company / Solo Planner Info', icon: company.planner_mode === 'solo' ? User : Building },
          { id: 'profitability', label: 'Event Margins', icon: BarChart3, badge: eventProfitability.length },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {/* Top Entity + QuickBooks Quick Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-7 bg-[#0b0b10] border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center shrink-0">
              {company.planner_mode === 'solo' ? (
                <User className="w-5 h-5 text-indigo-400" />
              ) : (
                <Building className="w-5 h-5 text-indigo-400" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-black text-white">{company.legal_name}</p>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/25 text-indigo-300">
                  {company.planner_mode === 'solo' ? 'Solo Planner' : 'Company / Agency'}
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                {company.billing_email} • Tax ID: {company.ein_tax_id || 'Unset'} • Terms: {company.default_payment_terms} ({company.tax_rate}% tax)
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveTab('company')}
            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-zinc-200 shrink-0"
          >
            Edit Entity Info
          </button>
        </div>

        <div className="lg:col-span-5 bg-[#0b0b10] border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${qbo.connected ? 'bg-emerald-500/15 border-emerald-500/30' : 'bg-zinc-800/60 border-white/10'}`}>
              <BookOpen className={`w-5 h-5 ${qbo.connected ? 'text-emerald-400' : 'text-zinc-400'}`} />
            </div>
            <div>
              <p className="text-sm font-black text-white">
                QuickBooks Online {qbo.connected ? '• Connected' : ''}
              </p>
              <p className="text-xs text-zinc-400">
                {qbo.connected
                  ? `Realm ${qbo.realmId || 'active'} (${qbo.sandbox ? 'Sandbox' : 'Live'})`
                  : '1-click Intuit OAuth sign-in for P&L, invoices & 1099s'}
              </p>
            </div>
          </div>
          <button
            onClick={() => (qbo.connected ? setActiveTab('quickbooks') : void handleQuickBooksOAuthStart())}
            disabled={qboConnecting}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 disabled:opacity-60"
          >
            {qboConnecting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ExternalLink className="w-3.5 h-3.5" />}
            {qbo.connected ? 'Manage Sync' : 'Easy Sign-In'}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl border border-white/10 bg-[#0b0b10]">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            <span>Total Income</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-white mt-1.5">${totalIncome.toLocaleString()}</p>
          <p className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> Client retainers &amp; milestone payments
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-white/10 bg-[#0b0b10]">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            <span>Vendor &amp; Ops Expenses</span>
            <ArrowDownRight className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-2xl font-black text-white mt-1.5">${totalExpenses.toLocaleString()}</p>
          <p className="text-[11px] text-zinc-400 mt-1">
            {items.filter((i) => i.type === 'expense' && i.status !== 'paid').length} unpaid expense bills
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-white/10 bg-[#0b0b10]">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            <span>Net Profit &amp; Margin</span>
            <DollarSign className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-black text-white mt-1.5">
            ${balance.toLocaleString()} <span className="text-sm font-bold text-indigo-400">({marginPct}%)</span>
          </p>
          <p className="text-[11px] text-zinc-400 mt-1">
            {marginPct >= 30 ? 'Healthy agency margin target met' : 'Monitor vendor costs closely'}
          </p>
        </div>
      </div>

      {/* TAB 1: LEDGER */}
      {activeTab === 'overview' && (
        <div className="bg-[#0b0b10] border border-white/10 rounded-2xl overflow-hidden">
          <div className="p-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search invoices, vendors, categories, events…"
                className="w-full bg-black/50 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/50"
              />
            </div>
            <div className="flex items-center gap-1 bg-black/40 border border-white/10 p-1 rounded-xl">
              {(['all', 'income', 'expense'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setFilterType(t)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold capitalize border ${
                    filterType === t
                      ? 'bg-indigo-600/25 border-indigo-400/50 text-white'
                      : 'border-transparent text-zinc-400 hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-zinc-500">Loading financial ledger…</div>
          ) : filteredItems.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-bold text-white">No ledger transactions match your filters</p>
              <button
                onClick={() => setShowAddModal(true)}
                className="px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold"
              >
                + Record First Transaction
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-black/30 text-[10px] font-black uppercase tracking-widest text-zinc-500">
                    <th className="py-2.5 pl-4 pr-3">Description &amp; Category</th>
                    <th className="py-2.5 px-3">Event</th>
                    <th className="py-2.5 px-3">Date / Method</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                    <th className="py-2.5 pl-3 pr-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs">
                  {filteredItems.map((it) => (
                    <tr key={it.id} className="hover:bg-white/[0.025] transition-colors">
                      <td className="py-3 pl-4 pr-3">
                        <p className="font-bold text-white">{it.description}</p>
                        <p className="text-[11px] text-zinc-500">{it.category}</p>
                      </td>
                      <td className="py-3 px-3 text-zinc-300">
                        {it.eventId ? eventMap.get(it.eventId) ?? it.eventId : 'General Ops'}
                      </td>
                      <td className="py-3 px-3 text-zinc-400">
                        {it.date} {it.paymentMethod ? `• ${it.paymentMethod}` : ''}
                      </td>
                      <td className="py-3 px-3">
                        <select
                          value={it.status}
                          onChange={(e) => void updateItem(it.id, { status: e.target.value as LedgerStatus })}
                          className={`px-2 py-1 rounded-lg text-[11px] font-bold border bg-black/40 focus:outline-none ${
                            STATUS_BADGE[it.status] ?? STATUS_BADGE.pending
                          }`}
                        >
                          <option value="paid" className="bg-[#0b0b10] text-emerald-400">Paid</option>
                          <option value="pending" className="bg-[#0b0b10] text-amber-400">Pending</option>
                          <option value="overdue" className="bg-[#0b0b10] text-rose-400">Overdue</option>
                          <option value="cancelled" className="bg-[#0b0b10] text-zinc-400">Cancelled</option>
                        </select>
                      </td>
                      <td className={`py-3 px-3 text-right font-black tabular-nums ${it.type === 'income' ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {it.type === 'income' ? '+' : '-'}${Math.abs(it.amount).toLocaleString()}
                      </td>
                      <td className="py-3 pl-3 pr-4 text-right">
                        <button
                          onClick={() => void removeItem(it.id)}
                          className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10"
                          title="Delete transaction"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: QUICKBOOKS EASY SIGN-IN & ACCOUNTING SYNC */}
      {activeTab === 'quickbooks' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 bg-[#0b0b10] border border-white/10 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                  <BookOpen className="w-4 h-4 text-emerald-400" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-white">QuickBooks Online Accounting</h2>
                  <p className="text-xs text-zinc-400">Automatic ledger, tax, and 1099 payout sync</p>
                </div>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${
                qbo.connected ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-zinc-800 border-white/10 text-zinc-400'
              }`}>
                {qbo.connected ? 'Connected' : 'Not Connected'}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-2 text-xs text-zinc-300">
              <p className="font-bold text-white flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" /> Easy Intuit Sign-In &amp; Sync
              </p>
              <p className="text-zinc-400">
                Sign in with your Intuit QuickBooks account once to automatically post settled Stripe/PayPal deposits, approved client invoices, and contractor 1099 vendor splits under <strong className="text-white">{company.legal_name}</strong>.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => void handleQuickBooksOAuthStart()}
                disabled={qboConnecting}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-500/20"
              >
                {qboConnecting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ExternalLink className="w-3.5 h-3.5" />}
                {qbo.connected ? 'Reconnect Intuit OAuth' : 'Sign in with Intuit QuickBooks'}
              </button>
              <button
                onClick={() => setQboManualOpen((v) => !v)}
                className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-zinc-200"
              >
                {qboManualOpen ? 'Hide Realm Setup' : 'Enter Realm / Sandbox ID'}
              </button>
              {qbo.connected && (
                <button
                  onClick={() => void handleDisconnectQuickBooks()}
                  className="px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-xs font-bold text-rose-300"
                >
                  Disconnect
                </button>
              )}
            </div>

            {qboManualOpen && (
              <form onSubmit={handleQuickBooksManualSave} className="p-4 rounded-xl bg-black/50 border border-white/10 space-y-3">
                <div>
                  <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">QuickBooks Company / Realm ID</label>
                  <input
                    type="text"
                    value={qbo.realmId}
                    onChange={(e) => setQbo((p) => ({ ...p, realmId: e.target.value }))}
                    placeholder="e.g. 93414528190234"
                    className="w-full bg-[#0b0b10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">QuickBooks Legal Entity Name</label>
                  <input
                    type="text"
                    value={qbo.companyName}
                    onChange={(e) => setQbo((p) => ({ ...p, companyName: e.target.value }))}
                    placeholder={company.legal_name}
                    className="w-full bg-[#0b0b10] border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={qbo.sandbox}
                    onChange={(e) => setQbo((p) => ({ ...p, sandbox: e.target.checked }))}
                    className="accent-emerald-500"
                  />
                  Intuit Sandbox Mode
                </label>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
                >
                  Save QuickBooks Connection
                </button>
              </form>
            )}
          </div>

          <div className="lg:col-span-6 bg-[#0b0b10] border border-white/10 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-indigo-400" /> Accounting Sync Controls
            </h3>
            <div className="space-y-2.5">
              <label className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-white/10 cursor-pointer">
                <div>
                  <p className="text-xs font-bold text-white">Client Invoices &amp; Change Orders</p>
                  <p className="text-[11px] text-zinc-500">Sync approved event proposals &amp; day-of change orders</p>
                </div>
                <input type="checkbox" checked={syncInvoices} onChange={(e) => setSyncInvoices(e.target.checked)} className="accent-indigo-500" />
              </label>
              <label className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-white/10 cursor-pointer">
                <div>
                  <p className="text-xs font-bold text-white">Settled Payments (Stripe &amp; PayPal)</p>
                  <p className="text-[11px] text-zinc-500">Post collected deposits &amp; installment payments cleanly</p>
                </div>
                <input type="checkbox" checked={syncPayments} onChange={(e) => setSyncPayments(e.target.checked)} className="accent-indigo-500" />
              </label>
              <label className="flex items-center justify-between p-3 rounded-xl bg-black/40 border border-white/10 cursor-pointer">
                <div>
                  <p className="text-xs font-bold text-white">Vendor Splits &amp; 1099 Bills</p>
                  <p className="text-[11px] text-zinc-500">Push contractor payouts for 1099 year-end closeout</p>
                </div>
                <input type="checkbox" checked={syncVendors} onChange={(e) => setSyncVendors(e.target.checked)} className="accent-indigo-500" />
              </label>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                onClick={() => void handleQuickBooksSync(true)}
                disabled={qboSyncing}
                className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-zinc-200 disabled:opacity-50"
              >
                Dry-Run Preview
              </button>
              <button
                onClick={() => void handleQuickBooksSync(false)}
                disabled={qboSyncing || !qbo.connected}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${qboSyncing ? 'animate-spin' : ''}`} />
                {qboSyncing ? 'Syncing…' : 'Sync Ledger to QuickBooks'}
              </button>
            </div>

            {qbo.lastSyncResult && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  {qbo.lastSyncResult.dryRun ? 'Dry-run ready' : 'Synced'}: {qbo.lastSyncResult.invoices ?? 0} invoices, {qbo.lastSyncResult.payments ?? 0} payments, {qbo.lastSyncResult.vendor_splits ?? 0} vendor bills.
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: COMPANY OR SOLO PLANNER INFO */}
      {activeTab === 'company' && (
        <form onSubmit={handleSaveCompanyProfile} className="bg-[#0b0b10] border border-white/10 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
            <div>
              <h2 className="text-sm font-black text-white">Company &amp; Solo Planner Billing Profile</h2>
              <p className="text-xs text-zinc-400">
                Appears on exported financial statements, client invoices, vendor 1099 logs, and QuickBooks syncs.
              </p>
            </div>
            <div className="flex items-center gap-1 bg-black/50 border border-white/10 p-1 rounded-xl">
              {(['solo', 'company'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setCompany((p) => ({ ...p, planner_mode: mode }))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border ${
                    company.planner_mode === mode
                      ? 'bg-indigo-600/25 border-indigo-400/50 text-white'
                      : 'border-transparent text-zinc-400 hover:text-white'
                  }`}
                >
                  {mode === 'solo' ? <User className="w-3.5 h-3.5" /> : <Building className="w-3.5 h-3.5" />}
                  {mode === 'solo' ? 'Solo Planner' : 'Event Company / Agency'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                {company.planner_mode === 'solo' ? 'Planner / Sole Proprietor Name' : 'Legal Company Name'}
              </label>
              <input
                type="text"
                value={company.legal_name}
                onChange={(e) => setCompany((p) => ({ ...p, legal_name: e.target.value }))}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/50"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">DBA / Client-Facing Brand Name</label>
              <input
                type="text"
                value={company.dba_name}
                onChange={(e) => setCompany((p) => ({ ...p, dba_name: e.target.value }))}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/50"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                {company.planner_mode === 'solo' ? 'EIN or Tax ID (Schedule C)' : 'Corporate EIN / Tax ID'}
              </label>
              <input
                type="text"
                value={company.ein_tax_id}
                onChange={(e) => setCompany((p) => ({ ...p, ein_tax_id: e.target.value }))}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/50"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">Billing &amp; Accounting Email</label>
              <input
                type="email"
                value={company.billing_email}
                onChange={(e) => setCompany((p) => ({ ...p, billing_email: e.target.value }))}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/50"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">Phone Number</label>
              <input
                type="text"
                value={company.phone}
                onChange={(e) => setCompany((p) => ({ ...p, phone: e.target.value }))}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/50"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">Invoice Prefix &amp; Terms</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={company.invoice_prefix}
                  onChange={(e) => setCompany((p) => ({ ...p, invoice_prefix: e.target.value }))}
                  className="w-28 bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
                <select
                  value={company.default_payment_terms}
                  onChange={(e) => setCompany((p) => ({ ...p, default_payment_terms: e.target.value }))}
                  className="flex-1 bg-black/50 border border-white/10 rounded-xl px-2.5 py-2 text-xs text-zinc-200 focus:outline-none"
                >
                  <option value="Due on Receipt">Due on Receipt</option>
                  <option value="Net 7">Net 7</option>
                  <option value="Net 14">Net 14</option>
                  <option value="Net 30">Net 30</option>
                </select>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">Business / Mailing Address</label>
              <input
                type="text"
                value={company.address}
                onChange={(e) => setCompany((p) => ({ ...p, address: e.target.value }))}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/50"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">Default Sales Tax (%)</label>
              <input
                type="number"
                step="0.01"
                min={0}
                max={40}
                value={company.tax_rate}
                onChange={(e) => setCompany((p) => ({ ...p, tax_rate: Number(e.target.value) || 0 }))}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/50"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-white/10">
            <span className="text-[11px] text-zinc-500 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> Saved per tenant in `agency_settings.company_profile`.
            </span>
            <button
              type="submit"
              disabled={savingCompany}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-indigo-500/20"
            >
              <Save className="w-3.5 h-3.5" />
              {savingCompany ? 'Saving…' : 'Save Entity Profile'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: PER-EVENT PROFITABILITY */}
      {activeTab === 'profitability' && (
        <div className="bg-[#0b0b10] border border-white/10 rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-black text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-400" /> Profitability by Event
          </h2>
          {eventProfitability.length === 0 ? (
            <p className="text-xs text-zinc-500 py-8 text-center">Create events or link transactions to view per-event margins.</p>
          ) : (
            <div className="space-y-3">
              {eventProfitability.map((ep) => (
                <div key={ep.id} className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-white">{ep.name}</p>
                      <p className="text-[11px] text-zinc-500">
                        Revenue ${ep.revenue.toLocaleString()} • Expenses ${ep.expenses.toLocaleString()} • Net ${ep.net.toLocaleString()}
                      </p>
                    </div>
                    <span className={`text-sm font-black ${ep.margin >= 30 ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {ep.margin}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${ep.margin >= 30 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                      style={{ width: `${Math.max(4, Math.min(100, ep.margin))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ADD LEDGER ENTRY MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleAddLedgerEntry} className="w-full max-w-md bg-[#0b0b10] border border-white/15 rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <h3 className="text-sm font-black text-white">Record Financial Transaction</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                {(['income', 'expense'] as const).map((tp) => (
                  <button
                    key={tp}
                    type="button"
                    onClick={() => setEntryForm((f) => ({ ...f, type: tp }))}
                    className={`py-2 rounded-xl font-bold capitalize border ${
                      entryForm.type === tp
                        ? tp === 'income'
                          ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                          : 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                        : 'bg-black/40 border-white/10 text-zinc-400'
                    }`}
                  >
                    {tp}
                  </button>
                ))}
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">Description</label>
                <input
                  type="text"
                  required
                  value={entryForm.description}
                  onChange={(e) => setEntryForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="e.g. Booking Retainer 30% or Catering Deposit"
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">Amount ($)</label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={entryForm.amount}
                    onChange={(e) => setEntryForm((f) => ({ ...f, amount: e.target.value }))}
                    placeholder="2500"
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">Category</label>
                  <input
                    type="text"
                    value={entryForm.category}
                    onChange={(e) => setEntryForm((f) => ({ ...f, category: e.target.value }))}
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">Date</label>
                  <input
                    type="date"
                    value={entryForm.date}
                    onChange={(e) => setEntryForm((f) => ({ ...f, date: e.target.value }))}
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-white [color-scheme:dark]"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">Linked Event</label>
                  <select
                    value={entryForm.eventId}
                    onChange={(e) => setEntryForm((f) => ({ ...f, eventId: e.target.value }))}
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-2.5 py-2 text-zinc-200 focus:outline-none"
                  >
                    <option value="">General Operations</option>
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>{ev.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-white/10 bg-black/40 flex justify-end gap-2">
              <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-zinc-300">
                Cancel
              </button>
              <button type="submit" disabled={savingEntry} className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white">
                {savingEntry ? 'Saving…' : 'Save Transaction'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
