'use client';

import { useState } from 'react';
import { Calendar, RefreshCw, Plus, Trash2, AlertTriangle } from 'lucide-react';
import { useAppStore } from '@/lib/store';

type SyncProvider = 'google' | 'outlook' | 'apple' | 'ical';

interface CalendarConnection {
  id: string;
  provider: SyncProvider;
  name: string;
  email: string;
  connected: boolean;
  lastSync?: string;
}

const PROVIDER_META: Record<SyncProvider, { label: string; logo: string; bg: string }> = {
  google:  { label: 'Google Calendar',     logo: 'G',  bg: 'bg-red-500/10 border-red-500/20 text-red-400' },
  outlook: { label: 'Outlook / Office365', logo: 'OL', bg: 'bg-blue-500/10 border-blue-500/20 text-blue-400' },
  apple:   { label: 'Apple Calendar',      logo: '',  bg: 'bg-zinc-500/10 border-zinc-500/20 text-zinc-300' },
  ical:    { label: 'iCal / CalDAV',       logo: '📅', bg: 'bg-purple-500/10 border-purple-500/20 text-purple-400' },
};

const DEFAULT_CONNECTIONS: CalendarConnection[] = [
  { id: 'c1', provider: 'google',  name: 'Personal Calendar', email: 'coordinator@gmail.com', connected: true,  lastSync: '2 mins ago' },
  { id: 'c2', provider: 'google',  name: 'Work Events',       email: 'work@company.com',      connected: false },
];

export default function CalendarSyncPage() {
  const { addToast } = useAppStore();
  const [connections, setConnections] = useState(DEFAULT_CONNECTIONS);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [twoWay, setTwoWay] = useState(true);
  const [showNew, setShowNew] = useState(false);

  const handleSync = async (id: string) => {
    setSyncing(id);
    await new Promise(r => setTimeout(r, 1200));
    setSyncing(null);
    setConnections(prev => prev.map(c => c.id === id ? { ...c, lastSync: 'Just now' } : c));
    addToast('✅ Calendar synced successfully.', 'success');
  };

  const handleToggle = (id: string) => {
    setConnections(prev => prev.map(c => c.id === id
      ? { ...c, connected: !c.connected, lastSync: !c.connected ? 'Just now' : undefined }
      : c));
    const conn = connections.find(c => c.id === id);
    if (conn) addToast(conn.connected ? `Disconnected ${conn.name}.` : `Connected ${conn.name}.`, 'success');
  };

  const handleRemove = (id: string) => {
    setConnections(prev => prev.filter(c => c.id !== id));
    addToast('Calendar connection removed.', 'success');
  };

  const handleAddNew = (provider: SyncProvider) => {
    const meta = PROVIDER_META[provider];
    addToast(`Redirecting to ${meta.label} OAuth…`, 'info');
    setShowNew(false);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-3">
      {/* Compact Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
        <div>
          <h1 className="text-xl font-black text-white leading-tight">Calendar Sync</h1>
          <p className="text-xs text-zinc-500">Connect external calendars so event dates and availability sync automatically.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 bg-white/[0.03] border border-white/10 px-3 py-1.5 rounded-xl">
            <span className="text-xs font-bold text-zinc-300">Two-Way Sync</span>
            <button
              onClick={() => setTwoWay(!twoWay)}
              className={`w-9 h-5 rounded-full transition-all relative ${twoWay ? 'bg-indigo-600' : 'bg-white/10'}`}
            >
              <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${twoWay ? 'left-4.5' : 'left-0.5'}`} />
            </button>
          </div>
          <button
            onClick={() => setShowNew(!showNew)}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Add Calendar
          </button>
        </div>
      </div>

      {/* Add Calendar Provider Strip */}
      {showNew && (
        <div className="p-3 rounded-2xl border border-indigo-500/25 bg-indigo-500/5 grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(Object.entries(PROVIDER_META) as [SyncProvider, typeof PROVIDER_META[SyncProvider]][]).map(([k, v]) => (
            <button
              key={k}
              onClick={() => handleAddNew(k)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${v.bg} hover:opacity-85 transition-all text-xs font-bold`}
            >
              <span className="w-6 h-6 rounded-md bg-black/25 flex items-center justify-center text-xs">{v.logo}</span>
              <span className="truncate">{v.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Role-Permissions-style Connected Calendars Table */}
      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0b0b10]">
        <table className="w-full min-w-[520px]">
          <thead className="border-b border-white/10 bg-white/[0.03]">
            <tr>
              <th className="px-4 py-2.5 text-left text-[10px] font-black uppercase tracking-widest text-zinc-400">Calendar Account</th>
              <th className="px-3 py-2.5 text-left text-[10px] font-black uppercase tracking-widest text-zinc-400 w-36">Provider</th>
              <th className="px-3 py-2.5 text-left text-[10px] font-black uppercase tracking-widest text-zinc-400 w-28">Last Sync</th>
              <th className="px-4 py-2.5 text-right text-[10px] font-black uppercase tracking-widest text-zinc-400 w-36">Controls</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {connections.map(conn => {
              const meta = PROVIDER_META[conn.provider];
              return (
                <tr key={conn.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-7 h-7 rounded-lg border flex items-center justify-center text-xs font-black shrink-0 ${meta.bg}`}>
                        {meta.logo || <Calendar className="w-3.5 h-3.5" />}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white">{conn.name}</p>
                        <p className="text-[10.5px] text-zinc-500">{conn.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-zinc-400">{meta.label}</td>
                  <td className="px-3 py-2.5 text-xs font-mono text-zinc-400">
                    {conn.connected && conn.lastSync ? conn.lastSync : 'Paused'}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {conn.connected && (
                        <button
                          onClick={() => handleSync(conn.id)}
                          disabled={syncing === conn.id}
                          className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 transition-all disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 text-zinc-400 ${syncing === conn.id ? 'animate-spin' : ''}`} />
                        </button>
                      )}
                      <button
                        onClick={() => handleToggle(conn.id)}
                        className={`w-9 h-5 rounded-full transition-all relative ${conn.connected ? 'bg-indigo-600' : 'bg-white/10'}`}
                      >
                        <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${conn.connected ? 'left-4.5' : 'left-0.5'}`} />
                      </button>
                      <button
                        onClick={() => handleRemove(conn.id)}
                        className="p-1.5 bg-white/5 hover:bg-red-500/10 rounded-lg border border-white/10 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-zinc-500 hover:text-red-400" />
                      </button>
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
        <p className="text-[11px] text-amber-300/80">Calendar sync reads busy slots to block booking widget conflicts. upQue never deletes external calendar events.</p>
      </div>
    </div>
  );
}
