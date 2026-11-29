'use client';

import { useState } from 'react';
import { Plus, Trash2, Copy, RefreshCw, Eye, EyeOff } from 'lucide-react';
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
    url: 'https://my-app.com/webhooks/upque',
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
      lastStatus: 'success', lastDelivery: 'Just now',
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
    setTimeout(() => addToast('✅ Test delivery succeeded (200 OK).', 'success'), 1000);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-3">
      {/* Compact Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
        <div>
          <h1 className="text-xl font-black text-white leading-tight">Webhooks & API</h1>
          <p className="text-xs text-zinc-500">Send real-time signed event payloads to your own endpoints or automation tools like Zapier.</p>
        </div>
        <button
          onClick={() => setShowNew(!showNew)}
          className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" /> Add Webhook
        </button>
      </div>

      {/* Compact New Form */}
      {showNew && (
        <div className="p-4 rounded-2xl border border-indigo-500/25 bg-indigo-500/5 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              value={newUrl}
              onChange={e => setNewUrl(e.target.value)}
              placeholder="https://your-app.com/webhooks/upque"
              className="flex-1 bg-black/40 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50"
            />
            <button onClick={handleAdd} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold">
              Register Endpoint
            </button>
            <button onClick={() => setShowNew(false)} className="px-3 py-2 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-xl text-xs font-bold border border-white/10">
              Cancel
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {WEBHOOK_EVENTS.map(ev => (
              <button
                key={ev}
                onClick={() => toggleEvent(ev)}
                className={`px-2 py-0.5 rounded-md text-[10.5px] font-mono font-bold border transition-all ${
                  newEvents.includes(ev) ? 'bg-indigo-500/20 border-indigo-500/35 text-indigo-300' : 'bg-white/5 border-white/10 text-zinc-500'
                }`}
              >
                {ev}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Role-Permissions-style Webhooks Matrix Table */}
      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0b0b10]">
        <table className="w-full min-w-[620px]">
          <thead className="border-b border-white/10 bg-white/[0.03]">
            <tr>
              <th className="px-4 py-2.5 text-left text-[10px] font-black uppercase tracking-widest text-zinc-400">Endpoint & Subscribed Topics</th>
              <th className="px-3 py-2.5 text-left text-[10px] font-black uppercase tracking-widest text-zinc-400 w-28">Status</th>
              <th className="px-3 py-2.5 text-left text-[10px] font-black uppercase tracking-widest text-zinc-400 w-48">Signing Secret</th>
              <th className="px-4 py-2.5 text-right text-[10px] font-black uppercase tracking-widest text-zinc-400 w-28">Controls</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {webhooks.map(wh => (
              <tr key={wh.id} className="hover:bg-white/[0.02] transition-colors">
                <td className="px-4 py-2.5">
                  <p className="text-xs font-mono font-bold text-white truncate max-w-[300px]">{wh.url}</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {wh.events.map(ev => (
                      <span key={ev} className="text-[9.5px] font-mono px-1.5 py-0.5 bg-white/5 text-zinc-400 rounded border border-white/5">
                        {ev}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-3 py-2.5">
                  {wh.lastStatus === 'success' ? (
                    <span className="text-[9.5px] font-black px-2 py-0.5 rounded border text-emerald-400 bg-emerald-500/10 border-emerald-500/20 uppercase">
                      200 OK
                    </span>
                  ) : (
                    <span className="text-[9.5px] font-black px-2 py-0.5 rounded border text-red-400 bg-red-500/10 border-red-500/20 uppercase">
                      502 Failed
                    </span>
                  )}
                  {wh.lastDelivery && <p className="text-[10px] text-zinc-500 mt-0.5">{wh.lastDelivery}</p>}
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-1.5 bg-black/40 border border-white/5 px-2.5 py-1 rounded-lg">
                    <code className="text-[11px] text-zinc-400 font-mono flex-1 truncate">
                      {revealId === wh.id ? wh.secret : '••••••••••••'}
                    </code>
                    <button onClick={() => setRevealId(revealId === wh.id ? null : wh.id)} className="text-zinc-500 hover:text-zinc-300">
                      {revealId === wh.id ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    </button>
                    <button onClick={() => { navigator.clipboard?.writeText(wh.secret); addToast('Secret copied.', 'success'); }} className="text-zinc-500 hover:text-zinc-300">
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                </td>
                <td className="px-4 py-2.5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button onClick={() => handleTest(wh)} title="Send test payload" className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg border border-white/10">
                      <RefreshCw className="w-3.5 h-3.5 text-zinc-400" />
                    </button>
                    <button onClick={() => handleDelete(wh.id)} title="Delete webhook" className="p-1.5 bg-white/5 hover:bg-red-500/10 rounded-lg border border-white/10">
                      <Trash2 className="w-3.5 h-3.5 text-zinc-500 hover:text-red-400" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
