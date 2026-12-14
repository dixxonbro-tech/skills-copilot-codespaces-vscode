'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { BrandName } from '@/components/ui/BrandName';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  LayoutDashboard, CalendarDays, DollarSign, Users, CreditCard,
  PieChart, FileBarChart, HelpCircle,
  Settings, ChevronRight, ChevronLeft, Clock, ShieldCheck, Calendar,
  MessageSquare, Radio, UserCheck, X, FolderOpen, Globe, LogOut,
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
  feature?: PlanFeature;
}

const navItems: NavItem[] = [
  { name: 'Dashboard',        href: '/dashboard',                           icon: LayoutDashboard, roles: ['Mastermind', 'Coordinator', 'DJ', 'Client', 'Vendor'] },
  { name: 'iQue AI',          href: '/dashboard/queo-ai',                   icon: LogoIcon,        roles: ['Mastermind', 'Coordinator'], badge: 'AI', badgeColor: 'indigo' },
  { name: 'Events',           href: '/dashboard/events',                    icon: CalendarDays,    roles: ['Mastermind', 'Coordinator', 'Client', 'DJ', 'Vendor'] },
  { name: 'Calendar',         href: '/dashboard/calendar',                  icon: Calendar,        roles: ['Mastermind', 'Coordinator', 'DJ', 'Client'] },
  { name: 'CRM & Leads',      href: '/dashboard/crm',                       icon: UserCheck,       roles: ['Mastermind', 'Coordinator'], badge: 'NEW', badgeColor: 'emerald' },
  { name: 'Tasks',            href: '/dashboard/tasks',                     icon: Clock,           roles: ['Mastermind', 'Coordinator', 'Vendor'] },
  { name: 'DJ Booth',         href: '/dashboard/dj-booth',                  icon: Radio,           roles: ['Mastermind', 'DJ'], badge: 'LIVE', badgeColor: 'rose' },
  { name: 'Vendors',          href: '/dashboard/vendors',                   icon: Users,           roles: ['Mastermind', 'Coordinator'] },
  { name: 'VC Admin',         href: '/dashboard/vc-admin',                  icon: Globe,           roles: ['Mastermind'] },
  { name: 'Staff & HR',       href: '/dashboard/settings/staff-management', icon: ShieldCheck,     roles: ['Mastermind'], feature: 'event_staff_manager' },
  { name: 'Finance',          href: '/dashboard/financials',                icon: CreditCard,      roles: ['Mastermind'] },
  { name: 'Payments',         href: '/dashboard/payments',                  icon: DollarSign,      roles: ['Mastermind', 'Coordinator'] },
  { name: 'Documents',        href: '/dashboard/documents',                 icon: FolderOpen,      roles: ['Mastermind', 'Coordinator', 'Client', 'Vendor'] },
  { name: 'Analytics',        href: '/dashboard/analytics',                 icon: PieChart,        roles: ['Mastermind', 'Coordinator'] },
  { name: 'Reports',          href: '/dashboard/reports',                   icon: FileBarChart,    roles: ['Mastermind'] },
  { name: 'Collab Station',   href: '/dashboard/events',                    icon: MessageSquare,   roles: ['Client'] },
  { name: 'Support',          href: '/dashboard/support',                   icon: HelpCircle,      roles: ['Mastermind', 'Coordinator', 'DJ', 'Client', 'Vendor'] },
];

const roleColors: Record<UserRole, { bg: string; text: string; border: string }> = {
  Mastermind:  { bg: 'bg-indigo-500/15',  text: 'text-indigo-300',  border: 'border-indigo-500/25'  },
  Coordinator: { bg: 'bg-blue-500/15',    text: 'text-blue-300',    border: 'border-blue-500/25'    },
  DJ:          { bg: 'bg-purple-500/15',  text: 'text-purple-300',  border: 'border-purple-500/25'  },
  Client:      { bg: 'bg-emerald-500/15', text: 'text-emerald-300', border: 'border-emerald-500/25' },
  Vendor:      { bg: 'bg-amber-500/15',   text: 'text-amber-300',   border: 'border-amber-500/25'   },
};

interface SidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  onNavClick?: () => void;
  liteMode?: boolean;
  className?: string;
}

