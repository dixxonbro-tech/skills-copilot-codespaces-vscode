'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  LayoutDashboard, CalendarDays, DollarSign, Users, CreditCard,
  FileText, PieChart, FileBarChart, LayoutTemplate, HelpCircle,
  Settings, ChevronRight, Clock, ShieldCheck, Calendar,
  MessageSquare, Radio, UserCheck,
} from 'lucide-react';
import { useAppStore, UserRole } from '@/lib/store';
import ProfileSheet from './ProfileSheet';
import { getSupabase } from '@/lib/supabase';

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
  roles: UserRole[];
  badge?: string;
  badgeColor?: string;
}

const navItems: NavItem[] = [
  { name: 'Overview',         href: '/dashboard',                           icon: LayoutDashboard, roles: ['Mastermind', 'Coordinator', 'DJ', 'Client', 'Vendor'] },
  { name: 'Zynn AI',          href: '/dashboard/zynn-ai',                   icon: LogoIcon,        roles: ['Mastermind', 'Coordinator'], badge: 'AI', badgeColor: 'indigo' },
  { name: 'Events',           href: '/dashboard/events',                    icon: CalendarDays,    roles: ['Mastermind', 'Coordinator', 'Client', 'DJ', 'Vendor'] },
  { name: 'Calendar',         href: '/dashboard/calendar',                  icon: Calendar,        roles: ['Mastermind', 'Coordinator', 'DJ', 'Client'] },
  { name: 'CRM',              href: '/dashboard/crm',                       icon: UserCheck,       roles: ['Mastermind', 'Coordinator'], badge: 'NEW', badgeColor: 'emerald' },
  { name: 'Tasks',            href: '/dashboard/tasks',                     icon: Clock,           roles: ['Mastermind', 'Coordinator', 'Vendor'] },
  { name: 'DJ Booth',         href: '/dashboard/dj-booth',                  icon: Radio,           roles: ['Mastermind', 'DJ'], badge: 'LIVE', badgeColor: 'rose' },
  { name: 'Vendors',          href: '/dashboard/vendors',                   icon: Users,           roles: ['Mastermind', 'Coordinator'] },
  { name: 'Staff Management', href: '/dashboard/settings/staff-management', icon: ShieldCheck,     roles: ['Mastermind'] },
  { name: 'Financials',       href: '/dashboard/financials',                icon: CreditCard,      roles: ['Mastermind'] },
  { name: 'Payments',         href: '/dashboard/payments',                  icon: DollarSign,      roles: ['Mastermind', 'Coordinator'] },
  { name: 'Contracts',        href: '/dashboard/contracts',                 icon: FileText,        roles: ['Mastermind', 'Coordinator'] },
  { name: 'Documents',        href: '/dashboard/documents',                 icon: FileText,        roles: ['Mastermind', 'Coordinator', 'Client', 'Vendor'] },
  { name: 'Templates',        href: '/dashboard/templates',                 icon: LayoutTemplate,  roles: ['Mastermind', 'Coordinator'], badge: 'NEW', badgeColor: 'emerald' },
  { name: 'Analytics',        href: '/dashboard/analytics',                 icon: PieChart,        roles: ['Mastermind', 'Coordinator'] },
  { name: 'Reports',          href: '/dashboard/reports',                   icon: FileBarChart,    roles: ['Mastermind'] },
  { name: 'Collab Station',   href: '/dashboard/events',                    icon: MessageSquare,   roles: ['Client'] },
  { name: 'Support',          href: '/dashboard/support',                   icon: HelpCircle,      roles: ['Mastermind', 'Coordinator', 'DJ', 'Client', 'Vendor'] },
];

