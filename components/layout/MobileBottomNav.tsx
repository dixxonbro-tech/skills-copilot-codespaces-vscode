'use client';

/**
 * components/layout/MobileBottomNav.tsx
 *
 * Contextual bottom navigation bar for the upQue PWA.
 *
 * Rules:
 * ─ Renders ONLY on mobile (hidden on lg+).
 * ─ Tab set adapts to the signed-in user's role.
 * ─ Active indicator uses a shared layoutId spring animation.
 * ─ Long-press on AI tab reveals a "Quick Prompt" sheet.
 * ─ All interactive targets ≥ 44px (touch-safe).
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
} from 'lucide-react';
import { useAppStore, UserRole } from '@/lib/store';
import { useState, useRef, useCallback } from 'react';

// ── Tab Definitions by Role ───────────────────────────────────────────────────

type Tab = {
  id: string;
  label: string;
  href: string;
  icon: React.ElementType;
};

const TABS_MASTERMIND: Tab[] = [
  { id: 'home',     label: 'Home',     href: '/dashboard',            icon: LayoutDashboard },
  { id: 'events',   label: 'Events',   href: '/dashboard/events',     icon: CalendarDays    },
  { id: 'iQue',     label: 'iQue',  href: '/dashboard/queo-ai',    icon: Bot             },
  { id: 'ros',      label: 'Live',     href: '/dashboard/run-of-show', icon: ListOrdered    },
  { id: 'settings', label: 'Settings', href: '/dashboard/settings',   icon: Settings        },
];

const TABS_COORDINATOR: Tab[] = [
  { id: 'home',     label: 'Home',     href: '/dashboard',            icon: LayoutDashboard },
  { id: 'events',   label: 'Events',   href: '/dashboard/events',     icon: CalendarDays    },
  { id: 'iQue',     label: 'iQue',  href: '/dashboard/queo-ai',    icon: Bot             },
  { id: 'ros',      label: 'Live',     href: '/dashboard/run-of-show', icon: ListOrdered    },
  { id: 'vendors',  label: 'Vendors',  href: '/dashboard/vendors',    icon: Package         },
];

const TABS_DJ: Tab[] = [
  { id: 'home',     label: 'Home',     href: '/dashboard',            icon: LayoutDashboard },
  { id: 'ros',      label: 'Live',     href: '/dashboard/run-of-show', icon: ListOrdered    },
  { id: 'booth',    label: 'Booth',    href: '/dashboard/dj-booth',   icon: Music2          },
  { id: 'msgs',     label: 'Messages', href: '/dashboard/support',    icon: MessageSquare   },
  { id: 'settings', label: 'Settings', href: '/dashboard/settings',   icon: Settings        },
];

const TABS_CLIENT: Tab[] = [
  { id: 'home',     label: 'Home',     href: '/dashboard',                    icon: LayoutDashboard },
  { id: 'portal',   label: 'My Event', href: '/dashboard/client-portal',      icon: Heart           },
  { id: 'msgs',     label: 'Messages', href: '/dashboard/support',            icon: MessageSquare   },
  { id: 'payments', label: 'Payments', href: '/dashboard/payments',           icon: DollarSign      },
  { id: 'settings', label: 'Settings', href: '/dashboard/settings',           icon: Settings        },
];

const TABS_VENDOR: Tab[] = [
  { id: 'home',     label: 'Home',     href: '/dashboard',            icon: LayoutDashboard },
  { id: 'events',   label: 'Events',   href: '/dashboard/events',     icon: CalendarDays    },
  { id: 'staff',    label: 'Staff',    href: '/dashboard/staff',      icon: Users           },
  { id: 'msgs',     label: 'Messages', href: '/dashboard/support',    icon: MessageSquare   },
  { id: 'settings', label: 'Settings', href: '/dashboard/settings',   icon: Settings        },
];

const ROLE_TABS: Record<UserRole, Tab[]> = {
  Mastermind:  TABS_MASTERMIND,
  Coordinator: TABS_COORDINATOR,
  DJ:          TABS_DJ,
  Client:      TABS_CLIENT,
  Vendor:      TABS_VENDOR,
};

// ── iQue Quick-Prompt Bottom Sheet ────────────────────────────────────────────

function IQueQuickSheet({ onClose }: { onClose: () => void }) {
  const PROMPTS = [
    'What\'s next on the schedule?',
    'Any vendor delays today?',
    'Summarize this event\'s status',
    'Draft a delay announcement',
    'Who\'s on shift right now?',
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
        className="relative w-full bg-[#0d0d14] border-t border-white/10 rounded-t-3xl overflow-hidden"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 400, damping: 38 }}
        drag="y"
        dragConstraints={{ top: 0 }}
        dragElastic={{ top: 0, bottom: 0.4 }}
        onDragEnd={(_, info) => { if (info.offset.y > 60) onClose(); }}
        style={{ paddingBottom: 'calc(5rem + env(safe-area-inset-bottom))' }}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-4">
          <div className="w-10 h-1 rounded-full bg-white/20" />
        </div>

        {/* Header */}
        <div className="px-5 pb-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/25 flex items-center justify-center">
            <Bot className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <p className="text-sm font-bold text-white">iQue</p>
            <p className="text-[11px] text-zinc-500">Quick Prompts</p>
          </div>
        </div>

        {/* Prompt chips */}
        <div className="px-4 space-y-2">
          {PROMPTS.map(p => (
            <Link
              key={p}
              href={`/dashboard/queo-ai?q=${encodeURIComponent(p)}`}
              onClick={onClose}
              className="flex items-center gap-3 w-full px-4 py-3 rounded-2xl bg-white/[0.03] border border-white/8 active:bg-white/8 transition-colors"
            >
              <Bot className="w-4 h-4 text-purple-400 shrink-0" />
              <span className="text-sm text-zinc-200">{p}</span>
            </Link>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Tab Item ──────────────────────────────────────────────────────────────────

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
      // Haptic-like scale bump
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
      className="flex-1 min-w-0 flex flex-col md:flex-row items-center justify-center gap-0.5 md:gap-2 px-1 py-1 relative"
      onPointerDown={handlePressStart}
      onPointerUp={handlePressEnd}
      onPointerLeave={handlePressEnd}
      aria-label={tab.label}
      aria-current={active ? 'page' : undefined}
    >
      {/* Active pill indicator */}
      {active && (
        <motion.div
          layoutId="bottom-nav-indicator"
          className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[3px] rounded-full bg-indigo-500"
          transition={{ type: 'spring', stiffness: 500, damping: 35 }}
        />
      )}

      <motion.div animate={controls}>
        {tab.id === 'iQue' && active ? (
          <motion.div
            animate={{ rotate: [0, 15, -15, 0] }}
            transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
          >
            <Icon className="w-4 h-4 md:w-[18px] md:h-[18px] text-purple-400" />
          </motion.div>
        ) : (
          <Icon
            className={`w-4 h-4 md:w-[18px] md:h-[18px] transition-colors ${
              active
                ? tab.id === 'iQue' ? 'text-purple-400' : 'text-indigo-400'
                : 'text-zinc-600'
            }`}
          />
        )}
      </motion.div>

      <span
        className={`text-[10px] md:text-xs leading-tight whitespace-nowrap font-semibold transition-colors ${
          active
            ? tab.id === 'iQue' ? 'text-purple-400' : 'text-indigo-400'
            : 'text-zinc-600'
        }`}
      >
        {tab.label}
      </span>

      {/* Long-press hint dot (only for iQue tab) */}
      {tab.id === 'iQue' && !active && (
        <div className="absolute bottom-1.5 w-1 h-1 rounded-full bg-purple-500/40" />
      )}
    </Link>
  );
}

// ── Main Nav ──────────────────────────────────────────────────────────────────

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { role } = useAppStore();
  const [showIQueSheet, setShowIQueSheet] = useState(false);

  const tabs = ROLE_TABS[role] ?? TABS_MASTERMIND;

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(href);
  };

  return (
    <>
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#0a0a0f]/95 border-t border-white/8 backdrop-blur-2xl"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        role="navigation"
        aria-label="Main navigation"
      >
        <div className="flex items-stretch h-12 md:h-11 md:max-w-2xl md:mx-auto">
          {tabs.map(tab => (
            <TabItem
              key={tab.id}
              tab={tab}
              active={isActive(tab.href)}
              onLongPress={tab.id === 'iQue' ? () => setShowIQueSheet(true) : undefined}
            />
          ))}
        </div>
      </nav>

      <AnimatePresence>
        {showIQueSheet && (
          <IQueQuickSheet onClose={() => setShowIQueSheet(false)} />
        )}
      </AnimatePresence>
    </>
  );
}
