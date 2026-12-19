'use client';

/**
 * ProfileSheet — slide-over panel triggered by clicking the sidebar avatar.
 * Shows user info, quick links, and a working logout.
 */

import { motion, AnimatePresence } from 'framer-motion';
import { X, Settings, User, Shield, LogOut, ChevronRight, Camera } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getSupabase } from '@/lib/supabase';
import { useAppStore, UserRole } from '@/lib/store';

const ROLE_COLORS: Record<UserRole, { bg: string; text: string; border: string }> = {
  Mastermind:  { bg: 'bg-indigo-500/20',  text: 'text-indigo-300',  border: 'border-indigo-500/30'  },
  Coordinator: { bg: 'bg-blue-500/20',    text: 'text-blue-300',    border: 'border-blue-500/30'    },
  DJ:          { bg: 'bg-purple-500/20',  text: 'text-purple-300',  border: 'border-purple-500/30'  },
  Client:      { bg: 'bg-emerald-500/20', text: 'text-emerald-300', border: 'border-emerald-500/30' },
  Vendor:      { bg: 'bg-amber-500/20',   text: 'text-amber-300',   border: 'border-amber-500/30'   },
};

interface ProfileSheetProps {
  open: boolean;
  onClose: () => void;
}

const PROFILE_ROLES: UserRole[] = ['Mastermind', 'Coordinator', 'DJ', 'Client', 'Vendor'];
const IS_DEV =
  process.env.NODE_ENV !== 'production' && process.env.NEXT_PUBLIC_DEV_BYPASS === 'true';

export default function ProfileSheet({ open, onClose }: ProfileSheetProps) {
  const router = useRouter();
  const { role, setRole, isDevSandbox, userName, userEmail, agencyName, addToast, resetSessionState } = useAppStore();
  const rc = ROLE_COLORS[role];

  const handleSwitchProfile = async (nextRole: UserRole) => {
    setRole(nextRole);
    if (isDevSandbox) {
      try {
        const { data: { session } } = await getSupabase().auth.getSession();
        if (session?.access_token) {
          await fetch('/api/onboarding/dev-role', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({ role: nextRole }),
          });
        }
      } catch {
        // non-blocking
      }
    }
    onClose();
  };

  const resolvedName = userName?.trim() || userEmail?.split('@')[0] || 'Account';
  const initials = resolvedName
    .split(/\s+/)
    .map((w) => w[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'UQ';

  const handleLogout = async () => {
    try {
      const supabase = getSupabase();
      await supabase.auth.signOut();
      resetSessionState();
      onClose();
      router.push('/login');
    } catch {
      addToast('Logout failed — please try again.', 'error');
    }
  };

  // Settings link differs by role
  const settingsHref =
    role === 'Mastermind'
      ? '/dashboard/settings'
      : '/dashboard/settings/profile';

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
          />

          {/* Slide-over panel */}
          <motion.div
            key="sheet"
            initial={{ x: -320, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -320, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="fixed left-64 top-0 z-50 h-full w-80 bg-[#0d0d14] border-r border-white/10 shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
              <span className="text-sm font-bold text-white">Your Profile</span>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-500 hover:text-white transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Avatar + identity */}
            <div className="px-6 py-6 border-b border-white/10">
              <div className="relative inline-block mb-4">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-2xl font-black text-white shadow-xl shadow-indigo-500/25">
                  {initials}
                </div>
                <Link
                  href="/dashboard/settings/profile"
                  onClick={onClose}
                  className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-lg bg-zinc-800 border border-white/20 flex items-center justify-center hover:bg-zinc-700 transition-all"
                  title="Change photo"
                >
                  <Camera className="w-3.5 h-3.5 text-zinc-300" />
                </Link>
              </div>

              <div className="mb-3">
                <p className="text-lg font-black text-white">{resolvedName}</p>
                {userEmail && <p className="text-sm text-zinc-400 truncate">{userEmail}</p>}
              </div>

              <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl ${rc.bg} border ${rc.border}`}>
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className={`text-xs font-black uppercase tracking-widest ${rc.text}`}>{role}</span>
              </div>
            </div>

            {/* Quick links */}
            <nav className="flex-1 px-4 py-4 space-y-1">
              {[
                { icon: User,    label: 'Edit Profile',        href: '/dashboard/settings/profile',  desc: 'Avatar, nickname, contact' },
                { icon: Settings,label: 'Settings',            href: settingsHref,                   desc: role === 'Mastermind' ? 'Full system settings' : 'Preferences & notifications' },
                { icon: Shield,  label: 'Security',            href: '/dashboard/settings/security', desc: 'Password, 2FA, sessions' },
              ].map(({ icon: Icon, label, href, desc }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={onClose}
                  className="group flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-white/5 border border-transparent hover:border-white/10 transition-all"
                >
                  <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center shrink-0 group-hover:border-indigo-500/30 transition-all">
                    <Icon className="w-4 h-4 text-zinc-400 group-hover:text-indigo-400 transition-colors" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white">{label}</p>
                    <p className="text-[10px] text-zinc-600">{desc}</p>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-zinc-700 group-hover:text-zinc-400 transition-colors shrink-0" />
                </Link>
              ))}
            </nav>

            {/* Member info + developer profile switcher + logout */}
            <div className="px-6 py-5 border-t border-white/10 space-y-4">
              {(isDevSandbox || IS_DEV) && (
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
                    Developer Sandbox Profile
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {PROFILE_ROLES.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => void handleSwitchProfile(r)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                          role === r
                            ? 'bg-indigo-600 border-indigo-500 text-white'
                            : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="text-[10px] text-zinc-500 space-y-1">
                <p>Workspace: <span className="text-zinc-300">{agencyName || 'Personal Workspace'}</span></p>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 hover:text-red-300 text-sm font-bold transition-all"
              >
                <LogOut className="w-4 h-4" />
                Sign out
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