export default function Sidebar({ mobileOpen = false, onMobileClose, onNavClick, liteMode }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { role, userName, activeEventId: storeEventId, pendingChangesCount, isOnline, addToast, resetSessionState } = useAppStore();
  const { has } = useEntitlements();

  const resolvedName = userName?.trim() || 'Account';
  const initials = resolvedName
    .split(/\s+/)
    .map((w) => w[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'UQ';
  const rc = roleColors[role];
  const [profileOpen, setProfileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const eventMatch = pathname.match(/^\/dashboard\/events\/([^/]+)/);
  const routeEventId = eventMatch?.[1];
  const insideEvent = !!routeEventId;
  const displayEventId = routeEventId || storeEventId;

  const liteModeHidden = ['Staff & HR', 'Finance', 'Payments', 'Analytics', 'Reports', 'CRM & Leads', 'iQue AI'];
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
      resetSessionState();
      router.push('/login');
    } catch {
      addToast('Logout failed — please try again.', 'error');
    }
  };

  const handleNavClick = () => {
    onMobileClose?.();
    onNavClick?.();
  };

  const renderSidebarBody = (isCollapsed: boolean) => (
    <>
      <ProfileSheet open={profileOpen} onClose={() => setProfileOpen(false)} />

      {/* Brand Header — matches landing page demo sidebar */}
      <div className="h-12 flex items-center justify-between px-3 border-b border-white/[0.07] shrink-0">
        <Link href="/dashboard" className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-lg overflow-hidden bg-[#0d0d0f] ring-1 ring-indigo-500/50 flex items-center justify-center shadow-md shadow-indigo-500/20 shrink-0">
            <LogoIcon className="w-full h-full object-cover" />
          </div>
          {!isCollapsed && <BrandName className="text-sm text-white truncate" />}
        </Link>

        {/* Collapse rail toggle on desktop */}
        <button
          type="button"
          onClick={() => setCollapsed(!isCollapsed)}
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:flex p-1 rounded-md hover:bg-white/10 text-zinc-500 hover:text-zinc-200 transition-colors"
        >
          {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>

        {/* Mobile close button */}
        <button
          onClick={onMobileClose}
          className="lg:hidden p-1 rounded-lg hover:bg-white/10 text-zinc-500 hover:text-zinc-200 transition-colors"
          aria-label="Close menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Compact Role Badge */}
      {!isCollapsed && (
        <div className="px-2.5 pt-2 shrink-0">
          <div className={`flex items-center justify-between px-2.5 py-1 rounded-lg ${rc.bg} border ${rc.border}`}>
            <div className="flex items-center gap-1.5">
              <div className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-400' : 'bg-red-500'}`} />
              <span className={`text-[10px] font-black uppercase tracking-widest ${rc.text}`}>{role}</span>
            </div>
            {pendingChangesCount > 0 && (
              <span className="text-[9px] text-amber-400 font-bold">{pendingChangesCount}p</span>
            )}
          </div>
        </div>
      )}

      {/* Event Context */}
      {insideEvent && !isCollapsed && (
        <div className="mx-2.5 mt-2 px-2.5 py-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 shrink-0">
          <p className="text-[8.5px] font-black text-indigo-400 uppercase tracking-widest">Active Event</p>
          <p className="text-[11px] text-white font-semibold truncate">
            {displayEventId ? `Event #${displayEventId.slice(0, 8)}` : 'Event Workspace'}
          </p>
          <Link
            href="/dashboard/events"
            onClick={handleNavClick}
            className="text-[9.5px] text-indigo-300/70 hover:text-indigo-300 inline-block"
          >
            ← All events
          </Link>
        </div>
      )}

      {/* Navigation Links — slim & high-density like landing page demo */}
      <nav data-tour="sidebar" className="flex-1 px-2 py-2 space-y-0.5 overflow-y-auto">
        {visibleItems.map((item) => {
          const active = isActive(item);
          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={handleNavClick}
              title={isCollapsed ? item.name : undefined}
              data-tour={
                item.name === 'Events' ? 'nav-events' :
                item.name === 'CRM & Leads' ? 'nav-crm' :
                undefined
              }
              className={`group flex items-center ${isCollapsed ? 'justify-center px-1.5' : 'gap-2.5 px-2.5'} py-1.5 rounded-lg text-xs font-medium transition-all ${
                active
                  ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/25'
                  : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200 border border-transparent'
              }`}
            >
              <item.icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-indigo-400' : 'text-zinc-500 group-hover:text-zinc-300'}`} />
              {!isCollapsed && (
                <>
                  <span className="flex-1 truncate">{item.name}</span>
                  {item.feature && !has(item.feature) && <PlanLockBadge />}
                  {item.badge && (
                    <span className={`text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded ${
                      item.badgeColor === 'indigo'  ? 'bg-indigo-500/20 text-indigo-300' :
                      item.badgeColor === 'emerald' ? 'bg-emerald-500/20 text-emerald-300' :
                                                      'bg-rose-500/20 text-rose-300'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom — Settings + User Profile + Logout (matching landing page demo footer) */}
      <div className="p-2 border-t border-white/[0.07] space-y-1 shrink-0">
        {role === 'Mastermind' && (
          <Link
            href="/dashboard/settings"
            onClick={handleNavClick}
            title={isCollapsed ? 'Settings' : undefined}
            data-tour="nav-settings"
            className={`w-full flex items-center ${isCollapsed ? 'justify-center px-1.5' : 'gap-2.5 px-2.5'} py-1.5 rounded-lg text-xs font-medium transition-all ${
              pathname.startsWith('/dashboard/settings')
                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/25'
                : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200'
            }`}
          >
            <Settings className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            {!isCollapsed && <span className="truncate">Settings</span>}
          </Link>
        )}

        <div className="pt-1 border-t border-white/[0.05] flex items-center justify-between gap-1">
          <button
            onClick={() => setProfileOpen(true)}
            title="Profile & Settings"
            className={`flex-1 flex items-center ${isCollapsed ? 'justify-center' : 'gap-2'} px-1.5 py-1 rounded-lg hover:bg-white/5 transition-all min-w-0`}
          >
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-[9px] font-black text-white shrink-0">
              {initials}
            </div>
            {!isCollapsed && (
              <span className="text-xs font-medium text-zinc-300 truncate">{resolvedName}</span>
            )}
          </button>
          {!isCollapsed && (
            <button
              onClick={handleLogout}
              title="Logout"
              className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* ── Desktop Sidebar (lg+) — slim width matching landing page demo ── */}
      <aside className={`hidden lg:flex ${collapsed ? 'w-14' : 'w-44'} border-r border-white/[0.07] bg-[#08080c] h-dvh flex-col sticky top-0 z-40 shrink-0 transition-[width] duration-200`}>
        {renderSidebarBody(collapsed)}
      </aside>

      {/* ── Mobile Drawer (< lg) ── */}
      <AnimatePresence>
        {mobileOpen && (
          <>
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
            <motion.aside
              key="sidebar-drawer"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="lg:hidden fixed left-0 top-0 bottom-0 z-50 w-60 bg-[#08080c]/95 backdrop-blur-xl border-r border-white/10 flex flex-col overflow-hidden"
              style={{ paddingTop: 'env(safe-area-inset-top)' }}
            >
              {renderSidebarBody(false)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
