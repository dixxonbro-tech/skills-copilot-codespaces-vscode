'use client';

import { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Crown, Users, Music2, UserRound, Truck, ChevronDown, Eye,
} from 'lucide-react';
import { useAppStore, UserRole } from '@/lib/store';
import { getSupabase } from '@/lib/supabase';

/* ── Role metadata ─────────────────────────────────────────────────────────── */
const ROLES: {
  role: UserRole;
  label: string;
  sublabel: string;
  icon: React.ReactNode;
  color: string;
  ring: string;
  bg: string;
  activeBg: string;
  dot: string;
}[] = [
  {
    role: 'Mastermind',
    label: 'Mastermind',
    sublabel: 'Full platform oversight & controls',
    icon: <Crown className="w-4 h-4" />,
    color: 'text-violet-300',
    ring: 'ring-violet-500/40',
    bg: 'bg-violet-500/10',
    activeBg: 'bg-violet-500/20 border-violet-500/40',
    dot: 'bg-violet-400',
  },
  {
    role: 'Coordinator',
    label: 'Coordinator',
    sublabel: 'Event planning & client management',
    icon: <Users className="w-4 h-4" />,
    color: 'text-blue-300',
    ring: 'ring-blue-500/40',
    bg: 'bg-blue-500/10',
    activeBg: 'bg-blue-500/20 border-blue-500/40',
    dot: 'bg-blue-400',
  },
  {
    role: 'DJ',
    label: 'DJ',
    sublabel: 'Set lists, timeline & music control',
    icon: <Music2 className="w-4 h-4" />,
    color: 'text-pink-300',
    ring: 'ring-pink-500/40',
    bg: 'bg-pink-500/10',
    activeBg: 'bg-pink-500/20 border-pink-500/40',
    dot: 'bg-pink-400',
  },
  {
    role: 'Client',
    label: 'Client',
    sublabel: 'Event portal & vendor visibility',
    icon: <UserRound className="w-4 h-4" />,
    color: 'text-emerald-300',
    ring: 'ring-emerald-500/40',
    bg: 'bg-emerald-500/10',
    activeBg: 'bg-emerald-500/20 border-emerald-500/40',
    dot: 'bg-emerald-400',
  },
  {
    role: 'Vendor',
    label: 'Vendor',
    sublabel: 'Orders, deliverables & event specs',
    icon: <Truck className="w-4 h-4" />,
    color: 'text-amber-300',
    ring: 'ring-amber-500/40',
    bg: 'bg-amber-500/10',
    activeBg: 'bg-amber-500/20 border-amber-500/40',
    dot: 'bg-amber-400',
  },
];

const IS_DEV =
  process.env.NODE_ENV !== 'production' && process.env.NEXT_PUBLIC_DEV_BYPASS === 'true';

export default function RoleViewSelector() {
  const { role, setRole, isDevSandbox } = useAppStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const enabled = IS_DEV || isDevSandbox;

  // All hooks must be called before any conditional returns (Rules of Hooks)
  useEffect(() => {
    if (!enabled) return;
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [enabled]);

  // Hidden for non-developer production accounts
  if (!enabled) return null;

  const current = ROLES.find((r) => r.role === role) ?? ROLES[0];

  async function select(r: UserRole) {
    setRole(r);
    setOpen(false);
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
            body: JSON.stringify({ role: r }),
          });
        }
      } catch {
        // non-blocking
      }
    }
  }

  return (
    <div className="relative" ref={ref}>
      {/* ── Trigger ─────────────────────────────────────────────────── */}
      <button
        id="role-view-selector-trigger"
        onClick={() => setOpen((v) => !v)}
        className={`
          group flex items-center gap-2.5 px-3 py-1.5
          rounded-full border bg-white/5
          transition-all duration-200 select-none
          hover:bg-white/10
          ${open ? 'border-white/20 bg-white/10' : 'border-white/10'}
        `}
      >
        {/* Role color dot */}
        <span className={`w-2 h-2 rounded-full shrink-0 ${current.dot} shadow-[0_0_6px_currentColor]`} />

        {/* Icon */}
        <span className={`${current.color} transition-colors`}>
          {current.icon}
        </span>

        {/* Label */}
        <span className="text-[13px] font-semibold text-zinc-200 tracking-tight hidden sm:block">
          {current.label}
        </span>

        {/* Dev badge */}
        <span className="hidden md:flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-[9px] font-bold text-amber-400 uppercase tracking-widest">
          <Eye className="w-2.5 h-2.5" />
          {isDevSandbox ? 'Dev Sandbox' : 'Preview'}
        </span>

        <ChevronDown
          className={`w-3.5 h-3.5 text-zinc-500 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {/* ── Dropdown panel ──────────────────────────────────────────── */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 mt-2 w-72 z-[200]"
          >
            <div className="rounded-2xl border border-white/10 bg-[#0d0d12]/95 backdrop-blur-2xl shadow-2xl shadow-black/60 overflow-hidden">

              {/* Header */}
              <div className="px-4 pt-4 pb-3 border-b border-white/[0.06]">
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.12em] flex items-center gap-1.5">
                  <Eye className="w-3 h-3" />
                  Switch Profile View
                </p>
                <p className="text-[12px] text-zinc-400 mt-1">
                  {isDevSandbox
                    ? 'Toggle between developer sandbox role perspectives.'
                    : 'Toggle between role perspectives. Auth is bypassed in dev.'}
                </p>
              </div>

              {/* Role list */}
              <div className="p-2 space-y-0.5">
                {ROLES.map((r) => {
                  const isActive = r.role === role;
                  return (
                    <motion.button
                      key={r.role}
                      id={`role-option-${r.role.toLowerCase()}`}
                      onClick={() => select(r.role)}
                      whileHover={{ x: 2 }}
                      whileTap={{ scale: 0.98 }}
                      className={`
                        w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border
                        text-left transition-all duration-150
                        ${isActive
                          ? r.activeBg
                          : 'border-transparent hover:bg-white/[0.04] hover:border-white/[0.06]'
                        }
                      `}
                    >
                      {/* Icon badge */}
                      <div className={`
                        w-8 h-8 rounded-lg flex items-center justify-center shrink-0
                        ${isActive ? r.bg : 'bg-white/[0.04]'}
                        ${isActive ? r.color : 'text-zinc-500'}
                        transition-all
                      `}>
                        {r.icon}
                      </div>

                      {/* Labels */}
                      <div className="flex-1 min-w-0">
                        <p className={`text-[13px] font-semibold leading-none ${isActive ? 'text-white' : 'text-zinc-300'}`}>
                          {r.label}
                        </p>
                        <p className="text-[11px] text-zinc-500 mt-0.5 leading-snug truncate">
                          {r.sublabel}
                        </p>
                      </div>

                      {/* Active indicator */}
                      {isActive && (
                        <motion.div
                          layoutId="role-active-pip"
                          className={`w-2 h-2 rounded-full ${r.dot} shrink-0`}
                        />
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
