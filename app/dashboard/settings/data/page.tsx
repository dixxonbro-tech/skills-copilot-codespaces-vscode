'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, Download, Trash2, AlertTriangle, CheckCircle2, FileText } from 'lucide-react';
import { useAppStore } from '@/lib/store';

export default function DataPrivacyPage() {
  const { addToast } = useAppStore();
  const [analyticsConsent, setAnalyticsConsent] = useState(true);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [exportRequested, setExportRequested] = useState(false);

  const handleExport = () => {
    setExportRequested(true);
    addToast("📦 Export requested — you'll receive a download link within 24 hours.", 'success');
  };

  const handleDelete = () => {
    if (deleteConfirm !== 'DELETE') { addToast('Please type DELETE to confirm.', 'error'); return; }
    addToast("Account deletion request submitted. You'll receive a confirmation email.", 'info');
    setDeleteConfirm('');
  };

  const DATA_SECTIONS = [
    { label: 'Event Data',       desc: 'Events, timelines, guest lists, budgets, floor plans', size: '2.3 MB' },
    { label: 'Client Records',   desc: 'Client profiles, CRM leads, communication history',   size: '1.1 MB' },
    { label: 'Templates',        desc: 'Custom email and document templates',                  size: '0.4 MB' },
    { label: 'Vendor Data',      desc: 'Vendor profiles, contracts, and ratings',              size: '0.8 MB' },
    { label: 'Account Settings', desc: 'Profile, preferences, and integration configs',        size: '0.1 MB' },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-20">
      <div>
        <h1 className="text-2xl font-black text-white">Data & Privacy</h1>
        <p className="text-sm text-zinc-500 mt-1">Control your data, consent preferences, and account deletion.</p>
      </div>

      {/* Data stored */}
      <div>
        <h2 className="text-sm font-black text-zinc-400 uppercase tracking-widest mb-4">Your Data</h2>
        <div className="rounded-xl border border-white/10 overflow-hidden divide-y divide-white/5">
          {DATA_SECTIONS.map((s, i) => (
            <div key={i} className="flex items-center justify-between px-5 py-3">
              <div>
                <p className="text-sm font-bold text-white">{s.label}</p>
                <p className="text-xs text-zinc-500">{s.desc}</p>
              </div>
              <span className="text-xs text-zinc-600 font-mono">{s.size}</span>
            </div>
          ))}
        </div>
        <button onClick={handleExport} disabled={exportRequested}
          className={`mt-4 flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${exportRequested ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 cursor-default' : 'bg-white/5 hover:bg-white/10 border border-white/10 text-white'}`}>
          {exportRequested ? <><CheckCircle2 className="w-4 h-4" /> Export Requested</> : <><Download className="w-4 h-4" /> Export All My Data</>}
        </button>
      </div>

      {/* Consent toggles */}
      <div className="space-y-4">
        <h2 className="text-sm font-black text-zinc-400 uppercase tracking-widest">Privacy Preferences</h2>
        {[
          { label: 'Analytics & Usage Data',     desc: 'Help us improve Zyntune by sharing anonymous usage statistics',     val: analyticsConsent, set: setAnalyticsConsent },
          { label: 'Marketing Communications',   desc: 'Receive product updates, tips, and promotional emails from Zyntune', val: marketingConsent,  set: setMarketingConsent },
        ].map(({ label, desc, val, set }) => (
          <div key={label} className="flex items-center justify-between p-5 rounded-xl border border-white/10 bg-white/3">
            <div>
              <p className="text-sm font-bold text-white">{label}</p>
              <p className="text-xs text-zinc-500 mt-0.5">{desc}</p>
            </div>
            <button onClick={() => { set(!val); addToast(`${label} preference updated.`, 'success'); }}
              className={`w-11 h-6 rounded-full transition-all relative shrink-0 ml-4 ${val ? 'bg-indigo-600' : 'bg-white/10'}`}>
              <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all ${val ? 'left-6' : 'left-1'}`} />
            </button>
          </div>
        ))}
        <div className="flex flex-wrap gap-3 pt-2">
          {['Privacy Policy', 'Terms of Service', 'GDPR Rights', 'CCPA Rights'].map(link => (
            <button key={link} onClick={() => addToast(`Opening ${link}…`, 'info')}
              className="flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-300 transition-colors font-bold">
              <FileText className="w-3 h-3" /> {link}
            </button>
          ))}
        </div>
      </div>

      {/* Danger zone */}
      <div className="p-6 rounded-2xl border border-red-500/20 bg-red-500/5 space-y-4">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-red-400" />
          <h2 className="text-base font-black text-red-400">Danger Zone</h2>
        </div>
        <p className="text-xs text-zinc-400">Permanently delete your account and all associated data. This action is irreversible.</p>
        <div className="space-y-2">
          <label className="block text-xs font-bold text-zinc-400">Type <span className="text-red-400 font-mono">DELETE</span> to confirm</label>
          <input value={deleteConfirm} onChange={e => setDeleteConfirm(e.target.value)} placeholder="DELETE"
            className="w-full bg-black/40 border border-red-500/20 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-zinc-700 focus:outline-none focus:border-red-500/50" />
        </div>
        <button onClick={handleDelete}
          className="flex items-center gap-2 px-5 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-400 rounded-xl text-sm font-bold transition-all">
          <Trash2 className="w-4 h-4" /> Delete My Account
        </button>
      </div>
    </div>
  );
}
