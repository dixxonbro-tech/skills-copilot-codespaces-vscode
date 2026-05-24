'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, CheckCircle2, AlertTriangle, Zap, Calendar, Mail, MessageSquare, Database } from 'lucide-react';
import { useAppStore } from '@/lib/store';

interface SyncService {
  id: string;
  name: string;
  description: string;
  icon: React.ElementType;
  connected: boolean;
  lastSync?: string;
  status: 'synced' | 'error' | 'disconnected' | 'syncing';
  color: string;
}

const SERVICES: SyncService[] = [
  { id: 'supabase',  name: 'Supabase',         description: 'Primary database sync for events, guests, and CRM', icon: Database,      connected: true,  lastSync: '30s ago',  status: 'synced',       color: 'text-emerald-400' },
  { id: 'google',    name: 'Google Calendar',  description: 'Two-way sync for event dates and staff schedules',  icon: Calendar,      connected: true,  lastSync: '5 min ago', status: 'synced',       color: 'text-blue-400' },
  { id: 'sendgrid',  name: 'SendGrid',         description: 'Email delivery for all automated Zynn AI messages', icon: Mail,          connected: true,  lastSync: '1 min ago', status: 'synced',       color: 'text-indigo-400' },
  { id: 'twilio',    name: 'Twilio SMS',       description: 'SMS notifications for day-of reminders',           icon: MessageSquare, connected: false, status: 'disconnected',                          color: 'text-red-400' },
  { id: 'zapier',    name: 'Zapier',           description: 'Trigger automations from Zyntune events',          icon: Zap,           connected: false, status: 'disconnected',                          color: 'text-orange-400' },
];

export default function SyncPage() {
  const { addToast } = useAppStore();
  const [services, setServices] = useState(SERVICES);
  const [syncing, setSyncing] = useState<string | null>(null);

  const handleSync = async (id: string) => {
    setSyncing(id);
    setServices(prev => prev.map(s => s.id === id ? { ...s, status: 'syncing' } : s));
    await new Promise(r => setTimeout(r, 1500));
    setSyncing(null);
    setServices(prev => prev.map(s => s.id === id ? { ...s, status: 'synced', lastSync: 'Just now' } : s));
    addToast('✅ Sync complete.', 'success');
  };

  const handleConnect = (id: string, name: string) => {
    addToast(`Redirecting to ${name} OAuth…`, 'info');
  };

  const handleDisconnect = (id: string) => {
    setServices(prev => prev.map(s => s.id === id ? { ...s, connected: false, status: 'disconnected', lastSync: undefined } : s));
    addToast('Service disconnected.', 'success');
  };

  const STATUS_CONFIG = {
    synced:       { label: 'Synced',      color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
    error:        { label: 'Error',       color: 'text-red-400 bg-red-500/10 border-red-500/20' },
    disconnected: { label: 'Disconnected',color: 'text-zinc-500 bg-zinc-800 border-zinc-700' },
    syncing:      { label: 'Syncing…',    color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-20">
      <div>
        <h1 className="text-2xl font-black text-white">Sync & Integrations</h1>
        <p className="text-sm text-zinc-500 mt-1">Monitor and manage all connected third-party services.</p>
      </div>

      {/* Connected services */}
      <div className="space-y-3">
        {services.map((svc, i) => {
          const Icon = svc.icon;
          const sc = STATUS_CONFIG[svc.status];
          return (
            <motion.div key={svc.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="flex items-center justify-between p-5 rounded-xl border border-white/10 bg-white/3">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                  <Icon className={`w-5 h-5 ${svc.color}`} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-bold text-white">{svc.name}</p>
                    <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded border ${sc.color}`}>{sc.label}</span>
                  </div>
                  <p className="text-xs text-zinc-500 mt-0.5">{svc.description}</p>
                  {svc.lastSync && <p className="text-[10px] text-zinc-600 mt-0.5">Last sync: {svc.lastSync}</p>}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-4">
                {svc.connected ? (
                  <>
                    <button onClick={() => handleSync(svc.id)} disabled={syncing === svc.id}
                      className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 transition-all disabled:opacity-50">
                      <RefreshCw className={`w-3.5 h-3.5 text-zinc-400 ${syncing === svc.id ? 'animate-spin' : ''}`} />
                    </button>
                    <button onClick={() => handleDisconnect(svc.id)}
                      className="px-3 py-1.5 bg-white/5 hover:bg-red-500/10 border border-white/10 hover:border-red-500/20 text-zinc-500 hover:text-red-400 rounded-lg text-xs font-bold transition-all">
                      Disconnect
                    </button>
                  </>
                ) : (
                  <button onClick={() => handleConnect(svc.id, svc.name)}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all shadow-sm shadow-indigo-500/20">
                    Connect
                  </button>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 flex items-start gap-3">
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-300/80">Disconnecting a service stops data sync immediately. Reconnecting will trigger a full re-sync which may take a few minutes.</p>
      </div>
    </div>
  );
}
