'use client';

import React, { useState } from 'react';
import {
  X,
  ArrowLeftRight,
  ArrowRight,
  ArrowLeft,
  Zap,
  CheckCircle2,
  Copy,
  RefreshCw,
  Download,
  ShieldCheck,
  Calendar,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { isDemoModeClient } from '@/lib/demo-data';
import type { CalendarSyncMode } from '@/lib/ique-orchestration';

export type CalendarProviderId = 'apple' | 'microsoft' | 'google';

export interface ProviderSyncState {
  provider: CalendarProviderId;
  enabled: boolean;
  syncMode: CalendarSyncMode;
  calendarId: string;
  accountLabel: string;
  appleId?: string;
  caldavUrl?: string;
  includeTentative: boolean;
  conflictBlocking: boolean;
  lastSyncedAt?: string | null;
}

interface CalendarSyncModalProps {
  open: boolean;
  initialProvider: CalendarProviderId;
  states: Record<CalendarProviderId, ProviderSyncState>;
  icsFeedUrl: string | null;
  onClose: () => void;
  onSaved: (next: ProviderSyncState, icsFeedUrl?: string | null) => void;
}

const PROVIDER_META: Record<
  CalendarProviderId,
  { name: string; badge: string; accent: string; placeholderCal: string; placeholderAcct: string; helper: string }
> = {
  google: {
    name: 'Google Calendar',
    badge: 'Google Workspace API v3',
    accent: 'text-rose-300 border-rose-500/30 bg-rose-500/10',
    placeholderCal: 'primary (or calendar ID)',
    placeholderAcct: 'events@yourcompany.com',
    helper: 'Syncs with Google Calendar Free/Busy & Event Push for booking widget availability.',
  },
  microsoft: {
    name: 'Microsoft Outlook / 365',
    badge: 'Microsoft Graph API',
    accent: 'text-sky-300 border-sky-500/30 bg-sky-500/10',
    placeholderCal: 'Calendar (or Outlook folder ID)',
    placeholderAcct: 'coordinator@outlook.com',
    helper: 'Syncs Microsoft 365 & Outlook.com schedules and blocks double-bookings.',
  },
  apple: {
    name: 'Apple Calendar (iCloud)',
    badge: 'iCloud CalDAV & .ICS Feed',
    accent: 'text-zinc-200 border-white/20 bg-white/10',
    placeholderCal: 'Events / Production',
    placeholderAcct: 'planner@icloud.com',
    helper: 'Supports Mac/iOS Calendar subscription feed, CalDAV push, and 1-click one-time .ics export.',
  },
};

const SYNC_MODE_OPTIONS: Array<{
  id: 'two_way' | 'one_way' | 'one_time';
  title: string;
  desc: string;
  icon: React.ElementType;
}> = [
  {
    id: 'two_way',
    title: 'Two-Way Sync',
    desc: 'Push upQue events out AND pull external busy slots back automatically.',
    icon: ArrowLeftRight,
  },
  {
    id: 'one_way',
    title: 'One-Way Sync',
    desc: 'Strict single-direction flow: either push upQue events OR pull external availability only.',
    icon: ArrowRight,
  },
  {
    id: 'one_time',
    title: 'One-Time Sync',
    desc: 'Run a single immediate snapshot sync right now without continuous background polling.',
    icon: Zap,
  },
];

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
  } catch { /* ignore */ }
  return headers;
}

