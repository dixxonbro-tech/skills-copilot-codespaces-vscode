'use client';

/**
 * Mastermind Settings — sidebar-driven layout shell.
 * Wraps all /dashboard/settings/* pages with a persistent
 * left nav organized into logical groups.
 */

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  User, Lock, Bell, Building, Globe, CreditCard,
  Users, Shield, Zap, Database, Webhook, Mail,
  CalendarSync, Bot, ChevronRight, LogOut, ArrowLeft, Calendar, X,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { PlanLockBadge } from '@/components/billing/PlanGate';
import { useEntitlements } from '@/lib/useEntitlements';
import { useRouter } from 'next/navigation';
import { getSupabase } from '@/lib/supabase';

// Mirror of the MOCK_EVENTS from the event workspace layout
const SETTINGS_EVENT_LOOKUP: Record<string, { name: string; date: string }> = {
  '1': { name: 'Smith-Johnson Wedding',  date: 'Oct 15, 2026' },
  '2': { name: 'TechCorp Annual Summit', date: 'Nov 02, 2026' },
  '3': { name: 'Summer Vibes Festival',  date: 'Jul 20, 2026' },
  '4': { name: 'Davis Anniversary Gala', date: 'Sep 05, 2026' },
};

const SETTINGS_NAV = [
  {
    group: 'Your Account',
    items: [
      { label: 'Profile & Avatar',  href: '/dashboard/settings/profile',      icon: User,         desc: 'Photo, nickname, contact'         },
      { label: 'Security & Login',  href: '/dashboard/settings/security',     icon: Lock,         desc: 'Password, 2FA, active sessions'   },
      { label: 'Notifications',     href: '/dashboard/settings/notifications', icon: Bell,         desc: 'Email, SMS, push preferences'     },
    ],
  },
  {
    group: 'Your Company',
    items: [
      { label: 'Agency Profile',    href: '/dashboard/settings',              icon: Building,     desc: 'Name, logo, address, contact, email'  },
      { label: 'Booking Widget',    href: '/dashboard/settings/booking-widget',icon: Globe,        desc: 'Embed code, availability rules'   },
      { label: 'Billing & Plan',    href: '/dashboard/settings/billing',      icon: CreditCard,   desc: 'Subscription, invoices, upgrade'  },
    ],
  },
  {
    group: 'Team',
    items: [
      { label: 'Staff & HR',        href: '/dashboard/settings/staff-management', icon: Users,    desc: 'Employees, hire dates, roles',    feature: 'event_staff_manager' as const },
      { label: 'Role Permissions',  href: '/dashboard/settings/permissions',  icon: Shield,       desc: 'Access control per role',         feature: 'staff_permissions' as const },
    ],
  },
  {
    group: 'Integrations',
    items: [
      { label: 'Payout Methods',    href: '/dashboard/settings/stripe',       icon: CreditCard,   desc: 'Stripe Connect or PayPal'             },
      { label: 'Calendar Sync',     href: '/dashboard/settings/calendar-sync',icon: CalendarSync, desc: 'Google, Apple, iCal'              },
      { label: 'Email & Resend',    href: '/dashboard/settings/email',        icon: Mail,         desc: 'Sender domain, templates'         },
      { label: 'Webhooks & API',    href: '/dashboard/settings/webhooks',     icon: Webhook,      desc: 'Endpoints, secret keys'           },
    ],
  },
  {
    group: 'Platform',
    items: [
      { label: 'iQue Config',    href: '/dashboard/settings/iQue-config',  icon: Bot,          desc: 'Automation rules, model settings' },
      { label: 'Data & Privacy',    href: '/dashboard/settings/data',         icon: Database,     desc: 'Export, GDPR, delete account'     },
      { label: 'Offline & Sync',    href: '/dashboard/settings/sync',         icon: Zap,          desc: 'Cache mode, sync status'          },
    ],
  },
] as const;

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { addToast, activeEventId, setActiveEventId } = useAppStore();
  const { has } = useEntitlements();

  const activeEvent = activeEventId ? SETTINGS_EVENT_LOOKUP[activeEventId] : null;

  const handleLogout = async () => {
    try {
      const supabase = getSupabase();
      await supabase.auth.signOut();
      router.push('/login');
    } catch {
      addToast('Logout failed.', 'error');
    }
  };

  return (
    <div className="flex gap-0 -mx-8 -my-8 min-h-screen">

      {/* ── Settings sidebar ──────────────────────────────────────────── */}
      <aside className="w-64 shrink-0 border-r border-white/10 bg-[#09090c] hidden lg:flex flex-col sticky top-0 h-screen overflow-y-auto">
        {/* Event context banner — shown when navigated from an event workspace */}
        {activeEvent && (
          <div className="mx-3 mt-4 p-3 rounded-xl border border-indigo-500/25 bg-indigo-500/8 space-y-2">
            <div className="flex items-start justify-between gap-1">
              <div className="min-w-0">
                <p className="text-[9px] font-black text-indigo-400/70 uppercase tracking-widest">Event Context</p>
                <p className="text-xs font-bold text-indigo-200 truncate mt-0.5">{activeEvent.name}</p>
                <p className="text-[10px] text-indigo-400/50 flex items-center gap-1 mt-0.5">
                  <Calendar className="w-2.5 h-2.5" />{activeEvent.date}
                </p>
              </div>
              <button onClick={() => setActiveEventId(null)} className="p-0.5 text-indigo-500/50 hover:text-indigo-400 transition-colors shrink-0">
                <X className="w-3 h-3" />
              </button>
            </div>
            <Link href={`/dashboard/events/${activeEventId}`}
              className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-400 hover:text-indigo-300 transition-colors">
              <ArrowLeft className="w-3 h-3" /> Back to Event Workspace
            </Link>
          </div>
        )}

        <div className="px-5 pt-6 pb-4 border-b border-white/10">
          <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-1">Mastermind</p>
          <h2 className="text-lg font-black text-white">Settings</h2>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-6">
          {SETTINGS_NAV.map(({ group, items }) => (
            <div key={group}>
              <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest px-3 mb-1.5">{group}</p>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const { label, href, icon: Icon, desc } = item;
                  // A1-only sections stay visible but carry a lock badge, so the
                  // capability is discoverable rather than silently missing.
                  const feature = 'feature' in item ? item.feature : undefined;
                  const locked = feature ? !has(feature) : false;
                  const active = pathname === href || (href !== '/dashboard/settings' && pathname.startsWith(href));
                  return (
                    <Link
                      key={href}
                      href={href}
                      className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                        active
                          ? 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-300'
                          : 'border border-transparent text-zinc-500 hover:bg-white/5 hover:text-zinc-200 hover:border-white/10'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-indigo-400' : 'text-zinc-600 group-hover:text-zinc-400'}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold truncate flex items-center gap-1.5">
                          <span className="truncate">{label}</span>
                          {locked && <PlanLockBadge />}
                        </p>
                        <p className={`text-[9px] truncate ${active ? 'text-indigo-400/60' : 'text-zinc-700 group-hover:text-zinc-600'}`}>{desc}</p>
                      </div>
                      {active && <ChevronRight className="w-3 h-3 text-indigo-500 shrink-0" />}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Danger zone / logout */}
        <div className="p-4 border-t border-white/10">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-red-500/5 hover:bg-red-500/10 border border-red-500/10 hover:border-red-500/20 text-red-500 hover:text-red-400 text-xs font-bold transition-all"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign out
          </button>
        </div>
      </aside>

      {/* ── Content area ─────────────────────────────────────────────── */}
      <main className="flex-1 px-4 lg:px-10 py-6 lg:py-8 min-w-0">
        {children}
      </main>
    </div>
  );
}
