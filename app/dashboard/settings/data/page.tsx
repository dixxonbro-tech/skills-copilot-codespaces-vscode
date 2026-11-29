'use client';

import { useState } from 'react';
import { Download, Trash2, AlertTriangle, CheckCircle2, FileText, Database } from 'lucide-react';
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
    <div className="max-w-6xl mx-auto space-y-3">
      {/* Compact Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
        <div>
          <h1 className="text-xl font-black text-white flex items-center gap-2 leading-tight">
            <Database className="w-5 h-5 text-indigo-400" /> Data & Privacy
          </h1>
          <p className="text-xs text-zinc-500">Control your stored data archives, GDPR/CCPA consent preferences, and account deletion.</p>
        </div>
        <button
          onClick={handleExport}
          disabled={exportRequested}
          className={`px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto transition-all ${
            exportRequested
              ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400'
              : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-500/20'
          }`}
        >
          {exportRequested ? <><CheckCircle2 className="w-3.5 h-3.5" /> Export Requested</> : <><Download className="w-3.5 h-3.5" /> Export All Data</>}
        </button>
      </div>

      {/* 2-Column Compact Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-start">
        {/* Left Table: Stored Data Archive */}
        <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Stored Data Footprint</span>
            <span className="text-[10px] font-mono text-zinc-500">Total: 4.7 MB</span>
          </div>
          <div className="divide-y divide-white/5">
            {DATA_SECTIONS.map((s, i) => (
              <div key={i} className="flex items-center justify-between px-4 py-2.5">
                <div>
                  <p className="text-xs font-bold text-zinc-200">{s.label}</p>
                  <p className="text-[10.5px] text-zinc-500">{s.desc}</p>
                </div>
                <span className="text-xs text-zinc-400 font-mono bg-white/5 px-2 py-0.5 rounded border border-white/10">{s.size}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Table: Privacy Consent + Danger Deletion */}
        <div className="space-y-3.5">
          <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03]">
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Privacy & Compliance</span>
            </div>
            <div className="divide-y divide-white/5">
              {[
                { label: 'Analytics & Usage Telemetry', desc: 'Share anonymous usage statistics to improve upQue', val: analyticsConsent, set: setAnalyticsConsent },
                { label: 'Product & Marketing Updates', desc: 'Receive release notes, tips, and promotional emails', val: marketingConsent, set: setMarketingConsent },
              ].map(({ label, desc, val, set }) => (
                <div key={label} className="flex items-center justify-between px-4 py-2.5">
                  <div>
                    <p className="text-xs font-bold text-zinc-200">{label}</p>
                    <p className="text-[10.5px] text-zinc-500">{desc}</p>
                  </div>
                  <button
                    onClick={() => { set(!val); addToast(`${label} updated.`, 'success'); }}
                    className={`w-9 h-5 rounded-full transition-all relative shrink-0 ml-4 ${val ? 'bg-indigo-600' : 'bg-white/10'}`}
                  >
                    <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${val ? 'left-4.5' : 'left-0.5'}`} />
                  </button>
                </div>
              ))}
              <div className="px-4 py-2 flex flex-wrap gap-3 bg-white/[0.01]">
                {['Privacy Policy', 'Terms of Service', 'GDPR Rights', 'CCPA Rights'].map(link => (
                  <button
                    key={link}
                    onClick={() => addToast(`Opening ${link}…`, 'info')}
                    className="flex items-center gap-1 text-[11px] text-zinc-500 hover:text-zinc-300 transition-colors font-bold"
                  >
                    <FileText className="w-3 h-3" /> {link}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Compact Account Deletion Card */}
          <div className="rounded-2xl border border-red-500/20 bg-[#0b0b10] overflow-hidden">
            <div className="px-4 py-2 border-b border-red-500/15 bg-red-500/[0.04] flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
              <span className="text-[10px] font-black uppercase tracking-widest text-red-400">Permanent Account Deletion</span>
            </div>
            <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <p className="text-[11px] text-zinc-400">Type <span className="text-red-400 font-mono font-bold">DELETE</span> to permanently erase your account:</p>
              <div className="flex items-center gap-2 shrink-0">
                <input
                  value={deleteConfirm}
                  onChange={e => setDeleteConfirm(e.target.value)}
                  placeholder="DELETE"
                  className="w-28 bg-black/50 border border-red-500/25 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white placeholder:text-zinc-700 focus:outline-none focus:border-red-500/50"
                />
                <button
                  onClick={handleDelete}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-300 rounded-lg text-xs font-bold transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
