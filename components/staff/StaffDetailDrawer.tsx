'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, Phone, Check, AlertCircle, Link as LinkIcon } from 'lucide-react';
import { StaffMember } from './AddEmployeeModal';

interface Props { staff: StaffMember | null; onClose: () => void; onUpdate: (s: StaffMember) => void; }

const initials = (name: string) => name.split(' ').map(n => n[0]).join('');

const gradients = ['from-indigo-500 to-purple-600', 'from-blue-500 to-cyan-500', 'from-emerald-500 to-teal-500', 'from-rose-500 to-pink-600', 'from-amber-500 to-orange-500'];
const getGradient = (id: string) => gradients[parseInt(id) % gradients.length];

export default function StaffDetailDrawer({ staff, onClose, onUpdate }: Props) {
  if (!staff) return null;

  const toggle = (idx: number) => {
    const updated = {
      ...staff,
      onboardingChecklist: staff.onboardingChecklist.map((item, i) => i === idx ? { ...item, done: !item.done } : item),
    };
    updated.onboarded = Math.round((updated.onboardingChecklist.filter(i => i.done).length / updated.onboardingChecklist.length) * 100);
    onUpdate(updated);
  };

  const doneCount = staff.onboardingChecklist.filter(i => i.done).length;
  const total = staff.onboardingChecklist.length;

  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40" onClick={onClose} />
      <motion.aside initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
        className="fixed right-0 top-0 h-screen w-full max-w-md bg-[#0e0e0e] border-l border-white/10 z-50 flex flex-col shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="p-6 border-b border-white/10 flex items-center justify-between bg-gradient-to-b from-white/[0.03] to-transparent">
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${getGradient(staff.id)} flex items-center justify-center text-white font-black text-xl shadow-lg`}>
              {initials(staff.name)}
            </div>
            <div>
              <h2 className="text-xl font-black text-white">{staff.name}</h2>
              <div className="flex items-center gap-2 mt-1">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">{staff.role}</span>
                <span className="text-xs text-zinc-500">{staff.level}</span>
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-zinc-500 hover:text-white transition-colors"><X className="w-5 h-5" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Status', value: staff.status, color: staff.status === 'Active' ? 'text-emerald-400' : 'text-amber-400' },
              { label: 'Since', value: staff.startDate, color: 'text-zinc-200' },
              { label: 'Pay', value: staff.payRate, color: 'text-zinc-200' },
            ].map(d => (
              <div key={d.label} className="p-3 rounded-xl bg-white/5 border border-white/10 text-center">
                <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest mb-1">{d.label}</p>
                <p className={`text-sm font-bold truncate ${d.color}`}>{d.value}</p>
              </div>
            ))}
          </div>

          {/* Contact */}
          <div className="space-y-2">
            <h3 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Contact</h3>
            <a href={`mailto:${staff.email}`} className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5 hover:border-indigo-500/30 transition-colors group">
              <Mail className="w-4 h-4 text-zinc-500 group-hover:text-indigo-400 transition-colors" />
              <span className="text-sm text-zinc-300 group-hover:text-white transition-colors">{staff.email}</span>
            </a>
            {staff.phone && (
              <a href={`tel:${staff.phone}`} className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5 hover:border-indigo-500/30 transition-colors group">
                <Phone className="w-4 h-4 text-zinc-500 group-hover:text-indigo-400 transition-colors" />
                <span className="text-sm text-zinc-300 group-hover:text-white transition-colors">{staff.phone}</span>
              </a>
            )}
          </div>

          {/* Onboarding Checklist */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Onboarding Checklist</h3>
              <span className={`text-xs font-bold ${staff.onboarded === 100 ? 'text-emerald-400' : 'text-amber-400'}`}>{doneCount}/{total} Complete</span>
            </div>
            {/* Progress */}
            <div className="h-2 bg-black/40 rounded-full overflow-hidden">
              <motion.div animate={{ width: `${staff.onboarded}%` }} transition={{ duration: 0.4, ease: 'easeOut' }}
                className={`h-full rounded-full ${staff.onboarded === 100 ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            </div>
            {/* Items */}
            <div className="space-y-2">
              {staff.onboardingChecklist.map((item, idx) => (
                <button key={item.label} onClick={() => toggle(idx)}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${item.done ? 'bg-emerald-500/5 border-emerald-500/20 hover:border-emerald-500/40' : 'bg-white/5 border-white/5 hover:border-white/10'}`}>
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${item.done ? 'bg-emerald-500 border-emerald-500' : 'border-zinc-600 hover:border-zinc-400'}`}>
                    {item.done && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                  </div>
                  <span className={`text-sm font-medium transition-colors ${item.done ? 'text-zinc-400 line-through' : 'text-zinc-200'}`}>{item.label}</span>
                  {!item.done && <AlertCircle className="w-3.5 h-3.5 text-amber-500/60 ml-auto shrink-0" />}
                </button>
              ))}
            </div>
          </div>

          {/* Pay Structure */}
          <div className="space-y-2">
            <h3 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Pay Structure</h3>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-zinc-500">Type</span><span className="text-white font-medium">{staff.payType}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-zinc-500">Rate</span><span className="text-emerald-400 font-bold">{staff.payRate || '—'}</span>
              </div>
            </div>
          </div>

          {/* Stripe Integration */}
          <div className="space-y-2">
            <h3 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Stripe Payouts</h3>
            {staff.stripeAccountId ? (
              <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-white">Stripe Connect Active</p>
                  <p className="text-[10px] text-zinc-500 font-mono mt-0.5">{staff.stripeAccountId}</p>
                </div>
                <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/20">
                <p className="text-xs font-bold text-amber-400">Stripe Not Connected</p>
                <p className="text-[10px] text-zinc-500 mt-1">Connect this employee to Stripe to enable automated payroll payouts.</p>
                <button className="w-full mt-3 py-2 bg-white/5 hover:bg-white/10 text-white text-[10px] font-black uppercase tracking-widest rounded-lg border border-white/10 transition-all flex items-center justify-center gap-2">
                  <LinkIcon className="w-3.5 h-3.5" /> Initiate Onboarding
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer actions */}
        <div className="p-4 border-t border-white/10 flex gap-3">
          <button className="flex-1 py-2.5 text-sm font-medium text-zinc-400 hover:text-white border border-white/10 hover:border-white/20 rounded-xl transition-all">Edit Profile</button>
          <button className="flex-1 py-2.5 text-sm font-bold text-rose-400 hover:text-white hover:bg-rose-500/20 border border-rose-500/20 hover:border-rose-500/40 rounded-xl transition-all">Deactivate</button>
        </div>
      </motion.aside>
    </AnimatePresence>
  );
}
