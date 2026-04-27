'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X, UserPlus, User, Mail, Phone, DollarSign, Send } from 'lucide-react';
import { useState } from 'react';

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  level: string;
  status: 'Active' | 'Onboarding' | 'Inactive';
  payType: 'Hourly' | 'Flat-Rate' | 'Salary';
  payRate: string;
  onboarded: number;
  startDate: string;
  onboardingChecklist: { label: string; done: boolean }[];
  stripeAccountId?: string;
  stripeCustomerId?: string;
}

const DEFAULT_CHECKLIST = [
  { label: 'W-4 Signed', done: false },
  { label: 'I-9 Verified', done: false },
  { label: 'Direct Deposit Set Up', done: false },
  { label: 'Emergency Contact Added', done: false },
  { label: 'Contract Signed', done: false },
  { label: 'ID Verified', done: false },
];

interface Props { isOpen: boolean; onClose: () => void; onAdd: (s: StaffMember) => void; }

export default function AddEmployeeModal({ isOpen, onClose, onAdd }: Props) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', role: 'Coordinator', level: 'Event Lead', payType: 'Hourly' as StaffMember['payType'], payRate: '' });
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd({
      id: Date.now().toString(), ...form, status: 'Onboarding', onboarded: 0,
      startDate: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      onboardingChecklist: DEFAULT_CHECKLIST.map(i => ({ ...i })),
    });
    setForm({ name: '', email: '', phone: '', role: 'Coordinator', level: 'Event Lead', payType: 'Hourly', payRate: '' });
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50" onClick={onClose} />
          <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }} transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
            <div className="w-full max-w-lg bg-[#111] border border-white/10 rounded-2xl shadow-2xl pointer-events-auto">
              <div className="flex items-center justify-between p-6 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
                    <UserPlus className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Add New Employee</h2>
                    <p className="text-xs text-zinc-500">An invite link will be sent to their email.</p>
                  </div>
                </div>
                <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-zinc-500 hover:text-white transition-colors"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2 space-y-1.5">
                    <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Full Name *</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input required value={form.name} onChange={set('name')} type="text" placeholder="e.g. Jordan Lee"
                        className="w-full bg-black/40 border border-white/10 rounded-lg pl-10 pr-4 py-2.5 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/60" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Email *</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input required value={form.email} onChange={set('email')} type="email" placeholder="jordan@example.com"
                        className="w-full bg-black/40 border border-white/10 rounded-lg pl-10 pr-4 py-2.5 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/60" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Phone</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input value={form.phone} onChange={set('phone')} type="tel" placeholder="(555) 000-0000"
                        className="w-full bg-black/40 border border-white/10 rounded-lg pl-10 pr-4 py-2.5 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/60" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Role *</label>
                    <select required value={form.role} onChange={set('role')} className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2.5 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/60 appearance-none">
                      <option>Coordinator</option><option>Planner</option><option>Event Staff</option><option>DJ</option><option>Vendor</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Level</label>
                    <select value={form.level} onChange={set('level')} className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2.5 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/60 appearance-none">
                      <option>Event Lead</option><option>Co-Supervisor / Trainer</option><option>Execution</option><option>Part-Time</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Pay Type *</label>
                    <select required value={form.payType} onChange={set('payType')} className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2.5 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/60 appearance-none">
                      <option>Hourly</option><option>Flat-Rate</option><option>Salary</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Pay Rate</label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input value={form.payRate} onChange={set('payRate')} type="text"
                        placeholder={form.payType === 'Salary' ? 'Annual' : form.payType === 'Hourly' ? '25/hr' : 'Per event'}
                        className="w-full bg-black/40 border border-white/10 rounded-lg pl-10 pr-4 py-2.5 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/60" />
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-xl bg-indigo-500/5 border border-indigo-500/20">
                  <Send className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
                  <p className="text-xs text-zinc-400">An invite email will be sent to <span className="text-indigo-300 font-medium">{form.email || 'their email'}</span> with a secure onboarding link.</p>
                </div>
                <div className="flex gap-3 pt-1">
                  <button type="button" onClick={onClose} className="flex-1 py-2.5 text-sm font-medium text-zinc-400 hover:text-white border border-white/10 hover:border-white/20 rounded-xl transition-all">Cancel</button>
                  <button type="submit" className="flex-1 py-2.5 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-all shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2">
                    <Send className="w-4 h-4" /> Send Invite & Add
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