const roleColors: Record<UserRole, { bg: string; text: string; border: string }> = {
  Mastermind:  { bg: 'bg-indigo-500/20',  text: 'text-indigo-300',  border: 'border-indigo-500/30'  },
  Coordinator: { bg: 'bg-blue-500/20',    text: 'text-blue-300',    border: 'border-blue-500/30'    },
  DJ:          { bg: 'bg-purple-500/20',  text: 'text-purple-300',  border: 'border-purple-500/30'  },
  Client:      { bg: 'bg-emerald-500/20', text: 'text-emerald-300', border: 'border-emerald-500/30' },
  Vendor:      { bg: 'bg-amber-500/20',   text: 'text-amber-300',   border: 'border-amber-500/30'   },
};

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { role, pendingChangesCount, isOnline, addToast } = useAppStore();
  const rc = roleColors[role];
  const [profileOpen, setProfileOpen] = useState(false);

  const eventMatch = pathname.match(/^\/dashboard\/events\/([^/]+)/);
  const activeEventId = eventMatch?.[1];
  const insideEvent = !!activeEventId;

  const visibleItems = navItems.filter(item => item.roles.includes(role));

  const isActive = (item: NavItem) => {
    if (item.href === '/dashboard') return pathname === '/dashboard';
    if (item.href === '/dashboard/events') return pathname.startsWith('/dashboard/events');
    return pathname.startsWith(item.href);
  };

  const handleLogout = async () => {
    try {
      const supabase = getSupabase();
      await supabase.auth.signOut();
      router.push('/login');
    } catch {
      addToast('Logout failed — please try again.', 'error');
    }
  };

  return (
    <>
      <ProfileSheet open={profileOpen} onClose={() => setProfileOpen(false)} />

      <aside className="w-64 border-r border-white/10 bg-[#0a0a0a] h-screen flex flex-col sticky top-0 z-40">
        {/* Brand */}
        <div className="h-16 flex items-center px-6 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <LogoIcon className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-lg tracking-tight text-white">Zyntune</span>
          </div>
        </div>

        {/* Role Badge */}
        <div className="px-4 pt-4">
          <div className={`flex items-center justify-between px-3 py-2 rounded-xl ${rc.bg} border ${rc.border}`}>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
              <span className={`text-xs font-black uppercase tracking-widest ${rc.text}`}>{role}</span>
            </div>
            {pendingChangesCount > 0 && (
              <div className="flex items-center gap-1 text-[9px] text-amber-400 font-bold">
                <Clock className="w-2.5 h-2.5" />
                {pendingChangesCount} pending
              </div>
            )}
          </div>
        </div>

        {/* Event context banner */}
        {insideEvent && (
          <div className="mx-4 mt-3 px-3 py-2 rounded-xl bg-indigo-500/8 border border-indigo-500/20">
            <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-0.5">Active Event</p>
            <p className="text-[11px] text-white font-semibold truncate">Smith-Johnson Wedding</p>
            <Link href="/dashboard/events" className="text-[9px] text-zinc-500 hover:text-zinc-400 transition-colors mt-0.5 inline-block">
              ← Back to all events
            </Link>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 px-4 py-4 space-y-0.5 overflow-y-auto">
          {visibleItems.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200 border border-transparent'
                }`}
              >
                <item.icon className={`w-4 h-4 shrink-0 transition-all ${active ? 'text-indigo-400' : 'text-zinc-500 group-hover:text-zinc-300'}`} />
                <span className="flex-1 truncate">{item.name}</span>
                {item.badge && (
                  <span className={`text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md ${
                    item.badgeColor === 'indigo'  ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' :
                    item.badgeColor === 'emerald' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                                                    'bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse'
                  }`}>
                    {item.badge}
                  </span>
                )}
                {active && <ChevronRight className="w-3 h-3 text-indigo-500 shrink-0" />}
              </Link>
            );
          })}
        </nav>

        {/* Bottom — profile + settings + logout */}
        <div className="p-4 border-t border-white/10 space-y-2">
          {role === 'Mastermind' && (
            <Link
              href="/dashboard/settings"
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all border border-transparent ${
                pathname.startsWith('/dashboard/settings')
                  ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                  : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
              }`}
            >
              <Settings className="w-4 h-4 text-zinc-500" />
              System Settings
            </Link>
          )}

          {/* Profile row — clickable, opens ProfileSheet */}
          <div className="pt-2 border-t border-white/5">
            <button
              onClick={() => setProfileOpen(true)}
              className="w-full flex items-center justify-between px-2 py-2.5 rounded-xl hover:bg-white/5 border border-transparent hover:border-white/10 transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-xs font-black text-white shadow-lg shadow-indigo-500/20 shrink-0 ring-2 ring-transparent group-hover:ring-indigo-500/30 transition-all">
                  AR
                </div>
                <div className="text-left min-w-0">
                  <p className="text-sm font-semibold text-white truncate">Alex R.</p>
                  <p className="text-[9px] text-zinc-600">View profile & settings</p>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-zinc-400 transition-colors shrink-0" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
