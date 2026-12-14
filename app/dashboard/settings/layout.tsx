'use client';

/**
 * Mastermind Settings — compact sidebar + mobile/tablet quick-nav layout shell.
 * Wraps all /dashboard/settings/* pages with a persistent left nav on desktop
 * and a sleek horizontal pill bar on mobile & tablet.
 */

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  User, Lock, Bell, Building, Globe, CreditCard,
  Users, Shield, Zap, Database, Webhook, Mail,
  CalendarSync, Bot, ChevronRight, LogOut, ArrowLeft, Calendar, X,
  Palette, AlertTriangle, SlidersHorizontal,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { PlanLockBadge } from '@/components/billing/PlanGate';
import { useEntitlements } from '@/lib/useEntitlements';
import { getSupabase } from '@/lib/supabase';

const SETTINGS_EVENT_LOOKUP: Record<string, { name: string; date: string }> = {
  '1': { name: 'Smith-Johnson Wedding',  date: 'Oct 15, 2026' },
  '2': { name: 'TechCorp Annual Summit', date: 'Nov 02, 2026' },
  '3': { name: 'Summer Vibes Festival',  date: 'Jul 20, 2026' },
  '4': { name: 'Davis Anniversary Gala', date: 'Sep 05, 2026' },
};

interface SettingsNavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  desc: string;
  feature?: 'event_staff_manager' | 'staff_permissions';
}

interface SettingsNavGroup {
  group: string;
  items: SettingsNavItem[];
}

const SETTINGS_NAV: SettingsNavGroup[] = [
  {
    group: 'Overview',
    items: [
      { label: 'System Overview',   href: '/dashboard/settings',                 icon: SlidersHorizontal, desc: 'All settings & quick controls' },
    ],
  },
  {
    group: 'Your Account',
    items: [
      { label: 'Profile & Avatar',  href: '/dashboard/settings/profile',         icon: User,         desc: 'Photo, nickname, contact'       },
      { label: 'Security & Login',  href: '/dashboard/settings/security',        icon: Lock,         desc: 'Password, 2FA, sessions'        },
      { label: 'Notifications',     href: '/dashboard/settings/notifications',   icon: Bell,         desc: 'Email, SMS, in-app alerts'      },
    ],
  },
  {
    group: 'Your Company',
    items: [
      { label: 'Business Info',     href: '/dashboard/settings/business',        icon: Building,     desc: 'Entity, address, tax & defaults'},
      { label: 'Brand Settings',    href: '/dashboard/settings/branding',        icon: Palette,      desc: 'Logo, colors, portal theme'     },
      { label: 'Booking Widget',    href: '/dashboard/settings/booking-widget',  icon: Globe,        desc: 'Embed code, availability'       },
      { label: 'Billing & Plan',    href: '/dashboard/settings/billing',         icon: CreditCard,   desc: 'Subscription, invoices'         },
    ],
  },
  {
    group: 'Team',
    items: [
      { label: 'Staff & HR',        href: '/dashboard/settings/staff-management',icon: Users,        desc: 'Employees, hire dates, roles',  feature: 'event_staff_manager' },
      { label: 'Role Permissions',  href: '/dashboard/settings/permissions',     icon: Shield,       desc: 'Access control matrix',         feature: 'staff_permissions' },
    ],
  },
  {
    group: 'Integrations',
    items: [
      { label: 'Payout Methods',    href: '/dashboard/settings/stripe',          icon: CreditCard,   desc: 'Stripe Connect & PayPal'        },
      { label: 'Calendar Sync',     href: '/dashboard/settings/calendar-sync',   icon: CalendarSync, desc: 'Google, Outlook, Apple, iCal'   },
      { label: 'Email & Resend',    href: '/dashboard/settings/email',           icon: Mail,         desc: 'Automated templates & tokens'   },
      { label: 'Webhooks & API',    href: '/dashboard/settings/webhooks',        icon: Webhook,      desc: 'Endpoints & signing secrets'    },
    ],
  },
  {
    group: 'Platform',
    items: [
      { label: 'iQue Config',       href: '/dashboard/settings/queo-config',     icon: Bot,          desc: 'Voice, tone & automations'      },
      { label: 'Offline & Sync',    href: '/dashboard/settings/sync',            icon: Zap,          desc: 'Connected services & status'    },
      { label: 'Data & Privacy',    href: '/dashboard/settings/data',            icon: Database,     desc: 'Exports, GDPR, consent'         },
      { label: 'Danger Zone',       href: '/dashboard/settings/danger',          icon: AlertTriangle,desc: 'Resets, transfers & deletion'   },
    ],
  },
];

