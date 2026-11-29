'use client';

import { useState, Fragment } from 'react';
import { Palette, Eye, Save, RotateCcw, Upload, Sparkles, Check } from 'lucide-react';
import { LogoIcon } from '@/components/ui/LogoIcon';
import { BrandName } from '@/components/ui/BrandName';
import { useAppStore } from '@/lib/store';

type SurfaceKey = 'portal' | 'proposals' | 'emails' | 'widget';

interface SurfaceRule {
  id: string;
  label: string;
  group: string;
}

const SURFACE_RULES: SurfaceRule[] = [
  { id: 'show_logo',      label: 'Display Agency Logo Mark',   group: 'Header & Marks' },
  { id: 'accent_tint',    label: 'Apply Primary Accent Tint',  group: 'Header & Marks' },
  { id: 'custom_domain',  label: 'Use Custom Vanity Domain',   group: 'Domain & Routing' },
  { id: 'footer_sig',     label: 'Custom Footer Signature',    group: 'Footer & Attribution' },
  { id: 'hide_upque',     label: 'White-Label (Hide upQue)',   group: 'Footer & Attribution' },
];

const SURFACES: { key: SurfaceKey; label: string; color: string }[] = [
  { key: 'portal',    label: 'Client Portal', color: 'text-indigo-400' },
  { key: 'proposals', label: 'Proposals/PDF', color: 'text-emerald-400' },
  { key: 'emails',    label: 'Auto Emails',   color: 'text-purple-400' },
  { key: 'widget',    label: 'Embed Widget',  color: 'text-amber-400' },
];

type SurfaceMatrix = Record<string, Record<SurfaceKey, boolean>>;

const DEFAULT_SURFACE_MATRIX: SurfaceMatrix = {
  show_logo:     { portal: true,  proposals: true,  emails: true,  widget: true  },
  accent_tint:   { portal: true,  proposals: true,  emails: true,  widget: true  },
  custom_domain: { portal: true,  proposals: false, emails: true,  widget: false },
  footer_sig:    { portal: true,  proposals: true,  emails: true,  widget: false },
  hide_upque:    { portal: false, proposals: true,  emails: false, widget: false },
};

const COLOR_PRESETS = [
  { name: 'Electric Indigo', hex: '#4F46E5' },
  { name: 'Royal Violet',    hex: '#7C3AED' },
  { name: 'Emerald Pulse',   hex: '#10B981' },
  { name: 'Cyan Wave',       hex: '#06B6D4' },
  { name: 'Amber Gold',      hex: '#F59E0B' },
  { name: 'Rose Neon',       hex: '#F43F5E' },
];

