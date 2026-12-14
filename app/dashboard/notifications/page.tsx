'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence, type Variants } from 'framer-motion';
import {
  Bell,
  DollarSign,
  Calendar,
  ClipboardList,
  Package,
  Users,
  MessageSquare,
  Settings,
  CheckCheck,
  Inbox,
} from 'lucide-react';
import { useActivityFeed } from '@/hooks/useActivityFeed';
import type { ActivityItem } from '@/hooks/useActivityFeed';

const LS_KEY = 'upque_notif_read_ids';

type FilterType = 'all' | 'unread' | 'payment' | 'event' | 'task' | 'vendor' | 'system';

const FILTERS: { label: string; value: FilterType }[] = [
  { label: 'All', value: 'all' },
  { label: 'Unread', value: 'unread' },
  { label: 'Payment', value: 'payment' },
  { label: 'Event', value: 'event' },
  { label: 'Task', value: 'task' },
  { label: 'Vendor', value: 'vendor' },
  { label: 'System', value: 'system' },
];

type IconEntry = { icon: React.ReactNode; bg: string; border: string };

function getIconEntry(type: string): IconEntry {
  const map: Record<string, IconEntry> = {
    payment: {
      icon: <DollarSign className="w-4 h-4 text-emerald-400" />,
      bg: 'bg-emerald-500/10',
      border: 'border-emerald-500/20',
    },
    event: {
      icon: <Calendar className="w-4 h-4 text-indigo-400" />,
      bg: 'bg-indigo-500/10',
      border: 'border-indigo-500/20',
    },
    task: {
      icon: <ClipboardList className="w-4 h-4 text-blue-400" />,
      bg: 'bg-blue-500/10',
      border: 'border-blue-500/20',
    },
    vendor: {
      icon: <Package className="w-4 h-4 text-amber-400" />,
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/20',
    },
    staff: {
      icon: <Users className="w-4 h-4 text-purple-400" />,
      bg: 'bg-purple-500/10',
      border: 'border-purple-500/20',
    },
    client: {
      icon: <MessageSquare className="w-4 h-4 text-rose-400" />,
      bg: 'bg-rose-500/10',
      border: 'border-rose-500/20',
    },
    system: {
      icon: <Settings className="w-4 h-4 text-zinc-400" />,
      bg: 'bg-white/5',
      border: 'border-white/10',
    },
  };
  return map[type] ?? map.system;
}

function loadReadIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as string[];
    return new Set(parsed);
  } catch {
    return new Set();
  }
}

function saveReadIds(ids: Set<string>) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LS_KEY, JSON.stringify([...ids]));
  } catch {
    // ignore storage errors
  }
}