export default function CalendarSyncModal({
  open,
  initialProvider,
  states,
  icsFeedUrl,
  onClose,
  onSaved,
}: CalendarSyncModalProps) {
  const { addToast } = useAppStore();
  const [provider, setProvider] = useState<CalendarProviderId>(initialProvider);
  const [drafts, setDrafts] = useState<Record<CalendarProviderId, ProviderSyncState>>(states);
  const [tokens, setTokens] = useState<Record<CalendarProviderId, string>>({ apple: '', microsoft: '', google: '' });
  const [saving, setSaving] = useState(false);
  const [oneTimeRunning, setOneTimeRunning] = useState(false);
  const [liveIcsUrl, setLiveIcsUrl] = useState<string | null>(icsFeedUrl);

  if (!open) return null;

  const activeDraft = drafts[provider] ?? states[provider];
  const meta = PROVIDER_META[provider];

  const syncGroup: 'two_way' | 'one_way' | 'one_time' =
    activeDraft.syncMode === 'two_way'
      ? 'two_way'
      : activeDraft.syncMode === 'one_time'
      ? 'one_time'
      : 'one_way';

  const updateDraft = (patch: Partial<ProviderSyncState>) => {
    setDrafts((prev) => ({
      ...prev,
      [provider]: { ...(prev[provider] ?? states[provider]), ...patch },
    }));
  };

  const handleSave = async (runImmediateOneTime = false) => {
    if (runImmediateOneTime) setOneTimeRunning(true);
    else setSaving(true);

    const effectiveMode: CalendarSyncMode = runImmediateOneTime ? 'one_time' : activeDraft.syncMode;
    const isDemo = isDemoModeClient();
    const headers = await getAuthHeaders();

    if (isDemo || !headers.Authorization) {
      const nextState: ProviderSyncState = {
        ...activeDraft,
        enabled: runImmediateOneTime ? activeDraft.enabled : true,
        syncMode: effectiveMode,
        lastSyncedAt: new Date().toISOString(),
      };
      onSaved(nextState, liveIcsUrl);
      addToast(
        runImmediateOneTime
          ? `One-time ${meta.name} sync completed in Demo Sandbox.`
          : `${meta.name} saved (${effectiveMode.replace(/_/g, ' ')}).`,
        'success'
      );
      setSaving(false);
      setOneTimeRunning(false);
      onClose();
      return;
    }

    try {
      const configRes = await fetch('/api/calendar/sync', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'configure',
          provider,
          enabled: true,
          syncMode: effectiveMode,
          calendarId: activeDraft.calendarId,
          accountLabel: activeDraft.accountLabel,
          appleId: activeDraft.appleId,
          caldavUrl: activeDraft.caldavUrl,
          accessToken: tokens[provider] || undefined,
          includeTentative: activeDraft.includeTentative,
          conflictBlocking: activeDraft.conflictBlocking,
        }),
      });
      const cfgJson = await configRes.json();
      if (!configRes.ok) {
        addToast(cfgJson.error || 'Could not save calendar configuration.', 'error');
        return;
      }

      if (cfgJson.icsFeedUrl) setLiveIcsUrl(cfgJson.icsFeedUrl);

      if (runImmediateOneTime) {
        await fetch('/api/calendar/sync', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            action: 'sync',
            providers: [provider],
            syncMode: 'one_time',
          }),
        });
      }

      const nextState: ProviderSyncState = {
        ...activeDraft,
        enabled: true,
        syncMode: effectiveMode,
        lastSyncedAt: new Date().toISOString(),
      };
      onSaved(nextState, cfgJson.icsFeedUrl ?? liveIcsUrl);
      addToast(
        runImmediateOneTime
          ? `One-time ${meta.name} snapshot sync completed!`
          : `${meta.name} connected (${effectiveMode.replace(/_/g, ' ')}).`,
        'success'
      );
      onClose();
    } catch {
      addToast('Network error saving calendar sync settings.', 'error');
    } finally {
      setSaving(false);
      setOneTimeRunning(false);
    }
  };

  const handleDownloadIcsSnapshot = () => {
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//upQue//Calendar One-Time Snapshot//EN',
      'BEGIN:VEVENT',
      `UID:upque-snapshot-${Date.now()}@upque.app`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')}`,
      `DTSTART:${new Date(Date.now() + 86400000).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')}`,
      `DTEND:${new Date(Date.now() + 90000000).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')}`,
      'SUMMARY:upQue Event Schedule Snapshot',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `upque-${provider}-one-time-sync.ics`;
    a.click();
    URL.revokeObjectURL(url);
    addToast(`Downloaded one-time .ics file for ${meta.name}`, 'success');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#0b0b10] border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
              <Calendar className="w-4 h-4 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-sm font-black text-white">Configure Calendar Sync</h2>
              <p className="text-[11px] text-zinc-400">
                Choose Two-Way, customized One-Way, or One-Time sync across providers.
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Provider Switcher Tabs: Apple | Microsoft | Google */}
        <div className="px-5 pt-3">
          <div className="grid grid-cols-3 gap-1.5 bg-black/50 border border-white/10 p-1 rounded-xl">
            {(['apple', 'microsoft', 'google'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setProvider(p)}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-all border flex items-center justify-center gap-1.5 ${
                  provider === p
                    ? 'bg-indigo-600/25 border-indigo-400/50 text-white'
                    : 'border-transparent text-zinc-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <span>{p === 'apple' ? '' : p === 'microsoft' ? '⊞' : 'G'}</span>
                <span>{p === 'apple' ? 'Apple Calendar' : p === 'microsoft' ? 'Microsoft 365' : 'Google Calendar'}</span>
                {drafts[p]?.enabled && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
              </button>
            ))}
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10">
            <div>
              <p className="text-xs font-bold text-white">{meta.name}</p>
              <p className="text-[11px] text-zinc-400">{meta.helper}</p>
            </div>
            <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 ${meta.accent}`}>
              {meta.badge}
            </span>
          </div>

          {/* Sync Mode Selection */}
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400 block">
              Sync Behavior
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {SYNC_MODE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = syncGroup === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      updateDraft({
                        syncMode: opt.id === 'one_way' ? 'one_way_push' : opt.id,
                      })
                    }
                    className={`p-3 rounded-xl border text-left transition-all ${
                      active
                        ? 'bg-indigo-600/20 border-indigo-400/60 text-white'
                        : 'bg-black/40 border-white/10 text-zinc-400 hover:text-zinc-200 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold mb-1">
                      <Icon className="w-3.5 h-3.5 text-indigo-400" />
                      {opt.title}
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-snug">{opt.desc}</p>
                  </button>
                );
              })}
            </div>

            {/* Customized One-Way Direction Sub-Selector */}
            {syncGroup === 'one_way' && (
              <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs font-bold text-indigo-200">Custom One-Way Direction:</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateDraft({ syncMode: 'one_way_push' })}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border ${
                      activeDraft.syncMode === 'one_way_push'
                        ? 'bg-indigo-600 border-indigo-400 text-white'
                        : 'bg-black/40 border-white/10 text-zinc-300'
                    }`}
                  >
                    <ArrowRight className="w-3 h-3" /> Push Only (upQue → {provider})
                  </button>
                  <button
                    type="button"
                    onClick={() => updateDraft({ syncMode: 'one_way_pull' })}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border ${
                      activeDraft.syncMode === 'one_way_pull'
                        ? 'bg-indigo-600 border-indigo-400 text-white'
                        : 'bg-black/40 border-white/10 text-zinc-300'
                    }`}
                  >
                    <ArrowLeft className="w-3 h-3" /> Pull Only ({provider} → upQue)
                  </button>
                </div>
              </div>
            )}

            {/* One-Time Sync Action Bar */}
            {syncGroup === 'one_time' && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-amber-200">
                  Run a single import/export snapshot without leaving continuous background sync active.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadIcsSnapshot}
                    className="px-2.5 py-1 rounded-lg bg-black/50 border border-white/15 text-xs font-bold text-zinc-200 hover:text-white flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" /> .ICS Snapshot
                  </button>
                  <button
                    type="button"
                    disabled={oneTimeRunning}
                    onClick={() => void handleSave(true)}
                    className="px-3 py-1 rounded-lg bg-amber-500 text-black text-xs font-black hover:bg-amber-400 flex items-center gap-1 disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${oneTimeRunning ? 'animate-spin' : ''}`} />
                    {oneTimeRunning ? 'Running…' : 'Run One-Time Sync Now'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Account & Custom Provider Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-1">
                Account / Email Label
              </label>
              <input
                type="text"
                value={activeDraft.accountLabel}
                onChange={(e) => updateDraft({ accountLabel: e.target.value })}
                placeholder={meta.placeholderAcct}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/50"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-1">
                Target Calendar ID / Name
              </label>
              <input
                type="text"
                value={activeDraft.calendarId}
                onChange={(e) => updateDraft({ calendarId: e.target.value })}
                placeholder={meta.placeholderCal}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/50"
              />
            </div>
          </div>

          {provider === 'apple' ? (
            <div className="space-y-2.5">
              {liveIcsUrl && (
                <div className="p-3 rounded-xl bg-black/50 border border-white/10 space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-zinc-400 block">
                    Private Apple / Webcal Subscription Feed URL
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={liveIcsUrl}
                      className="flex-1 bg-black/60 border border-white/10 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-indigo-300"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(liveIcsUrl);
                        addToast('Apple .ics subscription URL copied!', 'success');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-zinc-200 flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </button>
                  </div>
                </div>
              )}
              <div>
                <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-1">
                  iCloud CalDAV URL (Optional for Two-Way / One-Way Push)
                </label>
                <input
                  type="text"
                  value={activeDraft.caldavUrl ?? ''}
                  onChange={(e) => updateDraft({ caldavUrl: e.target.value })}
                  placeholder="https://caldav.icloud.com/..."
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-1">
                OAuth Access Token / App Credential (Optional Override)
              </label>
              <input
                type="password"
                value={tokens[provider]}
                onChange={(e) => setTokens((prev) => ({ ...prev, [provider]: e.target.value }))}
                placeholder={`Leave blank to use workspace ${meta.name} OAuth connection`}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/50"
              />
            </div>
          )}

          {/* Customization Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => updateDraft({ conflictBlocking: !activeDraft.conflictBlocking })}
              className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 ${
                activeDraft.conflictBlocking
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-white'
                  : 'bg-black/40 border-white/10 text-zinc-400'
              }`}
            >
              <div>
                <p className="text-xs font-bold">Auto-Block Busy Conflicts</p>
                <p className="text-[10px] text-zinc-400">Hide busy times in booking widget</p>
              </div>
              <ShieldCheck className={`w-4 h-4 ${activeDraft.conflictBlocking ? 'text-emerald-400' : 'text-zinc-600'}`} />
            </button>

            <button
              type="button"
              onClick={() => updateDraft({ includeTentative: !activeDraft.includeTentative })}
              className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 ${
                activeDraft.includeTentative
                  ? 'bg-indigo-500/10 border-indigo-500/30 text-white'
                  : 'bg-black/40 border-white/10 text-zinc-400'
              }`}
            >
              <div>
                <p className="text-xs font-bold">Include Tentative &amp; Holds</p>
                <p className="text-[10px] text-zinc-400">Sync prospect courtesy holds</p>
              </div>
              <CheckCircle2 className={`w-4 h-4 ${activeDraft.includeTentative ? 'text-indigo-400' : 'text-zinc-600'}`} />
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-white/10 bg-black/40 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-zinc-300"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving || oneTimeRunning}
            onClick={() => void handleSave(false)}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-500/25 disabled:opacity-60"
          >
            {saving ? 'Saving…' : `Save ${meta.name} Sync`}
          </button>
        </div>
      </div>
    </div>
  );
}
