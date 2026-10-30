'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { BrandName } from '@/components/ui/BrandName';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  LayoutDashboard, CalendarDays, DollarSign, Users, CreditCard,
  FileText, PieChart, FileBarChart, HelpCircle,
  Settings, ChevronRight, Clock, ShieldCheck, Calendar,
  MessageSquare, Radio, UserCheck, X, FolderOpen, Globe,
} from 'lucide-react';
import { useAppStore, UserRole } from '@/lib/store';
import { useEntitlements } from '@/lib/useEntitlements';
import { PlanLockBadge } from '@/components/billing/PlanGate';
import type { PlanFeature } from '@/lib/plans';
import ProfileSheet from './ProfileSheet';
import { getSupabase } from '@/lib/supabase';
import { motion, AnimatePresence } from 'framer-motion';

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
  roles: UserRole[];
  badge?: string;
  badgeColor?: string;
  /** Plan-gated capability; shows a lock badge when not included. */
  feature?: PlanFeature;
}

const navItems: NavItem[] = [
  { name: 'Overview',         href: '/dashboard',                           icon: LayoutDashboard, roles: ['Mastermind', 'Coordinator', 'DJ', 'Client', 'Vendor'] },
  { name: 'iQue',          href: '/dashboard/queo-ai',                   icon: LogoIcon,        roles: ['Mastermind', 'Coordinator'], badge: 'AI', badgeColor: 'indigo' },
  { name: 'Events',           href: '/dashboard/events',                    icon: CalendarDays,    roles: ['Mastermind', 'Coordinator', 'Client', 'DJ', 'Vendor'] },
  { name: 'Calendar',         href: '/dashboard/calendar',                  icon: Calendar,        roles: ['Mastermind', 'Coordinator', 'DJ', 'Client'] },
  { name: 'CRM',              href: '/dashboard/crm',                       icon: UserCheck,       roles: ['Mastermind', 'Coordinator'], badge: 'NEW', badgeColor: 'emerald' },
  { name: 'Tasks',            href: '/dashboard/tasks',                     icon: Clock,           roles: ['Mastermind', 'Coordinator', 'Vendor'] },
  { name: 'DJ Booth',         href: '/dashboard/dj-booth',                  icon: Radio,           roles: ['Mastermind', 'DJ'], badge: 'LIVE', badgeColor: 'rose' },
  { name: 'Vendors',          href: '/dashboard/vendors',                   icon: Users,           roles: ['Mastermind', 'Coordinator'] },
  { name: 'VC Admin',         href: '/dashboard/vc-admin',                  icon: Globe,           roles: ['Mastermind'], badge: 'NEW', badgeColor: 'emerald' },
  { name: 'Staff Management', href: '/dashboard/settings/staff-management', icon: ShieldCheck,     roles: ['Mastermind'], feature: 'event_staff_manager' },
  { name: 'Financials',       href: '/dashboard/financials',                icon: CreditCard,      roles: ['Mastermind'] },
  { name: 'Payments',         href: '/dashboard/payments',                  icon: DollarSign,      roles: ['Mastermind', 'Coordinator'] },
  { name: 'Documents',        href: '/dashboard/documents',                 icon: FolderOpen,      roles: ['Mastermind', 'Coordinator', 'Client', 'Vendor'] },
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

interface SidebarProps {
  /** Mobile drawer open state — controlled from DashboardLayout */
  mobileOpen?: boolean;
  /** Called when user closes the mobile drawer */
  onMobileClose?: () => void;
  /** Called when any nav link is clicked (used for auto-dismiss timer on mobile) */
  onNavClick?: () => void;
  /** Lite mode hides complex features for solo planners */
  liteMode?: boolean;
  className?: string;
}

export default function Sidebar({ mobileOpen = false, onMobileClose, onNavClick, liteMode, className = '' }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { role, pendingChangesCount, isOnline, addToast } = useAppStore();
  const { has } = useEntitlements();
  const rc = roleColors[role];
  const [profileOpen, setProfileOpen] = useState(false);

  const eventMatch = pathname.match(/^\/dashboard\/events\/([^/]+)/);
  const activeEventId = eventMatch?.[1];
  const insideEvent = !!activeEventId;

  // Filter out complex items for liteMode (Solo Planners)
  const liteModeHidden = ['Staff Management', 'Financials', 'Payments', 'Analytics', 'Reports', 'CRM', 'iQue'];
  const visibleItems = navItems.filter(item => {
    if (!item.roles.includes(role)) return false;
    if (liteMode && liteModeHidden.includes(item.name)) return false;
    return true;
  });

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

  const handleNavClick = () => {
    // Close drawer on mobile after navigation
    onMobileClose?.();
    // Trigger auto-dismiss timer in parent (mobile only)
    onNavClick?.();
  };

  const sidebarContent = (
    <>
      <ProfileSheet open={profileOpen} onClose={() => setProfileOpen(false)} />

      {/* Brand */}
      <div className="h-16 flex items-center px-6 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2 flex-1">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
            <LogoIcon className="w-4 h-4 text-white" />
          </div>
          <BrandName className="text-lg text-white" />
        </div>
        {/* Close button — mobile drawer only */}
        <button
          onClick={onMobileClose}
          className="lg:hidden p-1.5 rounded-lg hover:bg-white/10 text-zinc-500 hover:text-zinc-200 transition-colors"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Role Badge */}
      <div className="px-4 pt-4 shrink-0">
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
        <div className="mx-4 mt-3 px-3 py-2 rounded-xl bg-indigo-500/8 border border-indigo-500/20 shrink-0">
          <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-0.5">Active Event</p>
          <p className="text-[11px] text-white font-semibold truncate">Smith-Johnson Wedding</p>
          <Link
            href="/dashboard/events"
            onClick={handleNavClick}
            className="text-[9px] text-zinc-500 hover:text-zinc-400 transition-colors mt-0.5 inline-block"
          >
            ← Back to all events
          </Link>
        </div>
      )}

      {/* Nav */}
      <nav data-tour="sidebar" className="flex-1 px-4 py-4 space-y-0.5 overflow-y-auto">
        {visibleItems.map((item) => {
          const active = isActive(item);
          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={handleNavClick}
              data-tour={
                item.name === 'Events' ? 'nav-events' :
                item.name === 'CRM'    ? 'nav-crm' :
                undefined
              }
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                active
                  ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                  : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200 border border-transparent'
              }`}
            >
              <item.icon className={`w-4 h-4 shrink-0 transition-all ${active ? 'text-indigo-400' : 'text-zinc-500 group-hover:text-zinc-300'}`} />
              <span className="flex-1 truncate">{item.name}</span>
              {item.feature && !has(item.feature) && <PlanLockBadge />}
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

      {/* Bottom — profile + settings */}
      <div className="p-4 border-t border-white/10 space-y-2 shrink-0">
        {role === 'Mastermind' && (
          <Link
            href="/dashboard/settings"
            onClick={handleNavClick}
            data-tour="nav-settings"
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

        {/* Profile row */}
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
    </>
  );

  return (
    <>
      {/* ── Desktop Sidebar (lg+) ── */}
      <aside className="hidden lg:flex w-64 border-r border-white/10 bg-[#0a0a0a] h-screen flex-col sticky top-0 z-40 shrink-0">
        {sidebarContent}
      </aside>

      {/* ── Mobile Drawer (< lg) ── */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              key="sidebar-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="lg:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
              onClick={onMobileClose}
              aria-hidden="true"
            />
            {/* Drawer panel */}
            <motion.aside
              key="sidebar-drawer"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="lg:hidden fixed left-0 top-0 bottom-0 z-50 w-72 bg-[#0a0a0a]/90 backdrop-blur-xl border-r border-white/10 flex flex-col overflow-hidden"
              style={{ paddingTop: 'env(safe-area-inset-top)' }}
            >
              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
