'use client';

import { useState, useEffect, useCallback } from 'react';
import { Calendar, RefreshCw, Plus, Trash2, AlertTriangle, Settings2, ArrowLeftRight, ArrowRight, ArrowLeft, Zap } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { isDemoModeClient } from '@/lib/demo-data';
import CalendarSyncModal, { type CalendarProviderId, type ProviderSyncState } from '@/components/calendar/CalendarSyncModal';

const DEFAULT_STATES: Record<CalendarProviderId, ProviderSyncState> = {
  google: {
    provider: 'google',
    enabled: true,
    syncMode: 'two_way',
    calendarId: 'primary',
    accountLabel: 'coordinator@gmail.com',
    includeTentative: true,
    conflictBlocking: true,
    lastSyncedAt: '2 mins ago',
  },
  microsoft: {
    provider: 'microsoft',
    enabled: false,
    syncMode: 'one_way_push',
    calendarId: 'Calendar',
    accountLabel: 'ops@agency.onmicrosoft.com',
    includeTentative: false,
    conflictBlocking: true,
    lastSyncedAt: null,
  },
  apple: {
    provider: 'apple',
    enabled: false,
    syncMode: 'one_time',
    calendarId: 'Events',
    accountLabel: 'planner@icloud.com',
    appleId: '',
    caldavUrl: '',
    includeTentative: true,
    conflictBlocking: true,
    lastSyncedAt: null,
  },
};

const PROVIDER_META: Record<CalendarProviderId, { label: string; logo: string; bg: string }> = {
  google:    { label: 'Google Calendar',       logo: 'G', bg: 'bg-rose-500/10 border-rose-500/20 text-rose-300' },
  microsoft: { label: 'Microsoft 365 / Outlook', logo: '⊞', bg: 'bg-sky-500/10 border-sky-500/20 text-sky-300' },
  apple:     { label: 'Apple Calendar (iCloud)', logo: '', bg: 'bg-zinc-500/10 border-white/20 text-zinc-200' },
};

const MODE_LABELS: Record<string, { label: string; icon: React.ElementType }> = {
  two_way:      { label: 'Two-Way Sync',  icon: ArrowLeftRight },
  one_way_push: { label: 'One-Way Push',  icon: ArrowRight },
  one_way_pull: { label: 'One-Way Pull',  icon: ArrowLeft },
  one_time:     { label: 'One-Time Sync', icon: Zap },
};

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
  } catch { /* ignore */ }
  return headers;
}

