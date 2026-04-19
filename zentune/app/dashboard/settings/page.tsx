'use client';

import { Settings, CreditCard, Users, Link as LinkIcon, Building2, CalendarDays, Mail, Plus, Trash2, Save, User, Shield, Key, Bell, Briefcase } from 'lucide-react';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { useMastermind } from '@/context/MastermindContext';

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

// Separate menus based on role visibility
const adminNavItems = [
  { id: 'profile', label: 'Agency Profile', icon: Building2 },
  { id: 'team', label: 'Team & Staff', icon: Users },
  { id: 'billing', label: 'Billing & Plans', icon: CreditCard },
  { id: 'integrations', label: 'Integrations', icon: LinkIcon },
];

const staffNavItems = [
  { id: 'account', label: 'My Account', icon: User },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'preferences', label: 'Preferences', icon: Settings },
];

export default function SettingsPanel() {
  const { role } = useMastermind();
  const isAdmin = role === 'Mastermind';

  const [activeTab, setActiveTab] = useState<string>(isAdmin ? 'profile' : 'account');
  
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

  const handleSaveProfile = () => toast.success('Agency profile saved successfully');
  const handleInviteMember = () => toast.info('Invitation system will be available when Supabase Auth is configured');

  return (
    <div className="max-w-6xl mx-auto h-[calc(100vh-8rem)] flex flex-col md:flex-row gap-8">
      {/* ── Desktop Settings Sidebar ── */}
      <aside className="hidden md:flex w-64 flex-col shrink-0 space-y-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Settings className="w-6 h-6 text-indigo-400" />
            Administration
          </h1>
          <p className="text-zinc-400 text-sm mt-1">Manage your account and platform settings.</p>
        </div>

        <nav className="flex-1 space-y-6">
          {/* Personal Settings */}
          <div className="space-y-1">
            <h3 className="px-3 text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Personal</h3>
            {staffNavItems.map(item => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === item.id 
                    ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' 
                    : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200 border border-transparent'
                }`}
              >
                <item.icon className={`w-4 h-4 ${activeTab === item.id ? 'text-indigo-400' : 'text-zinc-500'}`} />
                {item.label}
              </button>
            ))}
          </div>

          {/* Workspace / Agency Settings (Admin Only) */}
          {isAdmin && (
            <div className="space-y-1 pt-2">
              <h3 className="px-3 text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                Agency
                <span className="bg-indigo-500/20 text-indigo-400 text-[9px] px-1.5 py-0.5 rounded uppercase tracking-widest font-bold">Admin</span>
              </h3>
              {adminNavItems.map(item => (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === item.id 
                      ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' 
                      : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200 border border-transparent'
                  }`}
                >
                  <item.icon className={`w-4 h-4 ${activeTab === item.id ? 'text-indigo-400' : 'text-zinc-500'}`} />
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </nav>
      </aside>

      {/* ── Mobile Settings Nav (Dropdown) ── */}
      <div className="md:hidden space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Settings className="w-6 h-6 text-indigo-400" /> Settings
          </h1>
        </div>
        <select 
          value={activeTab}
          onChange={(e) => setActiveTab(e.target.value)}
          className="w-full bg-[#0c0c0c] border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-indigo-500"
        >
          <optgroup label="Personal Settings">
            {staffNavItems.map(i => <option key={i.id} value={i.id}>{i.label}</option>)}
          </optgroup>
          {isAdmin && (
            <optgroup label="Agency Settings (Admin)">
              {adminNavItems.map(i => <option key={i.id} value={i.id}>{i.label}</option>)}
            </optgroup>
          )}
        </select>
      </div>

      {/* ── Main Content Area ── */}
      <div className="flex-1 bg-[#0c0c0c] border border-white/5 md:border-white/10 rounded-2xl overflow-y-auto hide-scrollbar">
        <div className="p-6 md:p-8">
          
          {/* Agency Profile Tab */}
          {activeTab === 'profile' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="border-b border-white/10 pb-4">
                <h2 className="text-xl font-semibold text-white">Agency Profile</h2>
                <p className="text-sm text-zinc-400 mt-1">Manage your company's public details and branding.</p>
              </div>

              <div className="grid gap-6 max-w-2xl">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-300">Agency Name</label>
                  <input type="text" value={agencyProfile.name} onChange={e => setAgencyProfile({...agencyProfile, name: e.target.value})} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500 transition-colors" />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-zinc-300">Contact Email</label>
                    <input type="email" value={agencyProfile.email} onChange={e => setAgencyProfile({...agencyProfile, email: e.target.value})} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-zinc-300">Phone Number</label>
                    <input type="tel" value={agencyProfile.phone} onChange={e => setAgencyProfile({...agencyProfile, phone: e.target.value})} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500" />
                  </div>
                </div>

                <div className="pt-4 flex justify-end">
                  <button onClick={handleSaveProfile} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2.5 rounded-xl font-medium transition-all active:scale-95 shadow-lg shadow-indigo-500/25">
                    <Save className="w-4 h-4" /> Save Changes
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* Team Tab */}
          {activeTab === 'team' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <h2 className="text-xl font-semibold text-white">Team & Staff</h2>
                  <p className="text-sm text-zinc-400 mt-1">Manage roles, permissions, and invite new members.</p>
                </div>
                <button onClick={handleInviteMember} className="flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-xl font-medium transition-colors shrink-0">
                  <Plus className="w-4 h-4" /> Invite Member
                </button>
              </div>

              <div className="grid gap-4">
                {teamMembers.map((member) => (
                  <div key={member.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 border border-white/10 rounded-xl bg-black/20 hover:bg-black/40 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold shrink-0">
                        {member.avatar}
                      </div>
                      <div>
                        <h4 className="text-sm font-medium text-white">{member.name}</h4>
                        <p className="text-xs text-zinc-500">{member.email}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 self-end sm:self-auto">
                      <select 
                        value={member.role}
                        onChange={(e) => handleRoleChange(member.id, e.target.value as TeamMember['role'])}
                        className="bg-[#161616] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                      >
                        {roleOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                      </select>
                      <button onClick={() => handleRemoveMember(member.id)} className="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors" title="Remove member">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Placeholders for other tabs */}
          {['account', 'security', 'notifications', 'preferences', 'billing', 'integrations'].includes(activeTab) && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mb-4">
                <Settings className="w-8 h-8 text-zinc-500" />
              </div>
              <h3 className="text-lg font-medium text-white capitalize">{activeTab.replace('-', ' ')}</h3>
              <p className="text-zinc-500 text-sm mt-2 max-w-sm">This settings panel is being built out. Check back later for more configuration options.</p>
            </motion.div>
          )}

        </div>
      </div>
    </div>
  );
}
