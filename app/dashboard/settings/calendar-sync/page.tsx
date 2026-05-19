'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, CheckCircle2, RefreshCw, Plus, Trash2, ExternalLink, AlertTriangle } from 'lucide-react';
import { useAppStore } from '@/lib/store';

type SyncProvider = 'google' | 'outlook' | 'apple' | 'ical';

interface CalendarConnection {
  id: string;
  provider: SyncProvider;
  name: string;
  email: string;
  connected: boolean;
  lastSync?: string;
  color: string;
}

const PROVIDER_META: Record<SyncProvider, { label: string; logo: string; bg: string }> = {
  google:  { label: 'Google Calendar',    logo: 'G',    bg: 'bg-red-500/10 border-red-500/20 text-red-400' },
  outlook: { label: 'Outlook / Office365', logo: 'OL',  bg: 'bg-blue-500/10 border-blue-500/20 text-blue-400' },
  apple:   { label: 'Apple Calendar',     logo: '',     bg: 'bg-zinc-500/10 border-zinc-500/20 text-zinc-300' },
  ical:    { label: 'iCal / CalDAV',      logo: '📅',   bg: 'bg-purple-500/10 border-purple-500/20 text-purple-400' },
};

const DEFAULT_CONNECTIONS: CalendarConnection[] = [
  { id: 'c1', provider: 'google',  name: 'Personal Calendar', email: 'coordinator@gmail.com', connected: true,  lastSync: '2 mins ago', color: '#4F46E5' },
  { id: 'c2', provider: 'google',  name: 'Work Events',       email: 'work@company.com',      connected: false, color: '#10B981' },
];

export default function CalendarSyncPage() {
  const { addToast } = useAppStore();
  const [connections, setConnections] = useState(DEFAULT_CONNECTIONS);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [twoWay, setTwoWay] = useState(true);
  const [showNew, setShowNew] = useState(false);

  const handleSync = async (id: string) => {
    setSyncing(id);
    await new Promise(r => setTimeout(r, 1400));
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
    // In production: OAuth redirect
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-20">
      <div>
        <h1 className="text-2xl font-black text-white">Calendar Sync</h1>
        <p className="text-sm text-zinc-500 mt-1">Connect your calendars so events sync automatically — no double-booking.</p>
      </div>

      {/* Sync mode toggle */}
      <div className="p-5 rounded-xl border border-white/10 bg-white/3 flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-white">Two-Way Sync</p>
          <p className="text-xs text-zinc-500 mt-0.5">Changes in Zyntune sync to your calendar and vice versa</p>
        </div>
        <button onClick={() => setTwoWay(!twoWay)} className={`w-12 h-6 rounded-full transition-all relative ${twoWay ? 'bg-indigo-600' : 'bg-white/10'}`}>
          <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all ${twoWay ? 'left-7' : 'left-1'}`} />
        </button>
      </div>

      {/* Connected calendars */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-black text-zinc-400 uppercase tracking-widest">Connected Calendars</h2>
          <button onClick={() => setShowNew(!showNew)} className="flex items-center gap-1.5 text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors">
            <Plus className="w-3.5 h-3.5" /> Add Calendar
          </button>
        </div>

        {showNew && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-4 rounded-xl border border-indigo-500/20 bg-indigo-500/5 grid grid-cols-2 gap-2">
            {(Object.entries(PROVIDER_META) as [SyncProvider, typeof PROVIDER_META[SyncProvider]][]).map(([k, v]) => (
              <button key={k} onClick={() => handleAddNew(k)}
                className={`flex items-center gap-3 p-3 rounded-lg border ${v.bg} hover:opacity-80 transition-all text-sm font-bold`}>
                <span className="w-7 h-7 rounded-md bg-black/20 flex items-center justify-center text-base">{v.logo}</span>
                {v.label}
              </button>
            ))}
          </motion.div>
        )}

        <div className="space-y-3">
          {connections.map((conn, i) => {
            const meta = PROVIDER_META[conn.provider];
            return (
              <motion.div key={conn.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                className="flex items-center justify-between p-4 rounded-xl border border-white/10 bg-white/3">
                <div className="flex items-center gap-4 min-w-0">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center text-sm font-black ${meta.bg}`}>
                    {meta.logo || <Calendar className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white">{conn.name}</p>
                    <p className="text-xs text-zinc-500">{conn.email} · {meta.label}</p>
                    {conn.lastSync && conn.connected && (
                      <p className="text-[10px] text-zinc-600 mt-0.5 flex items-center gap-1"><RefreshCw className="w-2.5 h-2.5" /> Synced {conn.lastSync}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {conn.connected && (
                    <button onClick={() => handleSync(conn.id)} disabled={syncing === conn.id}
                      className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg transition-all border border-white/10 disabled:opacity-50">
                      <RefreshCw className={`w-3.5 h-3.5 text-zinc-400 ${syncing === conn.id ? 'animate-spin' : ''}`} />
                    </button>
                  )}
                  <button onClick={() => handleToggle(conn.id)}
                    className={`w-10 h-5 rounded-full transition-all relative ${conn.connected ? 'bg-indigo-600' : 'bg-white/10'}`}>
                    <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${conn.connected ? 'left-5' : 'left-0.5'}`} />
                  </button>
                  <button onClick={() => handleRemove(conn.id)} className="p-1.5 bg-white/5 hover:bg-red-500/10 rounded-lg transition-all border border-white/10">
                    <Trash2 className="w-3.5 h-3.5 text-zinc-500 hover:text-red-400" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Info */}
      <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 flex items-start gap-3">
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-300/80">Calendar sync reads your existing events and blocks availability. Zyntune will never delete events from your external calendar.</p>
      </div>
    </div>
  );
}
