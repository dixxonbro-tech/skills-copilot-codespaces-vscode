'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Calendar,
  CreditCard,
  Mail,
  MessageSquare,
  Zap,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  X,
  Save,
  BookOpen,
  DollarSign,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { isDemoModeClient } from '@/lib/demo-data';
import { useAppStore } from '@/lib/store';

type IntegrationId =
  | 'google_calendar'
  | 'microsoft_calendar'
  | 'apple_calendar'
  | 'quickbooks'
  | 'stripe'
  | 'paypal'
  | 'mailchimp'
  | 'twilio'
  | 'zapier'
  | 'email';

interface IntegrationItem {
  id: IntegrationId;
  name: string;
  category: 'Accounting' | 'Calendars' | 'Payments' | 'Messaging & CRM';
  description: string;
  icon: React.ElementType;
  accent: string;
  dashboardHref: string;
  configKind: 'oauth_qbo' | 'calendar' | 'paypal' | 'mailchimp' | 'twilio' | 'zapier' | 'route';
}

const INTEGRATIONS: IntegrationItem[] = [
  {
    id: 'quickbooks',
    name: 'QuickBooks Online',
    category: 'Accounting',
    description: 'Easy sign-in OAuth sync for invoices, deposits, tax rates, and 1099 vendor payouts.',
    icon: BookOpen,
    accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
    dashboardHref: '/dashboard/financials?tab=quickbooks',
    configKind: 'oauth_qbo',
  },
  {
    id: 'google_calendar',
    name: 'Google Calendar',
    category: 'Calendars',
    description: 'Two-way, custom one-way (push/pull), or one-time snapshot sync for events & holds.',
    icon: Calendar,
    accent: 'text-rose-400 bg-rose-500/10 border-rose-500/25',
    dashboardHref: '/dashboard/settings/calendar-sync',
    configKind: 'calendar',
  },
  {
    id: 'microsoft_calendar',
    name: 'Microsoft 365 / Outlook',
    category: 'Calendars',
    description: 'Microsoft Graph sync with two-way, one-way, and one-time snapshot scheduling.',
    icon: Calendar,
    accent: 'text-sky-400 bg-sky-500/10 border-sky-500/25',
    dashboardHref: '/dashboard/settings/calendar-sync',
    configKind: 'calendar',
  },
  {
    id: 'apple_calendar',
    name: 'Apple Calendar (iCloud)',
    category: 'Calendars',
    description: 'iCloud CalDAV & private revocable .ics subscription feeds with one-time export.',
    icon: Calendar,
    accent: 'text-zinc-200 bg-white/10 border-white/20',
    dashboardHref: '/dashboard/settings/calendar-sync',
    configKind: 'calendar',
  },
  {
    id: 'stripe',
    name: 'Stripe & Connect Payouts',
    category: 'Payments',
    description: 'Collect client retainers via ACH/card and dispatch instant vendor payouts.',
    icon: CreditCard,
    accent: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/25',
    dashboardHref: '/dashboard/settings/stripe',
    configKind: 'route',
  },
  {
    id: 'paypal',
    name: 'PayPal Checkout',
    category: 'Payments',
    description: 'Offer PayPal installments and deposits in parallel with Stripe checkout links.',
    icon: DollarSign,
    accent: 'text-blue-400 bg-blue-500/10 border-blue-500/25',
    dashboardHref: '/dashboard/payments',
    configKind: 'paypal',
  },
  {
    id: 'mailchimp',
    name: 'Mailchimp CRM',
    category: 'Messaging & CRM',
    description: 'Auto-tag leads and post-event clients across rebooking & review nurture lists.',
    icon: Mail,
    accent: 'text-amber-400 bg-amber-500/10 border-amber-500/25',
    dashboardHref: '/dashboard/crm',
    configKind: 'mailchimp',
  },
  {
    id: 'twilio',
    name: 'Twilio SMS Dispatch',
    category: 'Messaging & CRM',
    description: 'Automated T-72h crew shift checks and live ROS show-day delay alerts.',
    icon: MessageSquare,
    accent: 'text-rose-400 bg-rose-500/10 border-rose-500/25',
    dashboardHref: '/dashboard/settings/sync',
    configKind: 'twilio',
  },
  {
    id: 'zapier',
    name: 'Zapier & Webhooks',
    category: 'Messaging & CRM',
    description: 'Stream real-time booking, contract signed, and payment webhooks to 6,000+ apps.',
    icon: Zap,
    accent: 'text-orange-400 bg-orange-500/10 border-orange-500/25',
    dashboardHref: '/dashboard/settings/webhooks',
    configKind: 'zapier',
  },
  {
    id: 'email',
    name: 'Resend / Custom Domain Email',
    category: 'Messaging & CRM',
    description: 'Send white-labeled client portal invites, contracts, and installment receipts.',
    icon: ShieldCheck,
    accent: 'text-purple-400 bg-purple-500/10 border-purple-500/25',
    dashboardHref: '/dashboard/settings/email',
    configKind: 'route',
  },
];

