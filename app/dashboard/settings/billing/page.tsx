'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CreditCard, Download, CheckCircle2, Crown, ExternalLink,
  AlertTriangle, Loader2, Zap, RefreshCw, X, ChevronRight,
  ShieldCheck, Building2,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { getSupabase } from '@/lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

interface StripeSubscription {
  id: string;
  status: string;
  planKey: string | null;
  planName: string;
  amount: number;
  interval: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
}

interface StripeInvoice {
  id: string;
  number: string | null;
  date: string;
  amount: number;
  currency: string;
  status: string | null;
  pdf: string | null;
  description: string;
}

interface PaymentMethod {
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
}

interface BillingData {
  subscription: StripeSubscription | null;
  invoices: StripeInvoice[];
  paymentMethod: PaymentMethod | null;
}

// ── Plan definitions (mirror the API) ─────────────────────────────────────────

const PLANS: Array<{
  key: string;
  name: string;
  price: number;
  icon: React.ElementType;
  color: string;
  description: string;
  features: readonly string[];
  popular?: boolean;
}> = [
  {
    key: 'sp1',
    name: 'Single Planner Plan',
    price: 19,
    icon: Zap,
    color: 'emerald',
    description: 'Full platform access for one planner.',
    features: [
      'Full feature access',
      'One mastermind account role seat',
      'Unlimited events',
      'Financial ledger & invoicing',
      'Vendor management suite',
      'Choose your billing date (1st–28th)',
    ],
  },
  {
    key: 'a1',
    name: 'Agency Plan',
    price: 49,
    icon: Building2,
    color: 'indigo',
    description: 'For agencies running events with staff on payroll.',
    features: [
      'Everything in SP1',
      'Up to 100 event staff on payroll',
      'Event Staff Manager & payroll',
      'Day-of execution briefs',
      'Vendor payout splits',
      'Priority support',
    ],
    popular: true,
  },
] as const;

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatCurrency(cents: number, currency = 'usd') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase() }).format(cents / 100);
}

function formatPeriodEnd(iso: string) {
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(iso));
}

