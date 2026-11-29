'use client';

/**
 * components/layout/MobileBottomNav.tsx
 *
 * Contextual bottom taskbar for upQue across ALL versions (Mobile, Tablet & Desktop).
 * Includes a Hide / Show arrow toggle button so users on any viewport can
 * collapse the taskbar down to maximize vertical screen space and restore it anytime.
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence, useAnimation } from 'framer-motion';
import {
  LayoutDashboard,
  CalendarDays,
  Bot,
  ListOrdered,
  Settings,
  Users,
  DollarSign,
  Music2,
  Package,
  MessageSquare,
  Heart,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useAppStore, UserRole } from '@/lib/store';
import { useViewportMode } from '@/components/layout/ViewportModeProvider';
import { useState, useRef, useCallback } from 'react';

type Tab = {
  id: string;
  label: string;
  href: string;
  icon: React.ElementType;
};

const TABS_MASTERMIND: Tab[] = [
  { id: 'home',     label: 'Home',     href: '/dashboard',             icon: LayoutDashboard },
  { id: 'events',   label: 'Events',   href: '/dashboard/events',      icon: CalendarDays    },
  { id: 'iQue',     label: 'iQue',     href: '/dashboard/queo-ai',     icon: Bot             },
  { id: 'ros',      label: 'Live',     href: '/dashboard/run-of-show', icon: ListOrdered     },
  { id: 'settings', label: 'Settings', href: '/dashboard/settings',    icon: Settings        },
];

const TABS_COORDINATOR: Tab[] = [
  { id: 'home',     label: 'Home',     href: '/dashboard',             icon: LayoutDashboard },
  { id: 'events',   label: 'Events',   href: '/dashboard/events',      icon: CalendarDays    },
  { id: 'iQue',     label: 'iQue',     href: '/dashboard/queo-ai',     icon: Bot             },
  { id: 'ros',      label: 'Live',     href: '/dashboard/run-of-show', icon: ListOrdered     },
  { id: 'vendors',  label: 'Vendors',  href: '/dashboard/vendors',     icon: Package         },
];

const TABS_DJ: Tab[] = [
  { id: 'home',     label: 'Home',     href: '/dashboard',             icon: LayoutDashboard },
  { id: 'ros',      label: 'Live',     href: '/dashboard/run-of-show', icon: ListOrdered     },
  { id: 'booth',    label: 'Booth',    href: '/dashboard/dj-booth',    icon: Music2          },
  { id: 'msgs',     label: 'Messages', href: '/dashboard/support',     icon: MessageSquare   },
  { id: 'settings', label: 'Settings', href: '/dashboard/settings',    icon: Settings        },
];

const TABS_CLIENT: Tab[] = [
  { id: 'home',     label: 'Home',     href: '/dashboard',               icon: LayoutDashboard },
  { id: 'portal',   label: 'My Event', href: '/dashboard/client-portal', icon: Heart           },
  { id: 'msgs',     label: 'Messages', href: '/dashboard/support',       icon: MessageSquare   },
  { id: 'payments', label: 'Payments', href: '/dashboard/payments',      icon: DollarSign      },
  { id: 'settings', label: 'Settings', href: '/dashboard/settings',      icon: Settings        },
];

const TABS_VENDOR: Tab[] = [
  { id: 'home',     label: 'Home',     href: '/dashboard',          icon: LayoutDashboard },
  { id: 'events',   label: 'Events',   href: '/dashboard/events',   icon: CalendarDays    },
  { id: 'staff',    label: 'Staff',    href: '/dashboard/staff',    icon: Users           },
  { id: 'msgs',     label: 'Messages', href: '/dashboard/support',   icon: MessageSquare   },
  { id: 'settings', label: 'Settings', href: '/dashboard/settings',  icon: Settings        },
];

const ROLE_TABS: Record<UserRole, Tab[]> = {
  Mastermind:  TABS_MASTERMIND,
  Coordinator: TABS_COORDINATOR,
  DJ:          TABS_DJ,
  Client:      TABS_CLIENT,
  Vendor:      TABS_VENDOR,
};

function IQueQuickSheet({ onClose }: { onClose: () => void }) {
  const PROMPTS = [
    "What's next on the schedule?",
    'Any vendor delays today?',
    "Summarize this event's status",
    'Draft a delay announcement',
    "Who's on shift right now?",
  ];

  return (
    <motion.div
      className="fixed inset-0 z-[60] flex items-end"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        className="relative w-full max-w-lg mx-auto bg-[#0d0d14] border-t border-x border-white/10 rounded-t-3xl overflow-hidden"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 400, damping: 38 }}
        style={{ paddingBottom: 'calc(4rem + env(safe-area-inset-bottom))' }}
      >
        <div className="flex justify-center pt-3 pb-3">
          <div className="w-10 h-1 rounded-full bg-white/20" />
        </div>
        <div className="px-5 pb-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-purple-500/15 border border-purple-500/25 flex items-center justify-center">
            <Bot className="w-4 h-4 text-purple-400" />
          </div>
          <div>
            <p className="text-sm font-bold text-white">iQue Quick Prompts</p>
            <p className="text-[11px] text-zinc-500">Tap a prompt to launch iQue</p>
          </div>
        </div>
        <div className="px-4 space-y-1.5">
          {PROMPTS.map(p => (
            <Link
              key={p}
              href={`/dashboard/queo-ai?q=${encodeURIComponent(p)}`}
              onClick={onClose}
              className="flex items-center gap-2.5 w-full px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/8 hover:bg-white/[0.06] transition-colors"
            >
              <Bot className="w-3.5 h-3.5 text-purple-400 shrink-0" />
              <span className="text-xs text-zinc-200">{p}</span>
            </Link>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

interface TabItemProps {
  tab: Tab;
  active: boolean;
  onLongPress?: () => void;
}

function TabItem({ tab, active, onLongPress }: TabItemProps) {
  const controls = useAnimation();
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const Icon = tab.icon;

  const handlePressStart = useCallback(() => {
    if (!onLongPress) return;
    pressTimer.current = setTimeout(() => {
      controls.start({ scale: [1, 1.15, 1], transition: { duration: 0.25 } });
      onLongPress();
    }, 400);
  }, [onLongPress, controls]);

  const handlePressEnd = useCallback(() => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
  }, []);

  return (
    <Link
      href={tab.href}
      className="flex-1 min-w-0 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 px-1.5 py-1 relative hover:bg-white/[0.03] transition-colors"
      onPointerDown={handlePressStart}
      onPointerUp={handlePressEnd}
      onPointerLeave={handlePressEnd}
      aria-label={tab.label}
      aria-current={active ? 'page' : undefined}
    >
      {active && (
        <motion.div
          layoutId="bottom-nav-indicator"
          className="absolute top-0 left-1/2 -translate-x-1/2 w-7 h-[2.5px] rounded-full bg-indigo-500"
          transition={{ type: 'spring', stiffness: 500, damping: 35 }}
        />
      )}

      <motion.div animate={controls}>
        <Icon
          className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-colors ${
            active
              ? tab.id === 'iQue' ? 'text-purple-400' : 'text-indigo-400'
              : 'text-zinc-500'
          }`}
        />
      </motion.div>

      <span
        className={`text-[10px] sm:text-[11px] leading-tight whitespace-nowrap font-semibold transition-colors ${
          active
            ? tab.id === 'iQue' ? 'text-purple-400' : 'text-indigo-300'
            : 'text-zinc-500'
        }`}
      >
        {tab.label}
      </span>
    </Link>
  );
}

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { role } = useAppStore();
  const { taskbarHidden, setTaskbarHidden } = useViewportMode();
  const [showIQueSheet, setShowIQueSheet] = useState(false);

  const tabs = ROLE_TABS[role] ?? TABS_MASTERMIND;

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(href);
  };

  return (
    <>
      <AnimatePresence initial={false} mode="wait">
        {taskbarHidden ? (
          /* ── Collapsed Restore Arrow Pill (all versions) ─────────────── */
          <motion.button
            key="taskbar-restore"
            type="button"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setTaskbarHidden(false)}
            title="Show bottom taskbar"
            aria-label="Show bottom taskbar"
            className="fixed bottom-1.5 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#0d0d14]/95 hover:bg-indigo-500/20 border border-white/15 hover:border-indigo-500/40 text-zinc-400 hover:text-indigo-300 shadow-lg backdrop-blur-xl transition-colors"
            style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
          >
            <ChevronUp className="w-3.5 h-3.5 text-indigo-400" />
            <span className="text-[9.5px] font-bold uppercase tracking-widest">Taskbar</span>
          </motion.button>
        ) : (
          /* ── Active Bottom Taskbar with Hide Arrow Button (all versions) ─ */
          <motion.nav
            key="taskbar-expanded"
            initial={{ y: 48, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 48, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-0 left-0 right-0 lg:left-auto lg:right-auto lg:bottom-2 lg:inset-x-0 lg:max-w-xl lg:mx-auto lg:rounded-2xl lg:border z-50 bg-[#0a0a0f]/95 border-t border-white/10 backdrop-blur-2xl shadow-2xl shadow-black/60"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
            role="navigation"
            aria-label="Bottom taskbar navigation"
          >
            {/* Floating Hide Arrow Tab on top edge */}
            <button
              type="button"
              onClick={() => setTaskbarHidden(true)}
              title="Hide bottom taskbar"
              aria-label="Hide bottom taskbar"
              className="absolute -top-5 right-3 sm:right-4 inline-flex items-center gap-0.5 px-2 py-0.5 rounded-t-lg bg-[#0a0a0f]/95 border-t border-x border-white/10 hover:border-indigo-500/40 text-zinc-400 hover:text-white transition-colors"
            >
              <ChevronDown className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-[8.5px] font-bold uppercase tracking-wider">Hide</span>
            </button>

            <div className="flex items-stretch h-10 sm:h-9 max-w-xl mx-auto px-1">
              {tabs.map(tab => (
                <TabItem
                  key={tab.id}
                  tab={tab}
                  active={isActive(tab.href)}
                  onLongPress={tab.id === 'iQue' ? () => setShowIQueSheet(true) : undefined}
                />
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showIQueSheet && (
          <IQueQuickSheet onClose={() => setShowIQueSheet(false)} />
        )}
      </AnimatePresence>
    </>
  );
}