export default function BrandingPage() {
  const { addToast } = useAppStore();
  const [brandName, setBrandName] = useState('upQue Events LLC');
  const [tagline, setTagline] = useState('Events Coordinated Elegantly');
  const [subdomain, setSubdomain] = useState('luxe.upque.app');
  const [primaryColor, setPrimaryColor] = useState('#4F46E5');
  const [secondaryColor, setSecondaryColor] = useState('#7C3AED');
  const [themeMode, setThemeMode] = useState<'dark-glass' | 'midnight' | 'contrast'>('dark-glass');
  const [fontPair, setFontPair] = useState<'inter' | 'jakarta' | 'geist'>('inter');
  const [matrix, setMatrix] = useState<SurfaceMatrix>(DEFAULT_SURFACE_MATRIX);
  const [saved, setSaved] = useState(false);

  const toggleCell = (ruleId: string, surface: SurfaceKey) => {
    setMatrix(prev => ({
      ...prev,
      [ruleId]: { ...prev[ruleId], [surface]: !prev[ruleId][surface] },
    }));
  };

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    addToast('✅ Brand settings & surface matrix saved.', 'success');
  };

  const handleReset = () => {
    setBrandName('upQue Events LLC');
    setTagline('Events Coordinated Elegantly');
    setPrimaryColor('#4F46E5');
    setSecondaryColor('#7C3AED');
    setThemeMode('dark-glass');
    setFontPair('inter');
    setMatrix(DEFAULT_SURFACE_MATRIX);
    addToast('Brand settings reset to defaults.', 'info');
  };

  const groups = [...new Set(SURFACE_RULES.map(r => r.group))];

  return (
    <div className="max-w-6xl mx-auto space-y-3">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
        <div>
          <h1 className="text-xl font-black text-white flex items-center gap-2 leading-tight">
            <Palette className="w-5 h-5 text-indigo-400" /> Brand Settings
          </h1>
          <p className="text-xs text-zinc-500">Configure your agency logo mark, color system, and client-facing brand visibility matrix.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleReset}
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
            {saved ? 'Saved!' : 'Save Branding'}
          </button>
        </div>
      </div>

      {/* 2-Column Desktop Matrix Layout (fits single screen) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        {/* Left Column: Compact Grouped Identity & Palette Table */}
        <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Brand Configuration</span>
            <span className="text-[10px] font-mono text-indigo-400">Active Theme</span>
          </div>

          <div className="divide-y divide-white/5">
            {/* Group: Identity */}
            <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
              Identity & Marks
            </div>

            {/* Logo Row */}
            <div className="px-4 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl overflow-hidden bg-[#0d0d0f] ring-1 ring-indigo-500/50 flex items-center justify-center shrink-0">
                  <LogoIcon className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-zinc-200">Primary Logo Mark</p>
                  <p className="text-[10px] text-zinc-500 truncate">Arrow Q · 512×512 PNG/ICO</p>
                </div>
              </div>
              <button
                onClick={() => addToast('Logo uploader ready — drop a 512×512 PNG or SVG.', 'info')}
                className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-zinc-300 flex items-center gap-1.5 shrink-0 transition-all"
              >
                <Upload className="w-3 h-3 text-indigo-400" /> Replace
              </button>
            </div>

            {/* Brand Display Name */}
            <div className="px-4 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <label className="text-xs font-medium text-zinc-300">Brand Display Name</label>
              <input
                type="text"
                value={brandName}
                onChange={e => setBrandName(e.target.value)}
                className="sm:w-56 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
              />
            </div>

            {/* Tagline */}
            <div className="px-4 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <label className="text-xs font-medium text-zinc-300">Portal Tagline</label>
              <input
                type="text"
                value={tagline}
                onChange={e => setTagline(e.target.value)}
                className="sm:w-56 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
              />
            </div>

            {/* Portal Subdomain */}
            <div className="px-4 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <label className="text-xs font-medium text-zinc-300">Client Portal Domain</label>
              <input
                type="text"
                value={subdomain}
                onChange={e => setSubdomain(e.target.value)}
                className="sm:w-56 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs font-mono text-indigo-300 focus:outline-none"
              />
            </div>

            {/* Group: Color & Typography */}
            <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
              Color System & Typography
            </div>

            {/* Primary Color Swatches */}
            <div className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-zinc-300">Primary Brand Accent</p>
                <p className="text-[10px] text-zinc-500 font-mono">{primaryColor}</p>
              </div>
              <div className="flex items-center gap-1.5">
                {COLOR_PRESETS.map(c => (
                  <button
                    key={c.hex}
                    onClick={() => setPrimaryColor(c.hex)}
                    title={c.name}
                    className={`w-6 h-6 rounded-md border flex items-center justify-center transition-all ${
                      primaryColor === c.hex ? 'border-white scale-110' : 'border-white/15 opacity-75 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  >
                    {primaryColor === c.hex && <Check className="w-3 h-3 text-white" />}
                  </button>
                ))}
                <input
                  type="color"
                  value={primaryColor}
                  onChange={e => setPrimaryColor(e.target.value)}
                  className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
                  title="Custom hex color"
                />
              </div>
            </div>

            {/* Secondary Gradient Accent */}
            <div className="px-4 py-2 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-300">Secondary Gradient Accent</span>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono text-zinc-400">{secondaryColor}</span>
                <input
                  type="color"
                  value={secondaryColor}
                  onChange={e => setSecondaryColor(e.target.value)}
                  className="w-6 h-6 rounded cursor-pointer bg-transparent border border-white/10"
                />
              </div>
            </div>

            {/* Portal Surface Mode */}
            <div className="px-4 py-2 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-300">Portal Surface Style</span>
              <div className="flex items-center gap-1">
                {([
                  { id: 'dark-glass', label: 'Dark Glass' },
                  { id: 'midnight',   label: 'Midnight' },
                  { id: 'contrast',   label: 'Contrast' },
                ] as const).map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => setThemeMode(opt.id)}
                    className={`px-2.5 py-1 rounded-md text-[10.5px] font-bold border transition-all ${
                      themeMode === opt.id
                        ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300'
                        : 'bg-white/5 border-white/10 text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Typography */}
            <div className="px-4 py-2 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-300">UI Font Pairing</span>
              <div className="flex items-center gap-1">
                {([
                  { id: 'inter',   label: 'Inter' },
                  { id: 'jakarta', label: 'Jakarta' },
                  { id: 'geist',   label: 'Geist' },
                ] as const).map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => setFontPair(opt.id)}
                    className={`px-2.5 py-1 rounded-md text-[10.5px] font-bold border transition-all ${
                      fontPair === opt.id
                        ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300'
                        : 'bg-white/5 border-white/10 text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Surface Visibility Matrix + Live Badge Preview */}
        <div className="lg:col-span-6 space-y-3.5">
          {/* Role-Permissions-style Surface Matrix */}
          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0b0b10]">
            <table className="w-full min-w-[420px]">
              <thead className="border-b border-white/10 bg-white/[0.03]">
                <tr>
                  <th className="px-4 py-2.5 text-left text-[10px] font-black uppercase tracking-widest text-zinc-400">
                    Surface Visibility
                  </th>
                  {SURFACES.map(s => (
                    <th key={s.key} className={`px-2.5 py-2.5 text-center text-[10px] font-black uppercase tracking-widest ${s.color}`}>
                      {s.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {groups.map(group => (
                  <Fragment key={group}>
                    <tr className="border-t border-white/5 bg-white/[0.02]">
                      <td colSpan={5} className="px-4 py-1 text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
                        {group}
                      </td>
                    </tr>
                    {SURFACE_RULES.filter(r => r.group === group).map(rule => (
                      <tr key={rule.id} className="border-t border-white/5 hover:bg-white/[0.02] transition-colors">
                        <td className="px-4 py-2 text-xs text-zinc-300 font-medium">{rule.label}</td>
                        {SURFACES.map(s => {
                          const active = matrix[rule.id][s.key];
                          return (
                            <td key={s.key} className="px-2.5 py-2 text-center">
                              <button
                                onClick={() => toggleCell(rule.id, s.key)}
                                className={`w-6 h-6 rounded-md border flex items-center justify-center mx-auto transition-all ${
                                  active
                                    ? 'bg-emerald-500/20 border-emerald-500/30 hover:bg-emerald-500/30'
                                    : 'bg-white/5 border-white/10 hover:bg-white/10'
                                }`}
                              >
                                {active
                                  ? <Eye className="w-3 h-3 text-emerald-400" />
                                  : <div className="w-1.5 h-1.5 rounded-full bg-zinc-700" />}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>

          {/* Compact Live Client Header Preview */}
          <div className="rounded-2xl border border-white/10 bg-[#0b0b10] p-3.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-indigo-400" /> Live Portal Header Preview
              </span>
              <span className="text-[10px] font-mono text-zinc-500">{subdomain}</span>
            </div>
            <div
              className="rounded-xl border border-white/10 p-3 flex items-center justify-between gap-3"
              style={{
                background: `linear-gradient(135deg, ${primaryColor}18 0%, ${secondaryColor}12 50%, #09090c 100%)`,
              }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-8 h-8 rounded-xl overflow-hidden bg-[#0d0d0f] flex items-center justify-center shrink-0"
                  style={{ boxShadow: `0 0 0 1.5px ${primaryColor}` }}
                >
                  <LogoIcon className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{brandName}</p>
                  <p className="text-[10px] text-zinc-400 truncate">{tagline}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!matrix.hide_upque.portal && (
                  <span className="text-[9.5px] text-zinc-400 bg-black/40 border border-white/10 px-2 py-0.5 rounded-full">
                    Powered by <BrandName className="text-white" />
                  </span>
                )}
                <span
                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-white"
                  style={{ background: `linear-gradient(90deg, ${primaryColor}, ${secondaryColor})` }}
                >
                  Client Portal
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
