'use client';

import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Save, User, Mail, Phone, MapPin, Briefcase, DollarSign } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { useEntitlements } from '@/lib/useEntitlements';
import { PlanLockBadge } from '@/components/billing/PlanGate';

interface EditableFields {
  id: string;
  name: string;
  role: string;
  email: string;
  phone?: string;
  location?: string;
  vendorSplit?: string;
}

interface Props {
  open: boolean;
  vendor: EditableFields | null;
  onClose: () => void;
  onSaved: (v: EditableFields) => void;
}

export default function EditVendorSlideOver({ open, vendor, onClose, onSaved }: Props) {
  const { addToast } = useAppStore();
  const { has } = useEntitlements();
  const canSplit = has('vendor_payout_splits');
  const [form, setForm] = useState<EditableFields>({ id: '', name: '', role: '', email: '' });

  useEffect(() => {
    if (!vendor) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) setForm({ ...vendor });
    });
    return () => { cancelled = true; };
  }, [vendor]);

  const handleSave = () => {
    if (!form.name.trim() || !form.email.trim()) {
      addToast('Name and email are required.', 'error');
      return;
    }
    onSaved(form);
    addToast(`✅ ${form.name} updated.`, 'success');
    onClose();
  };

  const field = (
    id: keyof EditableFields,
    label: string,
    icon: React.ElementType,
    placeholder: string,
    type = 'text',
  ) => {
    const Icon = icon;
    return (
      <div>
        <label className="block text-xs font-bold text-zinc-400 mb-1.5">{label}</label>
        <div className="relative">
          <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500 pointer-events-none" />
          <input
            type={type}
            value={(form[id as keyof EditableFields] as string) ?? ''}
            onChange={e => setForm(prev => ({ ...prev, [id]: e.target.value }))}
            placeholder={placeholder}
            className="w-full bg-black/40 border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50"
          />
        </div>
      </div>
    );
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed right-0 top-0 h-full w-full max-w-md bg-[#0f0f0f] border-l border-white/10 z-50 flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
              <div>
                <h2 className="text-base font-black text-white">Edit Vendor</h2>
                <p className="text-xs text-zinc-500 mt-0.5">{vendor?.name}</p>
              </div>
              <button onClick={onClose} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
              {field('name',        'Vendor Name',     User,       'Elite Catering NY')}
              {field('role',        'Category / Role', Briefcase,  'Catering')}
              {field('email',       'Email',           Mail,       'contact@vendor.com', 'email')}
              {field('phone',       'Phone',           Phone,      '555-0201', 'tel')}
              {field('location',    'Location',        MapPin,     'New York, NY')}
              {canSplit ? (
                field('vendorSplit', 'Vendor Split ($)', DollarSign, 'e.g. 2500 or 15%')
              ) : (
                /* Payout splits are an A1 capability. Shown but disabled so the
                   feature is discoverable; the API rejects it regardless. */
                <div>
                  <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-zinc-500">
                    Vendor Split ($) <PlanLockBadge />
                  </label>
                  <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2.5">
                    <DollarSign className="h-4 w-4 shrink-0 text-zinc-600" aria-hidden="true" />
                    <input
                      disabled
                      value=""
                      placeholder="Upgrade to A1 to set payout splits"
                      aria-label="Vendor Split (requires the A1 plan)"
                      className="w-full cursor-not-allowed bg-transparent text-sm text-zinc-500 placeholder:text-zinc-600 outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-5 border-t border-white/10 flex gap-3">
              <button onClick={handleSave}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/25">
                <Save className="w-4 h-4" /> Save Changes
              </button>
              <button onClick={onClose} className="py-2.5 px-4 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-xl text-sm font-medium transition-all border border-white/10">
                Cancel
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
