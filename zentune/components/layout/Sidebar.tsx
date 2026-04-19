'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  CalendarDays,
  FileText,
  PieChart,
  Users,
  CreditCard,
  Settings,
  Sparkles,
  LayoutDashboard,
  ClipboardList,
  Store,
  Menu,
  X,
} from 'lucide-react';

const navItems = [
  { name: 'Overview',     href: '/dashboard',              icon: LayoutDashboard },
  { name: 'Events',       href: '/dashboard/events',       icon: CalendarDays },
  { name: 'Tasks',        href: '/dashboard/tasks',        icon: ClipboardList },
  { name: 'Financials',   href: '/dashboard/financials',   icon: CreditCard },
  { name: 'Team',         href: '/dashboard/team',         icon: Users },
  { name: 'Vendors',      href: '/dashboard/vendors',      icon: Store },
  { name: 'Documents',    href: '/dashboard/documents',    icon: FileText },
  { name: 'Analytics',    href: '/dashboard/analytics',    icon: PieChart },
];

// Bottom bar items — the 5 most important for mobile coordinators on-the-go
const mobileQuickNav = [
  { name: 'Home',       href: '/dashboard',            icon: LayoutDashboard },
  { name: 'Events',     href: '/dashboard/events',     icon: CalendarDays },
  { name: 'Tasks',      href: '/dashboard/tasks',      icon: ClipboardList },
  { name: 'Financials', href: '/dashboard/financials', icon: CreditCard },
  { name: 'More',       href: null,                    icon: Menu },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    href === '/dashboard' ? pathname === href : pathname.startsWith(href);

  return (
    <>
      {/* ── Desktop Sidebar ─────────────────────────────────── */}
      <aside className="hidden md:flex w-64 border-r border-white/10 bg-[#0a0a0a] h-screen flex-col sticky top-0 shrink-0">
        {/* Brand */}
        <div className="h-16 flex items-center px-6 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-lg tracking-tight text-white">Zyntune</span>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-indigo-500/10 text-indigo-400'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <item.icon className={`w-5 h-5 shrink-0 ${active ? 'text-indigo-400' : 'text-zinc-500'}`} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Bottom */}
        <div className="p-4 border-t border-white/10 space-y-1">
          <Link
            href="/dashboard/settings"
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              isActive('/dashboard/settings')
                ? 'bg-indigo-500/10 text-indigo-400'
                : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
            }`}
          >
            <Settings className="w-5 h-5 text-zinc-500" />
            System Settings
          </Link>
        </div>
      </aside>

      {/* ── Mobile: Full-screen drawer ──────────────────────── */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          {/* Drawer */}
          <nav
            className="relative w-72 max-w-[85vw] bg-[#0c0c0c] border-r border-white/10 flex flex-col h-full z-10"
            aria-label="Mobile navigation"
          >
            <div className="h-16 flex items-center justify-between px-6 border-b border-white/10">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <span className="font-bold text-lg text-white">Zyntune</span>
              </div>
              <button
                onClick={() => setMobileOpen(false)}
                className="p-2 text-zinc-400 hover:text-white transition-colors"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-6 space-y-1">
              {[...navItems, { name: 'Settings', href: '/dashboard/settings', icon: Settings }].map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                      active
                        ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/20'
                        : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
                    }`}
                    aria-current={active ? 'page' : undefined}
                  >
                    <item.icon className={`w-5 h-5 shrink-0 ${active ? 'text-indigo-400' : 'text-zinc-500'}`} />
                    {item.name}
                  </Link>
                );
              })}
            </div>
          </nav>
        </div>
      )}

      {/* ── Mobile: Bottom Navigation Bar ───────────────────── */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0c0c0c]/95 backdrop-blur-xl border-t border-white/10 safe-area-pb"
        aria-label="Bottom navigation"
      >
        <div className="flex items-center justify-around h-16 px-2">
          {mobileQuickNav.map((item) => {
            if (item.href === null) {
              // "More" button opens drawer
              return (
                <button
                  key="more"
                  onClick={() => setMobileOpen(true)}
                  className="flex flex-col items-center gap-1 px-3 py-2 text-zinc-500 hover:text-white transition-colors"
                  aria-label="Open navigation menu"
                >
                  <Menu className="w-5 h-5" />
                  <span className="text-[10px] font-medium">More</span>
                </button>
              );
            }
            const active = isActive(item.href);
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex flex-col items-center gap-1 px-3 py-2 transition-colors ${
                  active ? 'text-indigo-400' : 'text-zinc-500 hover:text-zinc-200'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <item.icon className="w-5 h-5" />
                <span className="text-[10px] font-medium">{item.name}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
