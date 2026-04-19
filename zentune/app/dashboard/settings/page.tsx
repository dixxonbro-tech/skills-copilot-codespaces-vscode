'use client';

import { Settings, CreditCard, Users, Link as LinkIcon, Building2, CalendarDays, Mail, Plus, Trash2, Save, User } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: "admin" | "lead_planner" | "assistant";
  avatar: string;
  joinedDate: string;
}

const roleOptions = [
  { value: "admin", label: "Admin" },
  { value: "lead_planner", label: "Lead Planner" },
  { value: "assistant", label: "Assistant" }
] as const;

const tabs = [
  { id: 'profile', label: 'Agency Profile', icon: Building2 },
  { id: 'team', label: 'Team & Staff', icon: Users },
  { id: 'integrations', label: 'Integrations', icon: LinkIcon },
] as const;

export default function SystemSettingsPage() {
  const [activeTab, setActiveTab] = useState<typeof tabs[number]['id']>('profile');
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([
    { id: "1", name: "Sarah Jenkins", email: "sarah@zyntune.com", role: "admin", avatar: "SJ", joinedDate: "2024-01-15" },
    { id: "2", name: "David Miller", email: "david@zyntune.com", role: "lead_planner", avatar: "DM", joinedDate: "2024-03-20" },
    { id: "3", name: "DJ Apollo", email: "apollo@zyntune.com", role: "assistant", avatar: "DA", joinedDate: "2024-06-10" }
  ]);

  const [agencyProfile, setAgencyProfile] = useState({
    name: "Zyntune Event Services LLC",
    email: "hello@zyntune.com",
    phone: "(555) 123-4567",
    website: "www.zyntune.com",
    type: "Event Management Company"
  });

  const handleRemoveMember = (id: string) => {
    const member = teamMembers.find(m => m.id === id);
    setTeamMembers(prev => prev.filter(m => m.id !== id));
    toast.success(`${member?.name || 'Member'} removed from team`);
  };

  const handleRoleChange = (id: string, role: TeamMember['role']) => {
    const member = teamMembers.find(m => m.id === id);
    setTeamMembers(prev => prev.map(m => m.id === id ? { ...m, role } : m));
    const label = roleOptions.find(r => r.value === role)?.label || role;
    toast.success(`${member?.name}'s role updated to ${label}`);
  };

  const handleSaveProfile = () => {
    toast.success('Agency profile saved successfully');
  };

  const handleInviteMember = () => {
    toast.info('Invitation system will be available when Supabase Auth is configured');
  };

  const handleRunPayroll = () => {
    toast.info('Payroll sync will be available after QuickBooks integration is configured');
  };

  const handleConfigureIntegration = (name: string) => {
    toast.info(`${name} integration setup coming soon`);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
          <Settings className="w-8 h-8 text-zinc-500" />
          System Administration
        </h1>
        <p className="text-zinc-400 mt-1">Mastermind controls for global company settings, payroll, and integrations.</p>
      </div>

      <div className="flex border-b border-white/10">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-6 py-4 text-sm font-medium border-b-2 transition-all flex items-center gap-2 ${
              activeTab === tab.id 
                ? 'border-indigo-500 text-indigo-400 bg-white/5' 
                : 'border-transparent text-zinc-500 hover:text-zinc-300 hover:bg-white/5'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="pt-4">
        {activeTab === 'profile' && (
          <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
            <div className="p-8 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-8">
                <Building2 className="w-5 h-5 text-indigo-400" />
                Agency Profile
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400">Agency Name</label>
                  <input 
                    type="text" 
                    value={agencyProfile.name} 
                    onChange={(e) => setAgencyProfile({...agencyProfile, name: e.target.value})}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-3 text-zinc-200 focus:outline-none focus:border-indigo-500/50 transition-all" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400">Business Type</label>
                  <select 
                    value={agencyProfile.type}
                    onChange={(e) => setAgencyProfile({...agencyProfile, type: e.target.value})}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-3 text-zinc-200 focus:outline-none focus:border-indigo-500/50 transition-all"
                  >
                    <option>Event Management Company</option>
                    <option>Sole Proprietor</option>
                    <option>LLC</option>
                    <option>Corporation</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400">Email Address</label>
                  <input 
                    type="email" 
                    value={agencyProfile.email}
                    onChange={(e) => setAgencyProfile({...agencyProfile, email: e.target.value})}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-3 text-zinc-200 focus:outline-none focus:border-indigo-500/50 transition-all" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400">Phone Number</label>
                  <input 
                    type="tel" 
                    value={agencyProfile.phone}
                    onChange={(e) => setAgencyProfile({...agencyProfile, phone: e.target.value})}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-3 text-zinc-200 focus:outline-none focus:border-indigo-500/50 transition-all" 
                  />
                </div>
              </div>
              <div className="mt-8 pt-8 border-t border-white/5 flex justify-end">
                <button 
                  onClick={handleSaveProfile}
                  className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-bold transition-all shadow-lg shadow-indigo-600/20"
                >
                  <Save className="w-4 h-4" /> Save Changes
                </button>
              </div>
            </div>

            <div className="p-8 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-indigo-500/20 flex items-center justify-center border border-indigo-500/30">
                    <CalendarDays className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-white">Booking Widget & Calendar</h2>
                    <p className="text-zinc-500 text-sm">Manage public availability and booking link.</p>
                  </div>
                </div>
                <Link href="/dashboard/settings/booking-widget" className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors border border-white/5">
                  Configure
                </Link>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'team' && (
          <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-white">Team & Staff</h2>
              <button 
                onClick={handleInviteMember}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-bold transition-all shadow-lg shadow-emerald-600/20"
              >
                <Plus className="w-4 h-4" /> Invite Member
              </button>
            </div>
            
            <div className="space-y-3">
              {teamMembers.map((member, idx) => (
                <motion.div
                  key={member.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="p-4 bg-white/5 border border-white/10 rounded-xl flex items-center gap-4 hover:border-white/20 transition-all"
                >
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-white font-bold shadow-inner">
                    {member.avatar}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-white font-medium truncate">{member.name}</h3>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="flex items-center gap-1 text-xs text-zinc-500">
                        <Mail className="w-3 h-3" /> {member.email}
                      </span>
                      <span className="text-[10px] text-zinc-600 uppercase font-bold tracking-widest">Joined {member.joinedDate}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <select 
                      value={member.role}
                      onChange={(e) => handleRoleChange(member.id, e.target.value as any)}
                      className="bg-black/60 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-zinc-300 focus:outline-none focus:border-indigo-500/50"
                    >
                      {roleOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                    </select>
                    <button 
                      onClick={() => handleRemoveMember(member.id)}
                      className="p-2 text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="mt-12 p-8 border border-white/10 rounded-2xl bg-gradient-to-br from-emerald-500/5 to-transparent backdrop-blur-sm flex items-center justify-between">
              <div>
                <h3 className="text-xl font-semibold text-white flex items-center gap-2 mb-2">
                  <CreditCard className="w-5 h-5 text-emerald-400" />
                  Payroll & Payouts
                </h3>
                <p className="text-zinc-500 text-sm">Sync with QuickBooks for automated staff and vendor payments.</p>
              </div>
              <button 
                onClick={handleRunPayroll}
                className="px-6 py-3 bg-white/5 hover:bg-white/10 text-white rounded-lg text-sm font-bold border border-white/10 transition-all"
              >
                Run Payroll
              </button>
            </div>
          </motion.div>
        )}

        {activeTab === 'integrations' && (
          <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
            <h2 className="text-xl font-semibold text-white mb-6">Connected Eco-system</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { name: 'Stripe', desc: 'Invoicing & Payments', color: 'indigo', icon: 'S' },
                { name: 'Zoom', desc: 'Meetings', color: 'blue', icon: 'Z' },
                { name: 'QuickBooks', desc: 'Accounting', color: 'emerald', icon: 'qb' },
                { name: 'Mailchimp', desc: 'Marketing', color: 'amber', icon: 'M' },
                { name: 'Slack', desc: 'Comms', color: 'purple', icon: 'S' },
                { name: 'Supabase', desc: 'Database & Auth', color: 'emerald', icon: 'S' },
              ].map((item, idx) => (
                <div key={idx} className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm flex flex-col items-center text-center group hover:border-white/20 transition-all">
                  <div className={`w-16 h-16 bg-${item.color}-500/20 rounded-2xl flex items-center justify-center mb-4 border border-${item.color}-500/30 group-hover:scale-110 transition-transform`}>
                    <span className={`text-2xl font-bold text-${item.color}-400`}>{item.icon}</span>
                  </div>
                  <h3 className="text-lg font-semibold text-white">{item.name}</h3>
                  <p className="text-xs text-zinc-500 mt-2 mb-6">{item.desc}</p>
                  <button 
                    onClick={() => handleConfigureIntegration(item.name)}
                    className="w-full py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg text-[10px] font-bold uppercase tracking-widest border border-white/5 transition-all"
                  >
                    Configure
                  </button>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