export default function CalendarSyncPage() {
  const { addToast } = useAppStore();
  const [states, setStates] = useState<Record<CalendarProviderId, ProviderSyncState>>(DEFAULT_STATES);
  const [icsFeedUrl, setIcsFeedUrl] = useState<string | null>(null);
  const [syncing, setSyncing] = useState<CalendarProviderId | 'all' | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalProvider, setModalProvider] = useState<CalendarProviderId>('google');

  const loadStates = useCallback(async () => {
    const isDemo = isDemoModeClient();
    const headers = await getAuthHeaders();
    if (isDemo || !headers.Authorization) {
      if (typeof window !== 'undefined') {
        try {
          const saved = localStorage.getItem('upque_demo_calendar_sync');
          if (saved) setStates(JSON.parse(saved) as Record<CalendarProviderId, ProviderSyncState>);
        } catch { /* ignore */ }
      }
      return;
    }

    try {
      const res = await fetch('/api/calendar/sync', { headers });
      if (!res.ok) return;
      const data = await res.json();
      if (data.icsFeedUrl) setIcsFeedUrl(data.icsFeedUrl);
      if (data.providers) {
        setStates((prev) => ({
          google: { ...prev.google, ...(data.providers.google ?? {}), provider: 'google' },
          microsoft: { ...prev.microsoft, ...(data.providers.microsoft ?? {}), provider: 'microsoft' },
          apple: { ...prev.apple, ...(data.providers.apple ?? {}), provider: 'apple' },
        }));
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      if (!active) return;
      await loadStates();
    })();
    return () => { active = false; };
  }, [loadStates]);

  const persistDemoStates = (next: Record<CalendarProviderId, ProviderSyncState>) => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('upque_demo_calendar_sync', JSON.stringify(next));
      } catch { /* ignore */ }
    }
  };

  const openConfigModal = (provider: CalendarProviderId) => {
    setModalProvider(provider);
    setModalOpen(true);
  };

  const handleSyncNow = async (provider?: CalendarProviderId) => {
    setSyncing(provider ?? 'all');
    const headers = await getAuthHeaders();
    const isDemo = isDemoModeClient();

    if (isDemo || !headers.Authorization) {
      await new Promise((r) => setTimeout(r, 700));
      const stamp = new Date().toISOString();
      setStates((prev) => {
        const next = { ...prev };
        (['google', 'microsoft', 'apple'] as const).forEach((p) => {
          if (!provider || provider === p) {
            next[p] = { ...next[p], lastSyncedAt: stamp };
          }
        });
        persistDemoStates(next);
        return next;
      });
      setSyncing(null);
      addToast(provider ? `${PROVIDER_META[provider].label} synced.` : 'All enabled calendars synced.', 'success');
      return;
    }

    try {
      const targetProviders = provider
        ? [provider]
        : (['google', 'microsoft', 'apple'] as const).filter((p) => states[p].enabled);

      const res = await fetch('/api/calendar/sync', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'sync',
          providers: targetProviders.length > 0 ? targetProviders : ['google'],
          ...(provider ? { syncMode: states[provider].syncMode } : {}),
        }),
      });
      if (!res.ok) throw new Error('Sync failed');
      const stamp = new Date().toISOString();
      setStates((prev) => {
        const next = { ...prev };
        targetProviders.forEach((p) => {
          next[p] = { ...next[p], lastSyncedAt: stamp };
        });
        return next;
      });
      addToast(provider ? `${PROVIDER_META[provider].label} synced cleanly.` : 'Calendars synced cleanly.', 'success');
    } catch {
      addToast('Failed to trigger calendar sync.', 'error');
    } finally {
      setSyncing(null);
    }
  };

  const handleDisconnect = async (provider: CalendarProviderId) => {
    const headers = await getAuthHeaders();
    const isDemo = isDemoModeClient();
    setStates((prev) => {
      const next = { ...prev, [provider]: { ...prev[provider], enabled: false } };
      if (isDemo || !headers.Authorization) persistDemoStates(next);
      return next;
    });
    if (!isDemo && headers.Authorization) {
      await fetch('/api/calendar/sync', {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'disconnect', provider }),
      });
    }
    addToast(`Disconnected ${PROVIDER_META[provider].label}.`, 'info');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-3">
      {/* Compact Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-white/10">
        <div>
          <h1 className="text-xl font-black text-white leading-tight">Calendar Sync Connections</h1>
          <p className="text-xs text-zinc-400">
            Configure two-way sync, custom one-way direction (push or pull), or one-time snapshots across Apple, Microsoft, and Google.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => void handleSyncNow()}
            disabled={syncing === 'all'}
            className="px-3 py-1.5 rounded-xl bg-[#0b0b10] hover:bg-white/5 border border-white/10 text-zinc-200 text-xs font-bold flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing === 'all' ? 'animate-spin' : ''}`} />
            Sync All
          </button>
          <button
            onClick={() => openConfigModal('google')}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Configure Modal
          </button>
        </div>
      </div>

      {/* Connected Calendars Table */}
      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0b0b10]">
        <table className="w-full min-w-[620px]">
          <thead className="border-b border-white/10 bg-white/[0.03]">
            <tr>
              <th className="px-4 py-2.5 text-left text-[10px] font-black uppercase tracking-widest text-zinc-400">Provider &amp; Account</th>
              <th className="px-3 py-2.5 text-left text-[10px] font-black uppercase tracking-widest text-zinc-400">Sync Mode</th>
              <th className="px-3 py-2.5 text-left text-[10px] font-black uppercase tracking-widest text-zinc-400">Status / Last Sync</th>
              <th className="px-4 py-2.5 text-right text-[10px] font-black uppercase tracking-widest text-zinc-400">Controls</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {(['apple', 'microsoft', 'google'] as const).map((p) => {
              const st = states[p];
              const meta = PROVIDER_META[p];
              const modeInfo = MODE_LABELS[st.syncMode] ?? MODE_LABELS.two_way;
              const ModeIcon = modeInfo.icon;

              return (
                <tr key={p} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-lg border flex items-center justify-center text-xs font-black shrink-0 ${meta.bg}`}>
                        {meta.logo || <Calendar className="w-3.5 h-3.5" />}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white">{meta.label}</p>
                        <p className="text-[11px] text-zinc-500">
                          {st.accountLabel || 'Not linked'} • {st.calendarId || 'primary'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <button
                      onClick={() => openConfigModal(p)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/25 text-indigo-200 text-[11px] font-bold"
                    >
                      <ModeIcon className="w-3 h-3" />
                      {modeInfo.label}
                    </button>
                  </td>
                  <td className="px-3 py-3 text-xs text-zinc-400">
                    {st.enabled ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        Active {st.lastSyncedAt ? `• ${st.lastSyncedAt.slice(0, 10)}` : ''}
                      </span>
                    ) : (
                      <span className="text-zinc-500">Paused / Manual</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => openConfigModal(p)}
                        className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-zinc-200 flex items-center gap-1"
                      >
                        <Settings2 className="w-3.5 h-3.5" />
                        {st.enabled ? 'Customize' : 'Connect'}
                      </button>
                      {st.enabled && (
                        <>
                          <button
                            onClick={() => void handleSyncNow(p)}
                            disabled={syncing === p}
                            className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 transition-all disabled:opacity-50"
                            title="Run sync now"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 text-zinc-300 ${syncing === p ? 'animate-spin' : ''}`} />
                          </button>
                          <button
                            onClick={() => void handleDisconnect(p)}
                            className="p-1.5 bg-white/5 hover:bg-red-500/10 rounded-lg border border-white/10 transition-all"
                            title="Disconnect"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-zinc-400 hover:text-red-400" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="px-4 py-2.5 rounded-xl border border-amber-500/20 bg-amber-500/5 flex items-center gap-2.5">
        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <p className="text-[11px] text-amber-300/80">
          Switch seamlessly between Two-Way Sync, custom One-Way direction (Push or Pull), and One-Time Snapshots inside each provider&apos;s modal.
        </p>
      </div>

      <CalendarSyncModal
        key={`${modalProvider}-${modalOpen}`}
        open={modalOpen}
        initialProvider={modalProvider}
        states={states}
        icsFeedUrl={icsFeedUrl}
        onClose={() => setModalOpen(false)}
        onSaved={(next, nextIcs) => {
          setStates((prev) => {
            const updated = { ...prev, [next.provider]: next };
            persistDemoStates(updated);
            return updated;
          });
          if (nextIcs) setIcsFeedUrl(nextIcs);
        }}
      />
    </div>
  );
}
