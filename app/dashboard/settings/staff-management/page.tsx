'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Plus, Edit2, Trash2, CheckCircle2, X, UserCheck, Eye, Edit3 } from 'lucide-react';
import { useAppStore } from '@/lib/store';

type Permission = 'event_editor' | 'assistant' | 'view_only';
type StaffRole = 'Coordinator' | 'DJ' | 'Vendor' | 'Assistant';

interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  permission: Permission;
  active: boolean;
  eventsAssigned: number;
  initials: string;
  color: string;
}

const PERM_CONFIG: Record<Permission, { label: string; desc: string; color: string; icon: React.ElementType }> = {
  event_editor: { label: 'Event Editor',  desc: 'Can edit all event details, guests, budget, timeline', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20', icon: Edit3 },
  assistant:    { label: 'Assistant',     desc: 'Can view and add notes, limited edits',                 color: 'text-blue-400 bg-blue-500/10 border-blue-500/20',       icon: UserCheck },
  view_only:    { label: 'View Only',     desc: 'Read-only access to assigned events',                   color: 'text-violet-400 bg-violet-500/10 border-violet-500/20',  icon: Eye },
};

const MOCK_STAFF: StaffMember[] = [
  { id: 's1', name: 'Marcus Johnson', email: 'marcus@zyntune.com',   role: 'DJ',          permission: 'event_editor', active: true,  eventsAssigned: 8,  initials: 'MJ', color: 'from-indigo-500 to-purple-600' },
  { id: 's2', name: 'Aaliyah Rivera', email: 'a.rivera@agency.com',  role: 'Coordinator', permission: 'event_editor', active: true,  eventsAssigned: 12, initials: 'AR', color: 'from-rose-500 to-pink-600' },
  { id: 's3', name: 'Derek Osei',     email: 'derek.o@agency.com',   role: 'Assistant',   permission: 'assistant',    active: true,  eventsAssigned: 5,  initials: 'DO', color: 'from-emerald-500 to-teal-600' },
  { id: 's4', name: 'Camille Torres', email: 'c.torres@vendor.com',  role: 'Vendor',      permission: 'view_only',    active: false, eventsAssigned: 3,  initials: 'CT', color: 'from-amber-500 to-orange-600' },
];

export default function StaffManagementPage() {
  const { addToast } = useAppStore();
  const [staff, setStaff] = useState(MOCK_STAFF);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<StaffRole>('Coordinator');
  const [invitePerm, setInvitePerm] = useState<Permission>('assistant');

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    addToast(`✉️ Invite sent to ${inviteEmail}`, 'success');
    setInviteEmail('');
  };

  const handlePermChange = (id: string, perm: Permission) => {
    setStaff(prev => prev.map(s => s.id === id ? { ...s, permission: perm } : s));
    addToast('Permission updated.', 'success');
  };

  const handleRemove = (id: string) => {
    setStaff(prev => prev.filter(s => s.id !== id));
    addToast('Staff member removed.', 'success');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <div>
        <h1 className="text-2xl font-black text-white">Staff Management</h1>
        <p className="text-sm text-zinc-500 mt-1">Manage your agency team, permissions, and invite new members.</p>
      </div>

      {/* Permission Legend */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {(Object.entries(PERM_CONFIG) as [Permission, typeof PERM_CONFIG[Permission]][]).map(([key, cfg]) => {
          const Icon = cfg.icon;
          return (
            <div key={key} className={`p-4 rounded-xl border ${cfg.color} space-y-1`}>
              <div className="flex items-center gap-2">
                <Icon className="w-4 h-4" />
                <span className="text-xs font-black uppercase tracking-widest">{cfg.label}</span>
              </div>
              <p className="text-[11px] opacity-70">{cfg.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Invite Form */}
      <div className="p-5 rounded-2xl border border-indigo-500/20 bg-indigo-500/5">
        <h2 className="text-sm font-black text-white mb-4 flex items-center gap-2"><Plus className="w-4 h-4 text-indigo-400" /> Invite Staff Member</h2>
        <form onSubmit={handleInvite} className="flex flex-col sm:flex-row gap-3">
          <input value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} type="email" required
            placeholder="staff@email.com"
            className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50" />
          <select value={inviteRole} onChange={e => setInviteRole(e.target.value as StaffRole)}
            className="bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-300 focus:outline-none cursor-pointer">
            {(['Coordinator', 'DJ', 'Vendor', 'Assistant'] as StaffRole[]).map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <select value={invitePerm} onChange={e => setInvitePerm(e.target.value as Permission)}
            className="bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-300 focus:outline-none cursor-pointer">
            {(Object.entries(PERM_CONFIG) as [Permission, typeof PERM_CONFIG[Permission]][]).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <button type="submit" className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all whitespace-nowrap">
            Send Invite
          </button>
        </form>
      </div>

      {/* Staff List */}
      <div className="space-y-3">
        {staff.map((member, i) => {
          const pc = PERM_CONFIG[member.permission];
          const PermIcon = pc.icon;
          return (
            <motion.div key={member.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className={`p-4 rounded-xl border border-white/10 bg-white/3 ${!member.active ? 'opacity-50' : ''}`}>
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${member.color} flex items-center justify-center text-xs font-black text-white shrink-0`}>
                    {member.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-white">{member.name}</p>
                      {!member.active && <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-500 border border-zinc-700">Inactive</span>}
                    </div>
                    <p className="text-xs text-zinc-500">{member.email} · {member.role} · {member.eventsAssigned} events</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select value={member.permission} onChange={e => handlePermChange(member.id, e.target.value as Permission)}
                    className={`text-[10px] font-black uppercase tracking-widest px-2 py-1.5 rounded-lg border bg-black/40 cursor-pointer focus:outline-none ${pc.color}`}>
                    {(Object.entries(PERM_CONFIG) as [Permission, typeof PERM_CONFIG[Permission]][]).map(([k, v]) => (
                      <option key={k} value={k}>{v.label}</option>
                    ))}
                  </select>
                  <button onClick={() => handleRemove(member.id)} className="p-1.5 bg-white/5 hover:bg-red-500/10 rounded-lg border border-white/10 transition-all">
                    <Trash2 className="w-3.5 h-3.5 text-zinc-500 hover:text-red-400" />
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
