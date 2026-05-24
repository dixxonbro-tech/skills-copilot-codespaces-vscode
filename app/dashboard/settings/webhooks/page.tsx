'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Webhook, Plus, Trash2, Copy, RefreshCw, CheckCircle2, AlertTriangle, Eye, EyeOff } from 'lucide-react';
import { useAppStore } from '@/lib/store';

interface WebhookEntry {
  id: string;
  url: string;
  events: string[];
  active: boolean;
  lastDelivery?: string;
  lastStatus?: 'success' | 'failed';
  secret: string;
}

const WEBHOOK_EVENTS = [
  'event.created', 'event.updated', 'event.deleted',
  'guest.rsvp_confirmed', 'guest.rsvp_declined',
  'payment.deposit_received', 'payment.invoice_paid',
  'contract.signed', 'lead.created',
];

const SAMPLE_WEBHOOKS: WebhookEntry[] = [
  {
    id: 'wh1', active: true, lastDelivery: '2 mins ago', lastStatus: 'success',
    url: 'https://my-app.com/webhooks/zyntune',
    events: ['payment.deposit_received', 'contract.signed', 'event.created'],
    secret: 'whsec_abc123xyz789',
  },
  {
    id: 'wh2', active: false, lastDelivery: '3 days ago', lastStatus: 'failed',
    url: 'https://zapier.com/hooks/catch/12345678',
    events: ['guest.rsvp_confirmed', 'lead.created'],
    secret: 'whsec_def456uvw321',
  },
];

export default function WebhooksPage() {
  const { addToast } = useAppStore();
  const [webhooks, setWebhooks] = useState(SAMPLE_WEBHOOKS);
  const [showNew, setShowNew] = useState(false);
  const [newUrl, setNewUrl] = useState('');
  const [newEvents, setNewEvents] = useState<string[]>([]);
  const [revealId, setRevealId] = useState<string | null>(null);

  const handleAdd = () => {
    if (!newUrl.startsWith('https://')) { addToast('URL must start with https://', 'error'); return; }
    if (newEvents.length === 0) { addToast('Select at least one event to listen for.', 'error'); return; }
    const wh: WebhookEntry = {
      id: `wh_${Date.now()}`, url: newUrl, events: newEvents, active: true,
      secret: `whsec_${Math.random().toString(36).slice(2, 18)}`,
    };
    setWebhooks(prev => [wh, ...prev]);
    addToast('✅ Webhook registered.', 'success');
    setShowNew(false); setNewUrl(''); setNewEvents([]);
  };

  const toggleEvent = (ev: string) => {
    setNewEvents(prev => prev.includes(ev) ? prev.filter(e => e !== ev) : [...prev, ev]);
  };

  const handleDelete = (id: string) => {
    setWebhooks(prev => prev.filter(w => w.id !== id));
    addToast('Webhook removed.', 'success');
  };

  const handleTest = (wh: WebhookEntry) => {
    addToast(`Test payload sent to ${wh.url.slice(0, 40)}…`, 'info');
    setTimeout(() => addToast('✅ Test delivery succeeded (200 OK).', 'success'), 1200);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">Webhooks</h1>
          <p className="text-sm text-zinc-500 mt-1">Send real-time event data to your own endpoints or third-party tools like Zapier.</p>
        </div>
        <button onClick={() => setShowNew(!showNew)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20">
          <Plus className="w-4 h-4" /> Add Webhook
        </button>
      </div>

      {/* New form */}
      {showNew && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
          className="p-6 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 space-y-4">
          <h2 className="text-sm font-black text-white">New Webhook Endpoint</h2>
          <div>
            <label className="block text-xs font-bold text-zinc-400 mb-1.5">Endpoint URL (HTTPS only)</label>
            <input value={newUrl} onChange={e => setNewUrl(e.target.value)} placeholder="https://your-app.com/webhooks"
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50" />
          </div>
          <div>
            <label className="block text-xs font-bold text-zinc-400 mb-2">Events to Listen For</label>
            <div className="flex flex-wrap gap-2">
              {WEBHOOK_EVENTS.map(ev => (
                <button key={ev} onClick={() => toggleEvent(ev)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all ${newEvents.includes(ev) ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300' : 'bg-white/5 border-white/10 text-zinc-500 hover:border-white/20'}`}>
                  {ev}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleAdd} className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all">Register</button>
            <button onClick={() => setShowNew(false)} className="px-5 py-2 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-xl text-sm border border-white/10 transition-all">Cancel</button>
          </div>
        </motion.div>
      )}

      {/* Webhook list */}
      <div className="space-y-4">
        {webhooks.map((wh, i) => (
          <motion.div key={wh.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="p-5 rounded-2xl border border-white/10 bg-white/3 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-mono text-white truncate">{wh.url}</p>
                  {wh.lastStatus === 'success'
                    ? <span className="text-[9px] font-black px-1.5 py-0.5 rounded border text-emerald-400 bg-emerald-500/10 border-emerald-500/20 uppercase">Active</span>
                    : <span className="text-[9px] font-black px-1.5 py-0.5 rounded border text-red-400 bg-red-500/10 border-red-500/20 uppercase">Failed</span>}
                </div>
                {wh.lastDelivery && (
                  <p className="text-xs text-zinc-600 mt-1">Last delivery: {wh.lastDelivery} · {wh.lastStatus === 'success' ? '200 OK' : '502 Error'}</p>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button onClick={() => handleTest(wh)} title="Send test" className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 transition-all">
                  <RefreshCw className="w-3.5 h-3.5 text-zinc-400" />
                </button>
                <button onClick={() => handleDelete(wh.id)} className="p-1.5 bg-white/5 hover:bg-red-500/10 rounded-lg border border-white/10 transition-all">
                  <Trash2 className="w-3.5 h-3.5 text-zinc-500" />
                </button>
              </div>
            </div>

            {/* Signing secret */}
            <div className="flex items-center gap-3 p-3 bg-black/30 rounded-xl border border-white/5">
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest shrink-0">Secret</span>
              <code className="text-xs text-zinc-400 font-mono flex-1 truncate">
                {revealId === wh.id ? wh.secret : '•'.repeat(20)}
              </code>
              <button onClick={() => setRevealId(revealId === wh.id ? null : wh.id)} className="text-zinc-500 hover:text-zinc-300 transition-colors">
                {revealId === wh.id ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
              <button onClick={() => { navigator.clipboard?.writeText(wh.secret); addToast('Secret copied.', 'success'); }}
                className="text-zinc-500 hover:text-zinc-300 transition-colors">
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Events */}
            <div className="flex flex-wrap gap-1.5">
              {wh.events.map(ev => (
                <span key={ev} className="text-[10px] font-mono px-2 py-0.5 bg-zinc-800 text-zinc-400 rounded border border-white/5">{ev}</span>
              ))}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
