'use client';

import { useState } from 'react';
import { Building, Save, RotateCcw, Lock, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useAppStore } from '@/lib/store';

export default function BusinessPage() {
  const { addToast } = useAppStore();
  const [saved, setSaved] = useState(false);

  const [form, setForm] = useState({
    legalName: 'upQue Events LLC',
    dbaName: 'upQue Productions',
    structure: 'LLC',
    ein: '84-3920148',
    regState: 'Delaware',
    email: 'ops@upque.app',
    phone: '(555) 234-8900',
    website: 'https://upque.app',
    timezone: 'America/New_York',
    street: '450 Lexington Ave, Suite 1400',
    cityState: 'New York, NY',
    zip: '10017',
    country: 'United States',
    category: 'Full-Service Event Production',
    taxRate: '8.25',
    depositPct: '50',
    paymentTerms: 'Net 14',
    currency: 'USD ($)',
    coiVerified: true,
    autoTax: true,
    requireContractSig: true,
  });

  const update = <K extends keyof typeof form>(key: K, val: (typeof form)[K]) => {
    setForm(prev => ({ ...prev, [key]: val }));
  };

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    addToast('✅ Business registration & operational defaults saved.', 'success');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-3">
      {/* Compact Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
        <div>
          <h1 className="text-xl font-black text-white flex items-center gap-2 leading-tight">
            <Building className="w-5 h-5 text-indigo-400" /> Business Information
          </h1>
          <p className="text-xs text-zinc-500">Company legal entity, headquarters address, tax identifiers, and contract billing defaults.</p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/[0.03] border border-white/10 text-[11px] font-mono text-zinc-400">
            <Lock className="w-3 h-3 text-indigo-400" /> ID: ZYN-7839-4A
          </span>
          <button
            onClick={() => addToast('Changes reverted.', 'info')}
            className="px-3 py-1.5 rounded-xl text-xs font-bold border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-zinc-400 hover:text-white flex items-center gap-1.5 transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
          <button
            onClick={handleSave}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              saved ? 'bg-emerald-500 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-500/20'
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            {saved ? 'Saved!' : 'Save Business Info'}
          </button>
        </div>
      </div>

      {/* 2-Column Compact Role-Permissions-Style Grouped Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-start">
        {/* Left Table: Entity & Contact Registry */}
        <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Entity & Contact Registry</span>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400">
              <CheckCircle2 className="w-3 h-3" /> Verified Entity
            </span>
          </div>

          <div className="divide-y divide-white/5">
            <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
              Legal & Tax Profile
            </div>

            <div className="px-4 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <label className="text-xs font-medium text-zinc-300">Legal Entity Name</label>
              <input
                type="text"
                value={form.legalName}
                onChange={e => update('legalName', e.target.value)}
                className="sm:w-56 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
              />
            </div>

            <div className="px-4 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <label className="text-xs font-medium text-zinc-300">DBA / Trade Name</label>
              <input
                type="text"
                value={form.dbaName}
                onChange={e => update('dbaName', e.target.value)}
                className="sm:w-56 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
              />
            </div>

            <div className="px-4 py-2 flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-zinc-300">Entity Structure</label>
              <select
                value={form.structure}
                onChange={e => update('structure', e.target.value)}
                className="w-44 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
              >
                <option value="LLC">LLC</option>
                <option value="S-Corp">S-Corporation</option>
                <option value="C-Corp">C-Corporation</option>
                <option value="Sole Proprietor">Sole Proprietorship</option>
                <option value="Partnership">Partnership</option>
              </select>
            </div>

            <div className="px-4 py-2 flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-zinc-300">EIN / Federal Tax ID</label>
              <input
                type="text"
                value={form.ein}
                onChange={e => update('ein', e.target.value)}
                className="w-44 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs font-mono text-zinc-200 focus:outline-none"
              />
            </div>

            <div className="px-4 py-2 flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-zinc-300">Registration State</label>
              <input
                type="text"
                value={form.regState}
                onChange={e => update('regState', e.target.value)}
                className="w-44 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
              />
            </div>

            <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
              Primary Operations Contact
            </div>

            <div className="px-4 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <label className="text-xs font-medium text-zinc-300">Operations Email</label>
              <input
                type="email"
                value={form.email}
                onChange={e => update('email', e.target.value)}
                className="sm:w-56 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
              />
            </div>

            <div className="px-4 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <label className="text-xs font-medium text-zinc-300">Dispatch / Support Phone</label>
              <input
                type="tel"
                value={form.phone}
                onChange={e => update('phone', e.target.value)}
                className="sm:w-56 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
              />
            </div>

            <div className="px-4 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <label className="text-xs font-medium text-zinc-300">Public Website</label>
              <input
                type="url"
                value={form.website}
                onChange={e => update('website', e.target.value)}
                className="sm:w-56 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs text-indigo-300 focus:outline-none"
              />
            </div>

            <div className="px-4 py-2 flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-zinc-300">Agency Timezone</label>
              <select
                value={form.timezone}
                onChange={e => update('timezone', e.target.value)}
                className="w-48 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
              >
                <option value="America/New_York">Eastern Time (ET)</option>
                <option value="America/Chicago">Central Time (CT)</option>
                <option value="America/Denver">Mountain Time (MT)</option>
                <option value="America/Los_Angeles">Pacific Time (PT)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Right Table: Headquarters & Financial/Contract Defaults */}
        <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Headquarters & Contract Defaults</span>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-400">
              <ShieldCheck className="w-3 h-3" /> Auto-Applied to BEOs
            </span>
          </div>

          <div className="divide-y divide-white/5">
            <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
              Headquarters Address
            </div>

            <div className="px-4 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <label className="text-xs font-medium text-zinc-300">Street & Suite</label>
              <input
                type="text"
                value={form.street}
                onChange={e => update('street', e.target.value)}
                className="sm:w-56 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
              />
            </div>

            <div className="px-4 py-2 flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-zinc-300">City & State</label>
              <input
                type="text"
                value={form.cityState}
                onChange={e => update('cityState', e.target.value)}
                className="w-44 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
              />
            </div>

            <div className="px-4 py-2 flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-zinc-300">Postal Code / Country</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={form.zip}
                  onChange={e => update('zip', e.target.value)}
                  className="w-20 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none"
                />
                <input
                  type="text"
                  value={form.country}
                  onChange={e => update('country', e.target.value)}
                  className="w-28 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
                />
              </div>
            </div>

            <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
              Invoicing & Operational Rules
            </div>

            <div className="px-4 py-2 flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-zinc-300">Primary Service Line</label>
              <select
                value={form.category}
                onChange={e => update('category', e.target.value)}
                className="w-48 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
              >
                <option value="Full-Service Event Production">Full-Service Production</option>
                <option value="Wedding & Luxury Planning">Wedding & Luxury Planning</option>
                <option value="DJ & Live Entertainment">DJ & Live Entertainment</option>
                <option value="Corporate & Experiential">Corporate & Experiential</option>
              </select>
            </div>

            <div className="px-4 py-2 flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-zinc-300">Default Sales Tax / Retainer %</label>
              <div className="flex items-center gap-1.5">
                <div className="relative">
                  <input
                    type="text"
                    value={form.taxRate}
                    onChange={e => update('taxRate', e.target.value)}
                    className="w-20 bg-black/40 border border-white/10 rounded-lg pl-2.5 pr-6 py-1.5 text-xs font-mono text-white focus:outline-none"
                  />
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-zinc-500">%</span>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    value={form.depositPct}
                    onChange={e => update('depositPct', e.target.value)}
                    className="w-20 bg-black/40 border border-white/10 rounded-lg pl-2.5 pr-6 py-1.5 text-xs font-mono text-indigo-300 focus:outline-none"
                  />
                  <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[9px] text-zinc-500">dep</span>
                </div>
              </div>
            </div>

            <div className="px-4 py-2 flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-zinc-300">Payment Terms & Currency</label>
              <div className="flex items-center gap-1.5">
                <select
                  value={form.paymentTerms}
                  onChange={e => update('paymentTerms', e.target.value)}
                  className="w-24 bg-black/40 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none"
                >
                  <option value="Due on Receipt">On Receipt</option>
                  <option value="Net 7">Net 7</option>
                  <option value="Net 14">Net 14</option>
                  <option value="Net 30">Net 30</option>
                </select>
                <select
                  value={form.currency}
                  onChange={e => update('currency', e.target.value)}
                  className="w-24 bg-black/40 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none"
                >
                  <option value="USD ($)">USD ($)</option>
                  <option value="EUR (€)">EUR (€)</option>
                  <option value="GBP (£)">GBP (£)</option>
                  <option value="CAD ($)">CAD ($)</option>
                </select>
              </div>
            </div>

            {/* Compact Toggle Rows */}
            {([
              { key: 'coiVerified',        label: 'Liability COI on File ($2M Aggregate)' },
              { key: 'autoTax',            label: 'Auto-Calculate Local Venue Tax on Proposals' },
              { key: 'requireContractSig', label: 'Require Counter-Signature Before Event Lock' },
            ] as const).map(item => (
              <div key={item.key} className="px-4 py-2 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-zinc-300">{item.label}</span>
                <button
                  onClick={() => update(item.key, !form[item.key])}
                  className={`w-9 h-5 rounded-full transition-all relative shrink-0 ${form[item.key] ? 'bg-indigo-600' : 'bg-white/10'}`}
                >
                  <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${form[item.key] ? 'left-4.5' : 'left-0.5'}`} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
