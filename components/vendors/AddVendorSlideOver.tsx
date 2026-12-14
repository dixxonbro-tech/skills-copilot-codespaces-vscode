'use client';

/**
 * AddVendorSlideOver — slide-in panel for adding a new vendor.
 * Covers: Name, category, email, phone, location, tier, notes.
 * On submit: validates → shows confirm → writes to local state
 * (Supabase insert wired when tables exist).
 */

import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Users2, Mail, Phone, MapPin, ChevronDown, Check, AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import { useAppStore } from '@/lib/store';

const CATEGORIES = ['Venue', 'Catering', 'DJ / Music', 'Photography', 'Videography', 'Florals', 'Lighting & AV', 'Transportation', 'Hair & Makeup', 'Decor', 'Photo Booth', 'Security', 'Other'];
const TIERS = ['Preferred', 'Verified', 'Pending'] as const;
type Tier = typeof TIERS[number];

interface NewVendor {
  name: string;
  category: string;
  email: string;
  phone: string;
  location: string;
  tier: Tier;
  notes: string;
}

const EMPTY: NewVendor = { name: '', category: '', email: '', phone: '', location: '', tier: 'Pending', notes: '' };

interface FieldProps {
  label: string;
  error?: string;
  children: React.ReactNode;
}

function Field({ label, error, children }: FieldProps) {
  return (
    <div>
      <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5 block">{label}</label>
      {children}
      {error && (
        <p className="flex items-center gap-1 text-[10px] text-rose-400 mt-1">
          <AlertTriangle className="w-3 h-3" />{error}
        </p>
      )}
    </div>
  );
}

interface Props {
  open: boolean;
  onClose: () => void;
  onAdded: (vendor: NewVendor & { id: string }) => void;
}

export default function AddVendorSlideOver({ open, onClose, onAdded }: Props) {
  const { addToast } = useAppStore();
  const [form, setForm] = useState<NewVendor>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof NewVendor, string>>>({});
  const [saving, setSaving] = useState(false);

  const set = (key: keyof NewVendor, value: string) => {
    setForm(p => ({ ...p, [key]: value }));
    setErrors(p => { const n = { ...p }; delete n[key]; return n; });
  };

  const validate = () => {
    const e: typeof errors = {};
    if (!form.name.trim())    e.name = 'Vendor name is required';
    if (!form.category)       e.category = 'Select a category';
    if (!form.email.trim())   e.email = 'Email is required';
    if (form.email && !/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      // Supabase insert would go here:
      // const { data, error } = await getSupabase().from('vendors').insert({ ...form }).select().single();
      await new Promise(r => setTimeout(r, 900)); // simulate network
      const newVendor = { ...form, id: `vendor_${Date.now()}` };
      onAdded(newVendor);
      setForm(EMPTY);
      setErrors({});
      onClose();
      addToast(`✅ ${form.name} added to your vendor roster!`, 'success');
    } catch {
      addToast('Failed to add vendor. Please try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="bd" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" onClick={onClose} />

          <motion.div key="panel"
            initial={{ x: '100%', opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: '100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 z-50 h-full w-full max-w-md bg-[#0d0d14] border-l border-white/10 shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center">
                  <Users2 className="w-4 h-4 text-amber-400" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-white">Add Vendor</h2>
                  <p className="text-[10px] text-zinc-600">Add to your agency roster</p>
                </div>
              </div>
              <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-500 hover:text-white transition-all">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">

              <Field label="Vendor / Company Name *" error={errors.name}>
                <input
                  type="text" value={form.name} onChange={e => set('name', e.target.value)}
                  placeholder="e.g. Bloom Florals NYC"
                  className={`w-full bg-black/40 border ${errors.name ? 'border-rose-500/50' : 'border-white/10'} focus:border-indigo-500/50 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:outline-none transition-colors`}
                />
              </Field>

              <Field label="Category *" error={errors.category}>
                <div className="relative">
                  <select
                    value={form.category} onChange={e => set('category', e.target.value)}
                    className={`w-full appearance-none bg-black/40 border ${errors.category ? 'border-rose-500/50' : 'border-white/10'} focus:border-indigo-500/50 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:outline-none transition-colors pr-10`}
                  >
                    <option value="">Select category…</option>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 pointer-events-none" />
                </div>
              </Field>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Email *" error={errors.email}>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-600" />
                    <input
                      type="email" value={form.email} onChange={e => set('email', e.target.value)}
                      placeholder="contact@vendor.com"
                      className={`w-full bg-black/40 border ${errors.email ? 'border-rose-500/50' : 'border-white/10'} focus:border-indigo-500/50 rounded-xl pl-9 pr-4 py-2.5 text-sm text-zinc-200 focus:outline-none transition-colors`}
                    />
                  </div>
                </Field>
                <Field label="Phone">
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-600" />
                    <input
                      type="tel" value={form.phone} onChange={e => set('phone', e.target.value)}
                      placeholder="(555) 000-0000"
                      className="w-full bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-xl pl-9 pr-4 py-2.5 text-sm text-zinc-200 focus:outline-none transition-colors"
                    />
                  </div>
                </Field>
              </div>

              <Field label="Location / Service Area">
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-600" />
                  <input
                    type="text" value={form.location} onChange={e => set('location', e.target.value)}
                    placeholder="e.g. New York, NY"
                    className="w-full bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-xl pl-9 pr-4 py-2.5 text-sm text-zinc-200 focus:outline-none transition-colors"
                  />
                </div>
              </Field>

              <Field label="Roster Tier">
                <div className="flex gap-2">
                  {TIERS.map(t => (
                    <button
                      key={t}
                      onClick={() => set('tier', t)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${
                        form.tier === t
                          ? t === 'Preferred' ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                          : t === 'Verified'  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                          :                     'bg-zinc-500/20 border-zinc-500/40 text-zinc-300'
                          : 'bg-black/20 border-white/5 text-zinc-600 hover:border-white/15'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </Field>

              <Field label="Internal Notes">
                <textarea
                  value={form.notes} onChange={e => set('notes', e.target.value)}
                  placeholder="Pricing notes, relationship history, special requirements…"
                  rows={4}
                  className="w-full bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:outline-none transition-colors resize-none"
                />
              </Field>
            </div>

            {/* Footer */}
            <div className="px-6 py-5 border-t border-white/10 flex gap-3 shrink-0">
              <button onClick={onClose} className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 rounded-xl text-sm font-bold transition-all">
                Cancel
              </button>
              <button
                onClick={handleSubmit} disabled={saving}
                className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {saving
                  ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Adding…</>
                  : <><Save className="w-3.5 h-3.5" />Add Vendor</>}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
