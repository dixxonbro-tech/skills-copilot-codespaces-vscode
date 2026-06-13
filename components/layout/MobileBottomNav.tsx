'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { LayoutDashboard, CalendarDays, Bot, Clock, Settings } from 'lucide-react';
import { useAppStore } from '@/lib/store';

const TABS = [
  { label: 'Home',   href: '/dashboard',          icon: LayoutDashboard },
  { label: 'Events', href: '/dashboard/events',   icon: CalendarDays },
  { label: 'AI',     href: '/dashboard/zynn-ai',  icon: Bot },
  { label: 'Tasks',  href: '/dashboard/tasks',    icon: Clock },
  { label: 'Settings', href: '/dashboard/settings', icon: Settings },
];

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { role } = useAppStore();

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(href);
  };

  // Show AI tab only for Mastermind/Coordinator
  const tabs = TABS.filter(t =>
    t.href !== '/dashboard/zynn-ai' || ['Mastermind', 'Coordinator'].includes(role)
  );

  return (
    <nav
      className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#0a0a0a]/95 border-t border-white/10 backdrop-blur-xl"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="flex items-center justify-around h-16">
        {tabs.map((tab) => {
          const active = isActive(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className="flex-1 flex flex-col items-center justify-center gap-1 py-2 relative"
            >
              {active && (
                <motion.div
                  layoutId="bottom-nav-indicator"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-indigo-500"
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                />
              )}
              <tab.icon
                className={`w-5 h-5 transition-colors ${
                  active ? 'text-indigo-400' : 'text-zinc-500'
                }`}
              />
              <span
                className={`text-[10px] font-semibold transition-colors ${
                  active ? 'text-indigo-400' : 'text-zinc-600'
                }`}
              >
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
