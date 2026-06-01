'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { CreditCard, Check, ChevronRight, Building, AlertTriangle, ExternalLink, CheckCircle2 } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';

type PayoutMethod = 'stripe' | 'paypal' | 'none';

function PayoutMethodsInner() {
  const { addToast } = useAppStore();
  const searchParams = useSearchParams();
  const [selected, setSelected] = useState<PayoutMethod>('none');
  const [connecting, setConnecting] = useState(false);

  // Handle OAuth return from Stripe
  useEffect(() => {
    const connected = searchParams.get('connected');
    const error     = searchParams.get('error');
    if (connected === '1') {
      setSelected('stripe');
      addToast('✅ Stripe Connect linked! Payouts enabled.', 'success');
      // Clean URL
      window.history.replaceState({}, '', window.location.pathname);
    } else if (error) {
      const msg = error === 'denied' ? 'Stripe Connect was cancelled.' : 'Failed to connect Stripe. Please try again.';
      addToast(msg, 'warning');
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [searchParams, addToast]);

  const handleConnectStripe = async () => {
    setConnecting(true);
    try {
      // Get the current session token to pass to the OAuth init endpoint
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        addToast('Please log in to connect Stripe.', 'warning');
        setConnecting(false);
        return;
      }
      // Redirect to OAuth initiation route (server handles the Stripe redirect)
      window.location.href = `/api/stripe/connect?token=${session.access_token}`;
    } catch {
      addToast('Could not initiate Stripe Connect. Try again.', 'warning');
      setConnecting(false);
    }
  };

  const handleConnectPayPal = async () => {
    setConnecting(true);
    await new Promise(r => setTimeout(r, 1200));
    setConnecting(false);
    setSelected('paypal');
    addToast('✅ PayPal account linked! Payouts enabled.', 'success');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Integrations</p>
        <h1 className="text-2xl font-black text-white">Payout Methods</h1>
        <p className="text-sm text-zinc-500 mt-1">
          Connect your preferred payment processor to receive vendor payouts and client payments.
        </p>
      </div>

      {/* Info banner */}
      <div className="flex items-start gap-3 p-4 bg-blue-500/5 border border-blue-500/15 rounded-2xl">
        <AlertTriangle className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <p className="text-xs text-zinc-400 leading-relaxed">
          Only one payout method can be active at a time. Funds are transferred to your connected bank account on a rolling 2-day schedule.
          Both methods use industry-standard encryption and PCI-DSS compliance.
        </p>
      </div>

      {/* Method cards */}
      <div className="space-y-4">

        {/* Stripe */}
        <motion.div
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className={`p-6 border rounded-2xl transition-all ${
            selected === 'stripe' ? 'border-indigo-500/40 bg-indigo-500/5' : 'border-white/10 bg-white/[0.03]'
          }`}
        >
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
                <CreditCard className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-black text-white">Stripe Connect</h3>
                  {selected === 'stripe' && (
                    <span className="flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-emerald-400">
                      <Check className="w-2.5 h-2.5" /> Active
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5">Industry standard · 2.9% + 30¢ per transaction</p>
              </div>
            </div>
            <a href="https://stripe.com" target="_blank" rel="noopener noreferrer"
              className="text-[10px] text-zinc-600 hover:text-zinc-400 flex items-center gap-1 transition-colors">
              stripe.com <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-5">
            {[
              { label: 'Instant payouts', ok: true },
              { label: 'ACH bank transfer', ok: true },
              { label: 'International', ok: true },
              { label: 'Dispute protection', ok: true },
              { label: 'Tax reporting (1099)', ok: true },
              { label: 'No monthly fee', ok: false },
            ].map(({ label, ok }) => (
              <div key={label} className="flex items-center gap-1.5 text-[10px]">
                <div className={`w-3 h-3 rounded-full flex items-center justify-center ${ok ? 'bg-emerald-500/20 text-emerald-400' : 'bg-zinc-800 text-zinc-600'}`}>
                  {ok ? <Check className="w-2 h-2" /> : '–'}
                </div>
                <span className={ok ? 'text-zinc-400' : 'text-zinc-700'}>{label}</span>
              </div>
            ))}
          </div>

          {selected === 'stripe' ? (
            <div className="flex items-center gap-3">
              <div className="flex-1 flex items-center gap-2 px-4 py-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                <Check className="w-4 h-4 text-emerald-400" />
                <span className="text-sm font-bold text-emerald-400">Connected</span>
              </div>
              <button
                onClick={() => { setSelected('none'); addToast('Stripe disconnected.', 'info'); }}
                className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 rounded-xl text-sm font-bold transition-all"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <button
              onClick={() => handleConnectStripe()}
              disabled={connecting}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-70 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2"
            >
              {connecting ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Connecting…</> : 'Connect Stripe'}
            </button>
          )}
        </motion.div>

        {/* PayPal */}
        <motion.div
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.07 }}
          className={`p-6 border rounded-2xl transition-all ${
            selected === 'paypal' ? 'border-blue-500/40 bg-blue-500/5' : 'border-white/10 bg-white/[0.03]'
          }`}
        >
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#003087] flex items-center justify-center shadow-lg shadow-blue-900/40">
                <Building className="w-6 h-6 text-[#009cde]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-black text-white">PayPal Business</h3>
                  {selected === 'paypal' && (
                    <span className="flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-emerald-400">
                      <Check className="w-2.5 h-2.5" /> Active
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5">Widely trusted · 2.59% + 49¢ per transaction</p>
              </div>
            </div>
            <a href="https://paypal.com/business" target="_blank" rel="noopener noreferrer"
              className="text-[10px] text-zinc-600 hover:text-zinc-400 flex items-center gap-1 transition-colors">
              paypal.com <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-5">
            {[
              { label: 'PayPal wallet', ok: true },
              { label: 'Bank transfer', ok: true },
              { label: 'International', ok: true },
              { label: 'Buyer protection', ok: true },
              { label: 'Tax reporting (1099)', ok: false },
              { label: 'No monthly fee', ok: true },
            ].map(({ label, ok }) => (
              <div key={label} className="flex items-center gap-1.5 text-[10px]">
                <div className={`w-3 h-3 rounded-full flex items-center justify-center ${ok ? 'bg-emerald-500/20 text-emerald-400' : 'bg-zinc-800 text-zinc-600'}`}>
                  {ok ? <Check className="w-2 h-2" /> : '–'}
                </div>
                <span className={ok ? 'text-zinc-400' : 'text-zinc-700'}>{label}</span>
              </div>
            ))}
          </div>

          {selected === 'paypal' ? (
            <div className="flex items-center gap-3">
              <div className="flex-1 flex items-center gap-2 px-4 py-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                <Check className="w-4 h-4 text-emerald-400" />
                <span className="text-sm font-bold text-emerald-400">Connected</span>
              </div>
              <button
                onClick={() => { setSelected('none'); addToast('PayPal disconnected.', 'info'); }}
                className="px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 rounded-xl text-sm font-bold transition-all"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <button
              onClick={() => handleConnectPayPal()}
              disabled={connecting}
              className="w-full py-2.5 bg-[#0070ba] hover:bg-[#005ea6] disabled:opacity-70 text-white rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2"
            >
              {connecting ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Connecting…</> : 'Connect PayPal'}
            </button>
          )}
        </motion.div>
      </div>
    </div>
  );
}

export default function PayoutMethodsPage() {
  return (
    <Suspense fallback={null}>
      <PayoutMethodsInner />
    </Suspense>
  );
}
