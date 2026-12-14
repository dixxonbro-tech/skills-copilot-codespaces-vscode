'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, User, Mail, Phone, Utensils, ChevronDown, AlertTriangle, Users } from 'lucide-react';
import { useState } from 'react';
import { useAppStore } from '@/lib/store';

const MEAL_OPTIONS = ['Standard', 'Vegetarian', 'Vegan', 'Gluten-Free', 'Kosher', 'Halal', 'No Preference'];

interface NewGuest { name: string; email: string; phone: string; meal: string; plusOne: boolean; plusOneName: string; table: string; notes: string; }
const EMPTY: NewGuest = { name: '', email: '', phone: '', meal: 'No Preference', plusOne: false, plusOneName: '', table: '', notes: '' };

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
      {error && <p className="flex items-center gap-1 text-[10px] text-rose-400 mt-1"><AlertTriangle className="w-3 h-3" />{error}</p>}
    </div>
  );
}

interface Props {
  open: boolean;
  onClose: () => void;
  onAdded: (guest: NewGuest & { id: string; status: string }) => void;
}

export default function AddGuestSlideOver({ open, onClose, onAdded }: Props) {
  const { addToast } = useAppStore();
  const [form, setForm] = useState<NewGuest>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof NewGuest, string>>>({});
  const [saving, setSaving] = useState(false);

  const set = (key: keyof NewGuest, value: string | boolean) => {
    setForm(p => ({ ...p, [key]: value }));
    setErrors(p => { const n = { ...p }; delete n[key]; return n; });
  };

  const validate = () => {
    const e: typeof errors = {};
    if (!form.name.trim()) e.name = 'Guest name is required';
    if (form.email && !/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email';
    if (form.plusOne && !form.plusOneName.trim()) e.plusOneName = '+1 name required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      await new Promise(r => setTimeout(r, 800));
      onAdded({ ...form, id: `guest_${Date.now()}`, status: 'pending' });
      setForm(EMPTY); setErrors({}); onClose();
      addToast(`✅ ${form.name} added to guest list!`, 'success');
    } catch {
      addToast('Failed to add guest.', 'error');
    } finally { setSaving(false); }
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
            <div className="flex items-center justify-between px-6 py-5 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-500/15 border border-blue-500/25 flex items-center justify-center">
                  <User className="w-4 h-4 text-blue-400" />
                </div>
                <div><h2 className="text-sm font-black text-white">Add Guest</h2><p className="text-[10px] text-zinc-600">Add to event guest list</p></div>
              </div>
              <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-500 hover:text-white transition-all"><X className="w-4 h-4" /></button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
              <Field label="Full Name *" error={errors.name}>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-600" />
                  <input type="text" value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Sarah Johnson"
                    className={`w-full bg-black/40 border ${errors.name ? 'border-rose-500/50' : 'border-white/10'} focus:border-indigo-500/50 rounded-xl pl-9 pr-4 py-2.5 text-sm text-zinc-200 focus:outline-none`} />
                </div>
              </Field>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Email" error={errors.email}>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-600" />
                    <input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="email@example.com"
                      className={`w-full bg-black/40 border ${errors.email ? 'border-rose-500/50' : 'border-white/10'} focus:border-indigo-500/50 rounded-xl pl-9 pr-4 py-2.5 text-sm text-zinc-200 focus:outline-none`} />
                  </div>
                </Field>
                <Field label="Phone">
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-600" />
                    <input type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="(555) 000-0000"
                      className="w-full bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-xl pl-9 pr-4 py-2.5 text-sm text-zinc-200 focus:outline-none" />
                  </div>
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Meal Preference">
                  <div className="relative">
                    <Utensils className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-600" />
                    <select value={form.meal} onChange={e => set('meal', e.target.value)}
                      className="w-full appearance-none bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-xl pl-9 pr-10 py-2.5 text-sm text-zinc-200 focus:outline-none">
                      {MEAL_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 pointer-events-none" />
                  </div>
                </Field>
                <Field label="Table">
                  <input type="text" value={form.table} onChange={e => set('table', e.target.value)} placeholder="e.g. Table 4"
                    className="w-full bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:outline-none" />
                </Field>
              </div>

              <div>
                <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2 block">Plus One (+1)</label>
                <button onClick={() => set('plusOne', !form.plusOne)}
                  className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl border transition-all ${form.plusOne ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300' : 'bg-black/30 border-white/5 text-zinc-500 hover:border-white/10'}`}>
                  <Users className="w-4 h-4" />
                  <span className="text-sm font-semibold flex-1 text-left">{form.plusOne ? 'Bringing a +1' : 'No +1'}</span>
                  <div className={`relative w-9 h-5 rounded-full transition-all ${form.plusOne ? 'bg-indigo-600' : 'bg-zinc-700'}`}>
                    <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${form.plusOne ? 'translate-x-4' : ''}`} />
                  </div>
                </button>
                <AnimatePresence>
                  {form.plusOne && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden mt-3">
                      <Field label="+1 Name *" error={errors.plusOneName}>
                        <input type="text" value={form.plusOneName} onChange={e => set('plusOneName', e.target.value)} placeholder="+1's full name"
                          className={`w-full bg-black/40 border ${errors.plusOneName ? 'border-rose-500/50' : 'border-white/10'} focus:border-indigo-500/50 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:outline-none`} />
                      </Field>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <Field label="Notes">
                <textarea value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="VIP status, accessibility needs, seating requests…" rows={3}
                  className="w-full bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:outline-none resize-none" />
              </Field>
            </div>

            <div className="px-6 py-5 border-t border-white/10 flex gap-3 shrink-0">
              <button onClick={onClose} className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 rounded-xl text-sm font-bold transition-all">Cancel</button>
              <button onClick={handleSubmit} disabled={saving}
                className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 disabled:opacity-70">
                {saving ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Adding…</> : <><Save className="w-3.5 h-3.5" />Add Guest</>}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
