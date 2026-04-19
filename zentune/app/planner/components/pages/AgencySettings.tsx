import { motion } from "framer-motion";
import { useState } from "react";
import { User, Mail, Building2, Plus, Trash2, Save, Link as LinkIcon } from "lucide-react";
import { Button } from "../atoms/Button";
import { Input } from "../atoms/Input";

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
];

export function AgencySettings() {
  const [activeTab, setActiveTab] = useState<"profile" | "team" | "integrations">("team");
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([
    {
      id: "1",
      name: "Sarah Chen",
      email: "sarah@eventos.com",
      role: "admin",
      avatar: "SC",
      joinedDate: "2024-01-15"
    },
    {
      id: "2",
      name: "Michael Torres",
      email: "michael@eventos.com",
      role: "lead_planner",
      avatar: "MT",
      joinedDate: "2024-03-20"
    },
    {
      id: "3",
      name: "Emma Williams",
      email: "emma@eventos.com",
      role: "assistant",
      avatar: "EW",
      joinedDate: "2024-06-10"
    }
  ]);

  const [agencyProfile, setAgencyProfile] = useState({
    name: "Zyntune Event Services",
    email: "hello@zyntune.com",
    phone: "(555) 123-4567",
    website: "www.zyntune.com"
  });

  const tabs = [
    { id: "profile" as const, label: "Profile", icon: Building2 },
    { id: "team" as const, label: "Team", icon: User },
    { id: "integrations" as const, label: "Integrations", icon: LinkIcon }
  ];

  const handleRoleChange = (memberId: string, newRole: TeamMember["role"]) => {
    setTeamMembers(members =>
      members.map(m => m.id === memberId ? { ...m, role: newRole } : m)
    );
  };

  const handleRemoveMember = (memberId: string) => {
    setTeamMembers(members => members.filter(m => m.id !== memberId));
  };

  const handleInviteMember = () => {
    // In production, this would open a modal
    alert("Invite team member modal would open here");
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#121212] p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl text-white mb-2">Agency Settings</h1>
          <p className="text-[var(--foreground-secondary)]">
            Manage your workspace, team, and integrations
          </p>
        </motion.div>

        {/* Tabs */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="bg-[#1E1E1E] rounded-2xl border border-white/10 overflow-hidden"
        >
          {/* Tab Headers */}
          <div className="border-b border-white/10 flex">
            {tabs.map((tab, index) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    flex-1 px-6 py-4 flex items-center justify-center gap-2
                    transition-all relative
                    ${isActive
                      ? "text-white bg-white/5"
                      : "text-[var(--foreground-secondary)] hover:text-white hover:bg-white/5"
                    }
                  `}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{tab.label}</span>

                  {isActive && (
                    <motion.div
                      layoutId="activeTab"
                      className="absolute bottom-0 left-0 right-0 h-1 bg-[var(--emerald)]"
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          <div className="p-8">
            {/* Profile Tab */}
            {activeTab === "profile" && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-6"
              >
                <div>
                  <h2 className="text-xl text-white mb-4">Agency Profile</h2>
                  <div className="space-y-4">
                    <Input
                      label="Agency Name"
                      value={agencyProfile.name}
                      onChange={(e) => setAgencyProfile({ ...agencyProfile, name: e.target.value })}
                    />
                    <Input
                      label="Email Address"
                      type="email"
                      value={agencyProfile.email}
                      onChange={(e) => setAgencyProfile({ ...agencyProfile, email: e.target.value })}
                    />
                    <Input
                      label="Phone Number"
                      type="tel"
                      value={agencyProfile.phone}
                      onChange={(e) => setAgencyProfile({ ...agencyProfile, phone: e.target.value })}
                    />
                    <Input
                      label="Website"
                      value={agencyProfile.website}
                      onChange={(e) => setAgencyProfile({ ...agencyProfile, website: e.target.value })}
                    />
                  </div>

                  <div className="mt-6 flex justify-end">
                    <Button variant="primary" className="flex items-center gap-2">
                      <Save className="w-4 h-4" />
                      Save Changes
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Team Tab */}
            {activeTab === "team" && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl text-white">Team Members</h2>
                  <Button
                    variant="primary"
                    onClick={handleInviteMember}
                    className="flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Invite Member
                  </Button>
                </div>

                {/* Team Members List */}
                <div className="space-y-3">
                  {teamMembers.map((member, index) => (
                    <motion.div
                      key={member.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="bg-white/5 rounded-xl p-4 border border-white/10 hover:border-white/20 transition-all"
                    >
                      <div className="flex items-center gap-4">
                        {/* Avatar */}
                        <div className="w-12 h-12 bg-gradient-to-br from-[var(--emerald)] to-[var(--purple)] rounded-full flex items-center justify-center text-white font-medium flex-shrink-0">
                          {member.avatar}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <h3 className="text-white font-medium mb-1">{member.name}</h3>
                          <div className="flex items-center gap-3 text-sm text-[var(--foreground-secondary)]">
                            <span className="flex items-center gap-1">
                              <Mail className="w-3.5 h-3.5" />
                              {member.email}
                            </span>
                            <span className="text-xs">
                              Joined {new Date(member.joinedDate).toLocaleDateString()}
                            </span>
                          </div>
                        </div>

                        {/* Role Dropdown */}
                        <select
                          value={member.role}
                          onChange={(e) => handleRoleChange(member.id, e.target.value as TeamMember["role"])}
                          className="
                            px-4 py-2 bg-white/5 border border-white/10 rounded-lg
                            text-white text-sm
                            focus:border-[var(--emerald)] focus:outline-none focus:ring-2 focus:ring-[var(--emerald)]/20
                            transition-all
                          "
                        >
                          {roleOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>

                        {/* Remove Button */}
                        <button
                          onClick={() => handleRemoveMember(member.id)}
                          className="p-2 text-[var(--red)] hover:bg-[var(--red)]/10 rounded-lg transition-colors"
                          title="Remove member"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Integrations Tab */}
            {activeTab === "integrations" && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-6"
              >
                <h2 className="text-xl text-white mb-4">Connected Integrations</h2>

                <div className="space-y-3">
                  {/* Google Workspace */}
                  <div className="bg-white/5 rounded-xl p-6 border border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
                        <svg viewBox="0 0 48 48" className="w-8 h-8">
                          <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"/>
                          <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"/>
                          <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"/>
                          <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"/>
                        </svg>
                      </div>
                      <div>
                        <h3 className="text-white font-medium">Google Workspace</h3>
                        <p className="text-sm text-[var(--foreground-secondary)]">Calendar & Contacts sync</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1 bg-[var(--emerald)]/20 text-[var(--emerald)] text-xs rounded-full border border-[var(--emerald)]">
                        Connected
                      </span>
                      <button className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-white text-sm transition-colors">
                        Configure
                      </button>
                    </div>
                  </div>

                  {/* Supabase */}
                  <div className="bg-white/5 rounded-xl p-6 border border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-[#3ECF8E] rounded-lg flex items-center justify-center">
                        <span className="text-white font-bold text-lg">S</span>
                      </div>
                      <div>
                        <h3 className="text-white font-medium">Supabase</h3>
                        <p className="text-sm text-[var(--foreground-secondary)]">Database & Auth</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1 bg-[var(--emerald)]/20 text-[var(--emerald)] text-xs rounded-full border border-[var(--emerald)]">
                        Connected
                      </span>
                      <button className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-white text-sm transition-colors">
                        Configure
                      </button>
                    </div>
                  </div>

                  {/* Available Integrations */}
                  <div className="mt-8">
                    <h3 className="text-lg text-white mb-4">Available Integrations</h3>
                    <div className="grid grid-cols-2 gap-3">
                      {["Stripe", "DocuSign", "Mailchimp", "Slack"].map((integration) => (
                        <button
                          key={integration}
                          className="p-4 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-xl text-white transition-all text-left"
                        >
                          <h4 className="font-medium mb-1">{integration}</h4>
                          <p className="text-xs text-[var(--foreground-secondary)]">Click to connect</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