const STATUS_STYLES: Record<string, string> = {
  active:    'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  trialing:  'text-blue-400 bg-blue-500/10 border-blue-500/20',
  past_due:  'text-red-400 bg-red-500/10 border-red-500/20',
  canceled:  'text-zinc-400 bg-zinc-500/10 border-zinc-500/20',
  paid:      'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  open:      'text-amber-400 bg-amber-500/10 border-amber-500/20',
  void:      'text-zinc-500 bg-zinc-500/10 border-zinc-500/20',
  uncollectible: 'text-red-400 bg-red-500/10 border-red-500/20',
};

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function BillingPage() {
  const { addToast } = useAppStore();
  const [data, setData] = useState<BillingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [noAccount, setNoAccount] = useState(false);

  const fetchBilling = useCallback(async () => {
    setLoading(true);
    try {
      const { data: { session } } = await getSupabase().auth.getSession();
      if (!session) { setNoAccount(true); setLoading(false); return; }

      const res = await fetch('/api/billing', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData(await res.json());
    } catch (err) {
      console.error(err);
      addToast('Could not load billing info.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void fetchBilling();
    });
    return () => { cancelled = true; };
  }, [fetchBilling]);

  const callBilling = async (body: object, label: string) => {
    setActionLoading(label);
    try {
      const { data: { session } } = await getSupabase().auth.getSession();
      if (!session) { addToast('Please sign in first.', 'error'); return; }
      const res = await fetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (json.url) {
        window.location.href = json.url;
        return;
      }
      if (json.success) {
        addToast('Subscription updated successfully.', 'success');
        fetchBilling();
      } else {
        addToast(json.error ?? 'Something went wrong.', 'error');
      }
    } catch {
      addToast('Network error. Please try again.', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const sub = data?.subscription;
  const currentPlanKey = sub?.planKey ?? null;

  // ── Unauthenticated state ──────────────────────────────────────────────────
  if (!loading && noAccount) {
    return (
      <div className="max-w-4xl mx-auto py-20 text-center">
        <Crown className="w-10 h-10 text-indigo-400 mx-auto mb-4" />
        <h2 className="text-xl font-black text-white mb-2">Sign in to manage billing</h2>
        <p className="text-zinc-500 text-sm mb-6">Your subscription and invoices will appear here after signing in.</p>
        <a href="/login" className="inline-flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all">
          Sign In
        </a>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">Billing & Subscription</h1>
          <p className="text-sm text-zinc-500 mt-1">Manage your plan, payment method, and invoices.</p>
        </div>
        <button onClick={fetchBilling} disabled={loading} className="p-2 text-zinc-500 hover:text-zinc-300 transition-colors">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* ── Loading skeleton ─────────────────────────────────────────────── */}
      {loading && (
        <div className="space-y-4">
          {[200, 120, 80].map(h => (
            <div key={h} className="rounded-2xl border border-white/5 bg-white/3 animate-pulse" style={{ height: h }} />
          ))}
        </div>
      )}

      {!loading && (
        <>
          {/* ── Current Plan Banner ───────────────────────────────────────── */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className={`p-6 rounded-2xl border relative overflow-hidden ${
              sub?.status === 'active' ? 'border-indigo-500/30 bg-indigo-500/5' :
              sub?.status === 'past_due' ? 'border-red-500/30 bg-red-500/5' :
              'border-white/10 bg-white/3'
            }`}>
            <div className="absolute -top-12 -right-12 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Crown className="w-4 h-4 text-indigo-400" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">Current Plan</span>
                </div>
                <h2 className="text-2xl font-black text-white">{sub ? sub.planName : 'No Active Plan'}</h2>
                {sub ? (
                  <p className="text-zinc-400 text-sm mt-1">
                    {formatCurrency(sub.amount)} / {sub.interval}
                    {sub.cancelAtPeriodEnd
                      ? <span className="ml-2 text-amber-400 font-semibold">· Cancels {formatPeriodEnd(sub.currentPeriodEnd)}</span>
                      : <span className="ml-2">· Renews {formatPeriodEnd(sub.currentPeriodEnd)}</span>
                    }
                  </p>
                ) : (
                  <p className="text-zinc-500 text-sm mt-1">Choose a plan below to get started.</p>
                )}
                <div className="flex items-center gap-2 mt-3">
                  {sub ? (
                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${STATUS_STYLES[sub.status] ?? STATUS_STYLES['active']}`}>
                      {sub.cancelAtPeriodEnd ? 'Canceling' : sub.status}
                    </span>
                  ) : (
                    <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded border text-zinc-400 bg-zinc-500/10 border-zinc-500/20">Inactive</span>
                  )}
                  <span className="flex items-center gap-1 text-[10px] text-zinc-500">
                    <ShieldCheck className="w-3 h-3" /> Secured by Stripe
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-2 shrink-0">
                {sub && (
                  <button
                    onClick={() => callBilling({ action: 'portal' }, 'portal')}
                    disabled={!!actionLoading}
                    className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all disabled:opacity-50"
                  >
                    {actionLoading === 'portal' ? <Loader2 className="w-4 h-4 animate-spin" /> : <ExternalLink className="w-4 h-4" />}
                    Manage Plan
                  </button>
                )}
                {sub && !sub.cancelAtPeriodEnd && (
                  <button
                    onClick={() => setConfirmCancel(true)}
                    className="flex items-center gap-2 px-4 py-2.5 bg-white/5 hover:bg-red-500/10 text-zinc-400 hover:text-red-400 rounded-xl text-sm font-medium transition-all border border-white/10 hover:border-red-500/20"
                  >
                    Cancel Subscription
                  </button>
                )}
                {sub?.cancelAtPeriodEnd && (
                  <button
                    onClick={() => callBilling({ action: 'resume' }, 'resume')}
                    disabled={!!actionLoading}
                    className="flex items-center gap-2 px-4 py-2.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded-xl text-sm font-bold transition-all disabled:opacity-50"
                  >
                    {actionLoading === 'resume' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                    Resume Subscription
                  </button>
                )}
              </div>
            </div>
          </motion.div>

          {/* ── Past-due alert ───────────────────────────────────────────────── */}
          {sub?.status === 'past_due' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-semibold">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>Your last payment failed. Please update your payment method to avoid service interruption.</span>
              <button onClick={() => callBilling({ action: 'portal' }, 'portal-alert')}
                className="ml-auto flex items-center gap-1 px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 rounded-lg text-xs font-bold transition-all whitespace-nowrap">
                Fix Now <ChevronRight className="w-3 h-3" />
              </button>
            </motion.div>
          )}

          {/* ── Plan Cards ───────────────────────────────────────────────────── */}
          <div>
            <h2 className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-4">
              {sub ? 'Change Plan' : 'Choose a Plan'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
              {PLANS.map((plan, i) => {
                const isCurrent = currentPlanKey === plan.key;
                const isUpgrade = sub ? plan.price > (sub.amount / 100) : true;
                const Icon = plan.icon;
                return (
                  <motion.div key={plan.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                    className={`relative p-5 rounded-2xl border transition-all ${
                      isCurrent ? 'border-indigo-500/40 bg-indigo-500/8' :
                      plan.popular ? 'border-indigo-500/20 bg-white/3 hover:border-indigo-500/40' :
                      'border-white/10 bg-white/3 hover:border-white/20'
                    }`}>
                    {plan.popular && !isCurrent && (
                      <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[9px] font-black uppercase tracking-widest px-3 py-0.5 bg-indigo-500 text-white rounded-full">
                        Most Popular
                      </span>
                    )}
                    {isCurrent && (
                      <span className="inline-block text-[9px] font-black uppercase tracking-widest px-2 py-0.5 bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 rounded mb-3">
                        Current Plan
                      </span>
                    )}
                    <div className={`w-9 h-9 rounded-xl bg-${plan.color}-500/10 border border-${plan.color}-500/20 flex items-center justify-center mb-3`}>
                      <Icon className={`w-4 h-4 text-${plan.color}-400`} />
                    </div>
                    <h3 className="text-base font-black text-white">{plan.name}</h3>
                    <p className="text-xs text-zinc-500 mt-0.5 mb-3">{plan.description}</p>
                    <p className="text-2xl font-black text-white">${plan.price}<span className="text-sm text-zinc-500 font-normal">/mo</span></p>
                    <ul className="mt-4 space-y-2 mb-5">
                      {plan.features.map(f => (
                        <li key={f} className="flex items-start gap-2 text-xs text-zinc-400">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />{f}
                        </li>
                      ))}
                    </ul>
                    {!isCurrent && (
                      <button
                        onClick={() => callBilling({ action: 'checkout', planKey: plan.key }, `checkout-${plan.key}`)}
                        disabled={!!actionLoading}
                        className={`w-full py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 disabled:opacity-50 ${
                          plan.popular
                            ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
                            : 'bg-white/5 hover:bg-white/10 text-white border border-white/10'
                        }`}
                      >
                        {actionLoading === `checkout-${plan.key}` ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : null}
                        {isUpgrade ? '⬆ Upgrade' : '⬇ Downgrade'}
                      </button>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* ── Payment Method ───────────────────────────────────────────────── */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-black text-zinc-500 uppercase tracking-widest">Payment Method</h2>
              {sub && (
                <button
                  onClick={() => callBilling({ action: 'portal' }, 'portal-pm')}
                  disabled={!!actionLoading}
                  className="text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors disabled:opacity-50"
                >
                  Update
                </button>
              )}
            </div>
            <div className="p-5 rounded-xl border border-white/10 bg-white/3 flex items-center justify-between">
              {data?.paymentMethod ? (
                <div className="flex items-center gap-4">
                  <div className="w-14 h-9 bg-gradient-to-br from-zinc-700 to-zinc-800 rounded-lg flex items-center justify-center border border-white/10">
                    <CreditCard className="w-5 h-5 text-zinc-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white capitalize">
                      {data.paymentMethod.brand} •••• {data.paymentMethod.last4}
                    </p>
                    <p className="text-xs text-zinc-500">
                      Expires {data.paymentMethod.expMonth}/{data.paymentMethod.expYear} · Default
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-4">
                  <div className="w-14 h-9 bg-white/5 rounded-lg flex items-center justify-center border border-white/10">
                    <CreditCard className="w-5 h-5 text-zinc-600" />
                  </div>
                  <p className="text-sm text-zinc-500">{sub ? 'No payment method on file' : 'Subscribe to add a payment method'}</p>
                </div>
              )}
            </div>
          </div>

          {/* ── Invoice History ──────────────────────────────────────────────── */}
          <div>
            <h2 className="text-xs font-black text-zinc-500 uppercase tracking-widest mb-4">Invoice History</h2>
            {data?.invoices && data.invoices.length > 0 ? (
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
                    {data.invoices.map(inv => (
                      <tr key={inv.id} className="border-t border-white/5 hover:bg-white/3 transition-colors">
                        <td className="px-4 py-3 text-xs text-zinc-400">{inv.date}</td>
                        <td className="px-4 py-3 text-xs text-white font-medium">{inv.description}</td>
                        <td className="px-4 py-3 text-xs text-zinc-300">{formatCurrency(inv.amount, inv.currency)}</td>
                        <td className="px-4 py-3">
                          <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${STATUS_STYLES[inv.status ?? 'paid'] ?? ''}`}>
                            {inv.status ?? 'paid'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {inv.pdf ? (
                            <a href={inv.pdf} target="_blank" rel="noopener noreferrer"
                              className="flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-300 transition-colors">
                              <Download className="w-3 h-3" /> PDF
                            </a>
                          ) : (
                            <span className="text-xs text-zinc-600">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 rounded-xl border border-white/10 bg-white/3 text-center">
                <p className="text-sm text-zinc-500">No invoices yet. They&apos;ll appear here once you subscribe.</p>
              </div>
            )}
          </div>
        </>
      )}

      {/* ── Cancel Confirm Modal ──────────────────────────────────────────────── */}
      <AnimatePresence>
        {confirmCancel && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={() => setConfirmCancel(false)}>
            <motion.div initial={{ scale: 0.95, y: 8 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 8 }}
              className="bg-[#111] border border-white/10 rounded-2xl p-6 max-w-sm w-full shadow-2xl"
              onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-black text-white">Cancel Subscription?</h3>
                <button onClick={() => setConfirmCancel(false)} className="text-zinc-500 hover:text-zinc-300">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-zinc-400 mb-1">
                Your plan will remain active until <span className="text-white font-bold">
                  {sub?.currentPeriodEnd ? formatPeriodEnd(sub.currentPeriodEnd) : 'the end of your billing period'}
                </span>.
              </p>
              <p className="text-xs text-zinc-600 mb-6">You can reactivate at any time before then.</p>
              <div className="flex gap-2">
                <button
                  onClick={() => { callBilling({ action: 'cancel' }, 'cancel'); setConfirmCancel(false); }}
                  disabled={!!actionLoading}
                  className="flex-1 py-2.5 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-400 rounded-xl text-sm font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {actionLoading === 'cancel' ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  Yes, Cancel
                </button>
                <button onClick={() => setConfirmCancel(false)}
                  className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10 rounded-xl text-sm font-medium transition-all">
                  Keep Plan
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