export default function NotificationsPage() {
  const { items: notifications, loading } = useActivityFeed(50);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [mounted, setMounted] = useState(false);

  // Load readIds from localStorage on mount
  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      const stored = loadReadIds();
      setReadIds(stored);
      setMounted(true);
    });
    return () => { cancelled = true; };
  }, []);

  const unreadCount = notifications.filter((n) => !readIds.has(n.id)).length;

  const markAllRead = useCallback(() => {
    const newIds = new Set([...readIds, ...notifications.map((n) => n.id)]);
    setReadIds(newIds);
    saveReadIds(newIds);
  }, [readIds, notifications]);

  const markRead = useCallback(
    (id: string) => {
      if (readIds.has(id)) return;
      const newIds = new Set([...readIds, id]);
      setReadIds(newIds);
      saveReadIds(newIds);
    },
    [readIds]
  );

  const filtered: ActivityItem[] = notifications.filter((n) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'unread') return !readIds.has(n.id);
    return n.type === activeFilter;
  });

  const containerVariants: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: 0.04 } },
  };

  const rowVariants: Variants = {
    hidden: { opacity: 0, x: -12 },
    show: { opacity: 1, x: 0, transition: { duration: 0.25, ease: 'easeOut' as const } },
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-white">
      {/* Sticky Header */}
      <div className="sticky top-0 z-30 bg-[#09090b]/90 backdrop-blur-xl border-b border-white/[0.06]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
              <Bell className="w-4 h-4 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white leading-tight">Notifications</h1>
              {mounted && !loading && (
                <p className="text-[11px] text-zinc-500 leading-none mt-0.5">
                  {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
                </p>
              )}
            </div>
          </div>

          <AnimatePresence>
            {unreadCount > 0 && mounted && (
              <motion.button
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                onClick={markAllRead}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/25 hover:bg-indigo-500/20 text-indigo-400 hover:text-indigo-300 transition-all text-xs font-bold"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark all read</span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* Filter Tabs */}
        <div className="max-w-3xl mx-auto px-4 sm:px-6 pb-3">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            {FILTERS.map((f) => {
              const isActive = activeFilter === f.value;
              return (
                <button
                  key={f.value}
                  id={`notif-filter-${f.value}`}
                  onClick={() => setActiveFilter(f.value)}
                  className={`relative shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-[0_0_16px_rgba(99,102,241,0.35)]'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.06] bg-white/[0.03] border border-white/[0.07]'
                  }`}
                >
                  {f.label}
                  {f.value === 'unread' && unreadCount > 0 && mounted && (
                    <span className="ml-1.5 inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-[9px] font-black text-white">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6">
        {loading ? (
          /* Skeleton */
          <div className="space-y-3">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="flex gap-3 p-4 rounded-2xl bg-white/[0.03] border border-white/[0.06] animate-pulse"
              >
                <div className="w-9 h-9 rounded-xl bg-white/10 shrink-0" />
                <div className="flex-1 space-y-2 pt-1">
                  <div className="h-3 bg-white/10 rounded-full w-3/4" />
                  <div className="h-2.5 bg-white/5 rounded-full w-1/4" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          /* Empty State */
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="flex flex-col items-center justify-center py-24 text-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mb-4">
              <Inbox className="w-7 h-7 text-zinc-600" />
            </div>
            <p className="text-sm font-semibold text-zinc-400 mb-1">
              {activeFilter === 'unread' ? 'All caught up!' : 'No notifications'}
            </p>
            <p className="text-xs text-zinc-600">
              {activeFilter === 'unread'
                ? 'You have no unread notifications.'
                : `Nothing here for "${FILTERS.find((f) => f.value === activeFilter)?.label ?? activeFilter}" yet.`}
            </p>
          </motion.div>
        ) : (
          /* Notification List */
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="space-y-2"
          >
            {filtered.map((n) => {
              const isUnread = !readIds.has(n.id);
              const { icon, bg, border } = getIconEntry(n.type);

              return (
                <motion.div
                  key={n.id}
                  variants={rowVariants}
                  layout
                  onClick={() => markRead(n.id)}
                  className={`
                    group relative flex gap-3 p-4 rounded-2xl border cursor-pointer
                    transition-all duration-200 overflow-hidden
                    ${
                      isUnread
                        ? 'bg-indigo-950/30 border-indigo-500/20 hover:bg-indigo-950/50'
                        : 'bg-white/[0.025] border-white/[0.06] hover:bg-white/[0.05] opacity-70 hover:opacity-90'
                    }
                  `}
                >
                  {/* Unread left-border accent */}
                  {isUnread && (
                    <span className="absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full bg-indigo-500" />
                  )}

                  {/* Icon */}
                  <div
                    className={`w-9 h-9 rounded-xl ${bg} border ${border} flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-105 transition-transform`}
                  >
                    {icon}
                  </div>

                  {/* Text */}
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm leading-snug ${
                        isUnread ? 'text-white font-medium' : 'text-zinc-400 font-normal'
                      }`}
                    >
                      {n.description}
                    </p>
                    <p className="text-[11px] text-zinc-600 mt-1">{n.time_ago}</p>
                  </div>

                  {/* Unread dot */}
                  {isUnread && (
                    <span className="shrink-0 mt-2 w-2 h-2 rounded-full bg-indigo-400 shadow-[0_0_6px_rgba(129,140,248,0.6)]" />
                  )}
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </div>
    </div>
  );
}