export default function IntegrationsDirectory() {
  const router = useRouter();
  const { addToast } = useAppStore();
  const [signedIn, setSignedIn] = useState(false);
  const [connectedMap, setConnectedMap] = useState<Record<string, boolean>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<IntegrationItem | null>(null);

  // Modal fields
  const [fieldA, setFieldA] = useState('');
  const [fieldB, setFieldB] = useState('');
  const [sandboxFlag, setSandboxFlag] = useState(true);

  const loadStatuses = useCallback(async () => {
    const isDemo = isDemoModeClient();
    const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
    if (isDemo || !session?.access_token) {
      setSignedIn(isDemo);
      if (typeof window !== 'undefined') {
        try {
          const saved = localStorage.getItem('upque_demo_integrations');
          if (saved) setConnectedMap(JSON.parse(saved) as Record<string, boolean>);
        } catch { /* ignore */ }
      }
      return;
    }

    setSignedIn(true);
    try {
      const res = await fetch('/api/agency-settings', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      const integ = (data.settings?.integrations ?? {}) as Record<string, { enabled?: boolean; connected?: boolean }>;
      const nextMap: Record<string, boolean> = {};
      for (const [k, v] of Object.entries(integ)) {
        nextMap[k] = Boolean(v?.enabled || v?.connected);
      }
      setConnectedMap(nextMap);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      if (active) await loadStatuses();
    })();
    return () => { active = false; };
  }, [loadStatuses]);

  const markDemoConnected = (id: string, val: boolean) => {
    setConnectedMap((prev) => {
      const next = { ...prev, [id]: val };
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('upque_demo_integrations', JSON.stringify(next));
        } catch { /* ignore */ }
      }
      return next;
    });
  };

  const handleConnectClick = async (item: IntegrationItem) => {
    if (item.configKind === 'route' || item.configKind === 'calendar') {
      router.push(signedIn ? item.dashboardHref : `/login?next=${encodeURIComponent(item.dashboardHref)}`);
      return;
    }

    if (!signedIn) {
      router.push(`/login?next=${encodeURIComponent(item.dashboardHref)}`);
      return;
    }

    if (item.configKind === 'oauth_qbo') {
      setBusyId(item.id);
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token && !isDemoModeClient()) {
          const res = await fetch('/api/integrations/quickbooks/oauth', {
            headers: { Authorization: `Bearer ${session.access_token}` },
          });
          const data = await res.json();
          if (res.ok && data.authUrl) {
            window.location.assign(data.authUrl);
            return;
          }
        }
      } catch { /* fall through to guided connect modal */ } finally {
        setBusyId(null);
      }
    }

    setFieldA('');
    setFieldB('');
    setSandboxFlag(true);
    setActiveModal(item);
  };

  const handleSaveIntegrationModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModal) return;
    setBusyId(activeModal.id);

    const payloadByKind: Record<string, Record<string, unknown>> = {
      oauth_qbo: {
        quickbooks: { enabled: true, realm_id: fieldA.trim() || 'sandbox-realm', company_name: fieldB.trim() || 'upQue Company', sandbox: sandboxFlag },
      },
      paypal: {
        paypal: { enabled: true, client_id: fieldA.trim() || 'paypal-live-client', webhook_id: fieldB.trim(), sandbox: sandboxFlag },
      },
      mailchimp: {
        mailchimp: { enabled: true, audience_id: fieldA.trim() || 'aud-default', server_prefix: fieldB.trim() || 'us1' },
      },
      twilio: {
        twilio: { enabled: true, phone_number: fieldA.trim() || '+15550199999', account_sid_ref: fieldB.trim() || 'TWILIO_SID' },
      },
      zapier: {
        zapier: { enabled: true, webhook_url: fieldA.trim() || 'https://hooks.zapier.com/hooks/catch/demo' },
      },
    };

    const integrationsPatch = payloadByKind[activeModal.configKind] ?? {};
    const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));

    if (isDemoModeClient() || !session?.access_token) {
      markDemoConnected(activeModal.id, true);
      addToast(`${activeModal.name} connected in Demo Sandbox!`, 'success');
      setBusyId(null);
      setActiveModal(null);
      return;
    }

    try {
      const res = await fetch('/api/agency-settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ integrations: integrationsPatch }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        addToast(err.error || 'Could not save integration.', 'error');
        return;
      }
      setConnectedMap((prev) => ({ ...prev, [activeModal.id]: true }));
      addToast(`${activeModal.name} connected and saved!`, 'success');
      setActiveModal(null);
    } catch {
      addToast('Network error connecting integration.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#060609] text-zinc-200 px-4 sm:px-6 py-10">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Link href="/" className="text-xs font-bold text-zinc-400 hover:text-white transition-colors">
                ← Home
              </Link>
              <span className="text-zinc-600">/</span>
              <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">
                Connected Ecosystem
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              upQue Integrations
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">
              Connect accounting, two-way calendars, payment rails, and automated client/staff messaging directly to your workspace.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={signedIn ? '/dashboard/settings/sync' : '/login?next=/dashboard/settings/sync'}
              className="px-3.5 py-2 rounded-xl bg-[#0b0b10] hover:bg-white/5 border border-white/10 text-xs font-bold text-zinc-200 flex items-center gap-1.5"
            >
              Open Workspace Sync <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Integration Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {INTEGRATIONS.map((item) => {
            const Icon = item.icon;
            const isConnected = Boolean(connectedMap[item.id]);
            const isBusy = busyId === item.id;

            return (
              <div
                key={item.id}
                className="bg-[#0b0b10] border border-white/10 rounded-2xl p-4 flex flex-col justify-between gap-4 hover:border-white/20 transition-all"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${item.accent}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/5 text-zinc-400 border border-white/10">
                        {item.category}
                      </span>
                      {isConnected && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Connected
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <h2 className="text-sm font-black text-white">{item.name}</h2>
                    <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{item.description}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/5">
                  <Link
                    href={signedIn ? item.dashboardHref : `/login?next=${encodeURIComponent(item.dashboardHref)}`}
                    className="text-[11px] font-bold text-zinc-400 hover:text-white transition-colors"
                  >
                    Open in Dashboard →
                  </Link>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleConnectClick(item)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all disabled:opacity-60 ${
                      isConnected
                        ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-200'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
                    }`}
                  >
                    {isBusy ? (
                      <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Connecting…</>
                    ) : isConnected ? (
                      <>Configure <ArrowRight className="w-3 h-3" /></>
                    ) : (
                      <>Connect <ArrowRight className="w-3 h-3" /></>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Connect Modal for QuickBooks / PayPal / Mailchimp / Twilio / Zapier */}
      {activeModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveIntegrationModal}
            className="w-full max-w-md bg-[#0b0b10] border border-white/15 rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className={`w-8 h-8 rounded-lg border flex items-center justify-center ${activeModal.accent}`}>
                  <activeModal.icon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white">Connect {activeModal.name}</h3>
                  <p className="text-[11px] text-zinc-400">Saved per workspace to agency_settings</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5">
              <div>
                <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                  {activeModal.configKind === 'oauth_qbo'
                    ? 'QuickBooks Company / Realm ID'
                    : activeModal.configKind === 'paypal'
                    ? 'PayPal Client ID'
                    : activeModal.configKind === 'mailchimp'
                    ? 'Mailchimp Audience ID'
                    : activeModal.configKind === 'twilio'
                    ? 'Twilio Sender Phone Number'
                    : 'Webhook / Catch Hook URL'}
                </label>
                <input
                  type="text"
                  value={fieldA}
                  onChange={(e) => setFieldA(e.target.value)}
                  placeholder={
                    activeModal.configKind === 'zapier'
                      ? 'https://hooks.zapier.com/hooks/catch/...'
                      : activeModal.configKind === 'twilio'
                      ? '+1 (555) 234-5678'
                      : 'Enter identifier…'
                  }
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/50"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                  {activeModal.configKind === 'oauth_qbo'
                    ? 'Accounting Entity Name'
                    : activeModal.configKind === 'paypal'
                    ? 'Webhook ID (Optional)'
                    : activeModal.configKind === 'mailchimp'
                    ? 'Server Prefix (e.g. us12)'
                    : activeModal.configKind === 'twilio'
                    ? 'Account SID Env Key Reference'
                    : 'Verification Header / Secret Label'}
                </label>
                <input
                  type="text"
                  value={fieldB}
                  onChange={(e) => setFieldB(e.target.value)}
                  placeholder="Optional label or prefix…"
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/50"
                />
              </div>

              {(activeModal.configKind === 'oauth_qbo' || activeModal.configKind === 'paypal') && (
                <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={sandboxFlag}
                    onChange={(e) => setSandboxFlag(e.target.checked)}
                    className="accent-indigo-500"
                  />
                  Use Sandbox / Testing Environment
                </label>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-white/10 bg-black/40 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === activeModal.id}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> Save &amp; Connect
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
