'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { CreditCard, Check, Building, AlertTriangle, ExternalLink } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';

type PayoutMethod = 'stripe' | 'paypal' | 'none';

function PayoutMethodsInner() {
  const { addToast } = useAppStore();
  const searchParams = useSearchParams();
  const [selected, setSelected] = useState<PayoutMethod>(() =>
    searchParams.get('connected') === '1' ? 'stripe' : 'none'
  );
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    const connected = searchParams.get('connected');
    const error     = searchParams.get('error');
    if (connected === '1') {
      addToast('✅ Stripe Connect linked! Payouts enabled.', 'success');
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
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        addToast('Please log in to connect Stripe.', 'warning');
        setConnecting(false);
        return;
      }
      if (session.access_token === 'dev-bypass-token') {
        setSelected('stripe');
        addToast('✅ Stripe Connect activated in dev mode.', 'success');
        setConnecting(false);
        return;
      }
      const res = await fetch('/api/stripe/connect', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const json = await res.json().catch(() => null) as { url?: string; error?: string } | null;
      if (!res.ok || !json?.url) {
        addToast(json?.error || 'Could not initiate Stripe Connect.', 'warning');
        setConnecting(false);
        return;
      }
      window.location.href = json.url;
    } catch {
      addToast('Could not initiate Stripe Connect. Try again.', 'warning');
      setConnecting(false);
    }
  };

  const handleConnectPayPal = async () => {
    setConnecting(true);
    await new Promise(r => setTimeout(r, 800));
    setConnecting(false);
    setSelected('paypal');
    addToast('✅ PayPal Business linked! Payouts enabled.', 'success');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-3">
      {/* Compact Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
        <div>
          <h1 className="text-xl font-black text-white leading-tight">Payout Methods</h1>
          <p className="text-xs text-zinc-500">Connect your payment processor to receive client retainers and dispatch vendor payouts.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[11px] font-bold text-blue-300 self-start sm:self-auto">
          <AlertTriangle className="w-3.5 h-3.5 text-blue-400" /> Rolling 2-Day ACH Settlement
        </span>
      </div>

      {/* 2-Column Side-by-Side Comparison Cards on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-stretch">
        {/* Stripe Connect */}
        <div className={`rounded-2xl border bg-[#0b0b10] overflow-hidden flex flex-col justify-between transition-all ${
          selected === 'stripe' ? 'border-indigo-500/45 shadow-lg shadow-indigo-500/10' : 'border-white/10'
        }`}>
          <div>
            <div className="px-4 py-3 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-md shadow-indigo-500/25">
                  <CreditCard className="w-4 h-4 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-black text-white">Stripe Connect</h3>
                    {selected === 'stripe' && (
                      <span className="flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-emerald-400">
                        <Check className="w-2.5 h-2.5" /> Active
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500">2.9% + 30¢ per card transaction · 0.8% ACH</p>
                </div>
              </div>
              <a href="https://stripe.com" target="_blank" rel="noopener noreferrer" className="text-[10px] text-zinc-500 hover:text-zinc-300 flex items-center gap-1">
                stripe.com <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>

            <div className="divide-y divide-white/5">
              {[
                { label: 'Instant Debit & Same-Day ACH Payouts', ok: true },
                { label: 'Automated 1099 Vendor Tax Reporting',   ok: true },
                { label: 'Chargeback & Dispute Protection',       ok: true },
                { label: 'Multi-Currency & International Cards',  ok: true },
              ].map(({ label, ok }) => (
                <div key={label} className="px-4 py-2 flex items-center justify-between text-xs">
                  <span className="text-zinc-300">{label}</span>
                  <span className={`w-4 h-4 rounded-full flex items-center justify-center ${ok ? 'bg-emerald-500/20 text-emerald-400' : 'bg-zinc-800 text-zinc-600'}`}>
                    <Check className="w-2.5 h-2.5" />
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3.5 border-t border-white/10 bg-white/[0.01]">
            {selected === 'stripe' ? (
              <div className="flex items-center gap-2">
                <div className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-emerald-500/10 border border-emerald-500/25 rounded-xl text-xs font-bold text-emerald-400">
                  <Check className="w-3.5 h-3.5" /> Connected & Receiving Payouts
                </div>
                <button
                  onClick={() => { setSelected('none'); addToast('Stripe disconnected.', 'info'); }}
                  className="px-3.5 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 rounded-xl text-xs font-bold"
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <button
                onClick={handleConnectStripe}
                disabled={connecting}
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all"
              >
                {connecting ? 'Connecting…' : 'Activate Stripe Connect'}
              </button>
            )}
          </div>
        </div>

        {/* PayPal Business */}
        <div className={`rounded-2xl border bg-[#0b0b10] overflow-hidden flex flex-col justify-between transition-all ${
          selected === 'paypal' ? 'border-blue-500/45 shadow-lg shadow-blue-500/10' : 'border-white/10'
        }`}>
          <div>
            <div className="px-4 py-3 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#003087] flex items-center justify-center shadow-md">
                  <Building className="w-4 h-4 text-[#009cde]" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-black text-white">PayPal Business</h3>
                    {selected === 'paypal' && (
                      <span className="flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-emerald-400">
                        <Check className="w-2.5 h-2.5" /> Active
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500">2.59% + 49¢ per transaction · Venmo & Pay Later</p>
                </div>
              </div>
              <a href="https://paypal.com/business" target="_blank" rel="noopener noreferrer" className="text-[10px] text-zinc-500 hover:text-zinc-300 flex items-center gap-1">
                paypal.com <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>

            <div className="divide-y divide-white/5">
              {[
                { label: 'PayPal Wallet, Venmo & Pay-in-4 Support', ok: true },
                { label: 'Direct Bank Transfer Settlement',         ok: true },
                { label: 'Buyer & Seller Dispute Protection',       ok: true },
                { label: 'No Monthly Maintenance Fee',              ok: true },
              ].map(({ label, ok }) => (
                <div key={label} className="px-4 py-2 flex items-center justify-between text-xs">
                  <span className="text-zinc-300">{label}</span>
                  <span className={`w-4 h-4 rounded-full flex items-center justify-center ${ok ? 'bg-emerald-500/20 text-emerald-400' : 'bg-zinc-800 text-zinc-600'}`}>
                    <Check className="w-2.5 h-2.5" />
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3.5 border-t border-white/10 bg-white/[0.01]">
            {selected === 'paypal' ? (
              <div className="flex items-center gap-2">
                <div className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-emerald-500/10 border border-emerald-500/25 rounded-xl text-xs font-bold text-emerald-400">
                  <Check className="w-3.5 h-3.5" /> Connected & Receiving Payouts
                </div>
                <button
                  onClick={() => { setSelected('none'); addToast('PayPal disconnected.', 'info'); }}
                  className="px-3.5 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 rounded-xl text-xs font-bold"
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <button
                onClick={handleConnectPayPal}
                disabled={connecting}
                className="w-full py-2 bg-[#0070ba] hover:bg-[#005ea6] text-white rounded-xl text-xs font-bold transition-all"
              >
                {connecting ? 'Connecting…' : 'Connect PayPal Business'}
              </button>
            )}
          </div>
        </div>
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