const ALL_NAV_ITEMS: SettingsNavItem[] = SETTINGS_NAV.flatMap((g) => g.items);

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { role, addToast, activeEventId, setActiveEventId, resetSessionState } = useAppStore();
  const { has } = useEntitlements();

  const isPersonalSettings =
    pathname.startsWith('/dashboard/settings/profile') ||
    pathname.startsWith('/dashboard/settings/security') ||
    pathname.startsWith('/dashboard/settings/notifications');

  const isAuthorizedForSettings =
    role === 'Mastermind' || (role === 'Coordinator' && isPersonalSettings) || isPersonalSettings;

  useEffect(() => {
    if (!isAuthorizedForSettings) {
      router.replace('/dashboard');
    }
  }, [isAuthorizedForSettings, router]);

  if (!isAuthorizedForSettings) {
    return null;
  }

  const activeEvent = activeEventId ? SETTINGS_EVENT_LOOKUP[activeEventId] : null;

  const isItemActive = (href: string) =>
    href === '/dashboard/settings'
      ? pathname === '/dashboard/settings'
      : pathname === href || pathname.startsWith(`${href}/`);

  const handleLogout = async () => {
    try {
      const supabase = getSupabase();
      await supabase.auth.signOut();
      resetSessionState();
      router.push('/login');
    } catch {
      addToast('Logout failed.', 'error');
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-0 -mx-3 md:-mx-4 mt-0 mb-0 lg:-my-4 min-h-[calc(100dvh-3rem)]">
      {/* ── Mobile & Tablet Sub-Nav Bar (sits cleanly below header, never overlapping content) ── */}
      <nav
        aria-label="Settings sections"
        className="lg:hidden bg-[#09090c] border-y border-white/10 px-3 sm:px-5 py-2 shrink-0"
      >
        <div className="flex items-center gap-1.5 overflow-x-auto md:flex-wrap pb-1 md:pb-0">
          {ALL_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-all ${
                  active
                    ? 'bg-indigo-600/25 border-indigo-400/50 text-white shadow-sm shadow-indigo-500/15'
                    : 'bg-white/[0.04] border-white/10 text-zinc-300 hover:text-white hover:bg-white/[0.08]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-indigo-300' : 'text-zinc-300'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* ── Desktop Settings Sidebar (fitted to screen) ─────────────────── */}
      <aside className="w-56 shrink-0 border-r border-white/10 bg-[#09090c] hidden lg:flex flex-col sticky top-0 h-[calc(100dvh-3rem)]">
        {activeEvent && (
          <div className="mx-2.5 mt-2.5 p-2.5 rounded-xl border border-indigo-500/25 bg-indigo-500/8 space-y-1.5">
            <div className="flex items-start justify-between gap-1">
              <div className="min-w-0">
                <p className="text-[8px] font-black text-indigo-400/70 uppercase tracking-widest">Event Context</p>
                <p className="text-[11px] font-bold text-indigo-200 truncate">{activeEvent.name}</p>
                <p className="text-[9px] text-indigo-400/60 flex items-center gap-1">
                  <Calendar className="w-2.5 h-2.5" />{activeEvent.date}
                </p>
              </div>
              <button onClick={() => setActiveEventId(null)} className="p-0.5 text-indigo-500/50 hover:text-indigo-400 transition-colors shrink-0">
                <X className="w-3 h-3" />
              </button>
            </div>
            <Link
              href={`/dashboard/events/${activeEventId}`}
              className="flex items-center gap-1 text-[10px] font-bold text-indigo-400 hover:text-indigo-300 transition-colors"
            >
              <ArrowLeft className="w-2.5 h-2.5" /> Back to Event
            </Link>
          </div>
        )}

        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
          <div>
            <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest leading-none">Mastermind</p>
            <h2 className="text-sm font-black text-white mt-0.5">Settings</h2>
          </div>
          <span className="text-[9px] font-mono text-zinc-600 bg-white/[0.03] border border-white/[0.07] px-1.5 py-0.5 rounded">
            v2.4
          </span>
        </div>

        <nav className="flex-1 px-2 py-2.5 space-y-3 overflow-y-auto">
          {SETTINGS_NAV.map(({ group, items }) => (
            <div key={group}>
              <p className="text-[8.5px] font-black text-zinc-600 uppercase tracking-widest px-2.5 mb-1">{group}</p>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const { label, href, icon: Icon } = item;
                  const feature = 'feature' in item ? item.feature : undefined;
                  const locked = feature ? !has(feature) : false;
                  const active = isItemActive(href);
                  const isDanger = href.endsWith('/danger');
                  return (
                    <Link
                      key={href}
                      href={href}
                      title={item.desc}
                      className={`group flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg transition-all ${
                        active
                          ? isDanger
                            ? 'bg-red-500/15 border border-red-500/30 text-red-300'
                            : 'bg-indigo-500/12 border border-indigo-500/25 text-indigo-300'
                          : isDanger
                            ? 'border border-transparent text-zinc-500 hover:bg-red-500/8 hover:text-red-300'
                            : 'border border-transparent text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200'
                      }`}
                    >
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active
                            ? isDanger ? 'text-red-400' : 'text-indigo-400'
                            : isDanger ? 'text-red-500/60 group-hover:text-red-400' : 'text-zinc-500 group-hover:text-zinc-300'
                        }`}
                      />
                      <span className="flex-1 text-[11.5px] font-semibold truncate flex items-center gap-1.5">
                        <span className="truncate">{label}</span>
                        {locked && <PlanLockBadge />}
                      </span>
                      {active && <ChevronRight className="w-3 h-3 text-indigo-400 shrink-0" />}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-2.5 border-t border-white/10">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg bg-red-500/5 hover:bg-red-500/10 border border-red-500/15 hover:border-red-500/25 text-red-400 text-[11px] font-bold transition-all"
          >
            <LogOut className="w-3 h-3" /> Sign out
          </button>
        </div>
      </aside>

      {/* ── Content Area ────────────────────────────────────────────────── */}
      <div className="flex-1 px-3 sm:px-5 lg:px-6 pt-4 pb-6 min-w-0">
        {children}
      </div>
    </div>
  );
}
