'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CalendarDays, FileText, PieChart, Users, CreditCard, DollarSign, Settings, LayoutDashboard, Music, Clock, Radio, ChevronRight, Package, HelpCircle, Edit3, Network, PenTool, ListOrdered, FileBarChart, LayoutGrid, Calendar, Globe, ShieldCheck, LayoutTemplate, LogOut, ClipboardList } from 'lucide-react';
import { useAppStore, UserRole } from '@/lib/store';

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
  roles: UserRole[];
  badge?: string;
  badgeColor?: string;
}

const navItems: NavItem[] = [
  { name: 'Overview',          href: '/dashboard',                          icon: LayoutDashboard, roles: ['Mastermind', 'Coordinator', 'DJ', 'Client', 'Vendor'] },
  { name: 'Zynn AI',           href: '/dashboard/zynn-ai',                  icon: LogoIcon,        roles: ['Mastermind', 'Coordinator'], badge: 'AI', badgeColor: 'indigo' },
  { name: 'Event Hub',         href: '/dashboard/events',                   icon: CalendarDays,    roles: ['Mastermind', 'Coordinator', 'Client'] },
  { name: 'Tasks',             href: '/dashboard/tasks',                    icon: ClipboardList,   roles: ['Mastermind', 'Coordinator', 'Vendor'] },
  { name: 'My Event Portal',   href: '/dashboard/events/1/portal',          icon: Globe,           roles: ['Client'] },
  { name: 'My Budget',         href: '/dashboard/events/1/portal',          icon: DollarSign,      roles: ['Client'], badge: '$', badgeColor: 'emerald' },
  { name: 'DJ Booth',          href: '/dashboard/dj-booth',                 icon: Music,           roles: ['Mastermind', 'DJ'] },
  { name: 'Live Timeline',     href: '/dashboard/events/1/timeline',        icon: Radio,           roles: ['Mastermind', 'Coordinator', 'DJ', 'Client', 'Vendor'], badge: 'LIVE', badgeColor: 'rose' },
  { name: 'Timeline Editor',   href: '/dashboard/events/1/editor',          icon: Edit3,           roles: ['Mastermind', 'Coordinator'] },
  { name: 'Collab Station',    href: '/dashboard/events/1/collab',          icon: Network,         roles: ['Mastermind', 'Coordinator', 'Client'] },
  { name: 'Financials',        href: '/dashboard/financials',               icon: CreditCard,      roles: ['Mastermind'] },
  { name: 'Payments',          href: '/dashboard/payments',                 icon: DollarSign,      roles: ['Mastermind', 'Coordinator'] },
  { name: 'Contracts',         href: '/dashboard/contracts',                icon: PenTool,         roles: ['Mastermind', 'Coordinator'] },
  { name: 'Vendors & Staff',   href: '/dashboard/vendors',                  icon: Users,           roles: ['Mastermind', 'Coordinator'] },
  { name: 'Staff Management',  href: '/dashboard/settings/staff-management',icon: ShieldCheck,     roles: ['Mastermind'] },
  { name: 'Run of Show',       href: '/dashboard/run-of-show',              icon: ListOrdered,     roles: ['Mastermind', 'Coordinator', 'DJ'], badge: 'ROS', badgeColor: 'rose' },
  { name: 'Floor Plan',        href: '/dashboard/floor-plan',               icon: LayoutGrid,      roles: ['Mastermind', 'Coordinator'] },
  { name: 'Calendar',          href: '/dashboard/calendar',                 icon: Calendar,        roles: ['Mastermind', 'Coordinator', 'DJ', 'Client'] },
  { name: 'Documents',         href: '/dashboard/documents',                icon: FileText,        roles: ['Mastermind', 'Coordinator', 'Client', 'Vendor'] },
  { name: 'Template Gallery',  href: '/dashboard/templates',                icon: LayoutTemplate,  roles: ['Mastermind', 'Coordinator'], badge: 'NEW', badgeColor: 'emerald' },
  { name: 'Analytics',         href: '/dashboard/analytics',                icon: PieChart,        roles: ['Mastermind', 'Coordinator'] },
  { name: 'Reports',           href: '/dashboard/reports',                  icon: FileBarChart,    roles: ['Mastermind'] },
  { name: 'Inventory',         href: '/dashboard/inventory',                icon: Package,         roles: ['Mastermind', 'Coordinator'] },
  { name: 'Support Hub',       href: '/dashboard/support',                  icon: HelpCircle,      roles: ['Mastermind', 'Coordinator', 'DJ', 'Client', 'Vendor'] },
];

const roleColors: Record<UserRole, { bg: string; text: string; border: string }> = {
  Mastermind: { bg: 'bg-indigo-500/20', text: 'text-indigo-300', border: 'border-indigo-500/30' },
  Coordinator: { bg: 'bg-blue-500/20', text: 'text-blue-300', border: 'border-blue-500/30' },
  DJ: { bg: 'bg-purple-500/20', text: 'text-purple-300', border: 'border-purple-500/30' },
  Client: { bg: 'bg-emerald-500/20', text: 'text-emerald-300', border: 'border-emerald-500/30' },
  Vendor: { bg: 'bg-amber-500/20', text: 'text-amber-300', border: 'border-amber-500/30' },
};

export default function Sidebar() {
  const pathname = usePathname();
  const { role, pendingChangesCount, isOnline } = useAppStore();
  const rc = roleColors[role];

  const visibleItems = navItems.filter(item => item.roles.includes(role));

  return (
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

      {/* Active Role Badge */}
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

      {/* Nav Links */}
      <nav className="flex-1 px-4 py-4 space-y-0.5 overflow-y-auto">
        {visibleItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                  : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200 border border-transparent'
              }`}
            >
              <item.icon className={`w-4 h-4 shrink-0 transition-all ${isActive ? 'text-indigo-400' : 'text-zinc-500 group-hover:text-zinc-300'}`} />
              <span className="flex-1 truncate">{item.name}</span>
              {item.badge && (
                <span className={`text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md ${
                  item.badgeColor === 'rose' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse' :
                  item.badgeColor === 'indigo' ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' :
                  'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                }`}>
                  {item.badge}
                </span>
              )}
              {isActive && <ChevronRight className="w-3 h-3 text-indigo-500 shrink-0" />}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Actions */}
      <div className="p-4 border-t border-white/10 space-y-4">
        {/* Settings — Mastermind ONLY */}
        {role === 'Mastermind' && (
          <Link
            href="/dashboard/settings"
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all border border-transparent ${
              pathname === '/dashboard/settings'
                ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
            }`}
          >
            <Settings className="w-4 h-4 text-zinc-500" />
            System Settings
          </Link>
        )}

        <div className="pt-2 border-t border-white/5">
          <div className="flex items-center justify-between mb-4 px-2">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-xs font-bold text-white shadow-lg shadow-indigo-500/20">
                AR
              </div>
              <span className="text-sm font-medium text-white truncate">Alex R.</span>
            </div>
            <ChevronRight className="w-4 h-4 text-zinc-500" />
          </div>
          <button className="flex items-center gap-2 px-2 text-sm text-zinc-400 hover:text-white transition-colors w-full">
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
