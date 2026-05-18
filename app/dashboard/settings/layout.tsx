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
  CalendarSync, Bot, ChevronRight, LogOut,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { useRouter } from 'next/navigation';
import { getSupabase } from '@/lib/supabase';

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
      { label: 'Staff & HR',        href: '/dashboard/settings/staff-management', icon: Users,    desc: 'Employees, hire dates, roles'     },
      { label: 'Role Permissions',  href: '/dashboard/settings/permissions',  icon: Shield,       desc: 'Access control per role'          },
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
      { label: 'Zynn AI Config',    href: '/dashboard/settings/zynn-config',  icon: Bot,          desc: 'Automation rules, model settings' },
      { label: 'Data & Privacy',    href: '/dashboard/settings/data',         icon: Database,     desc: 'Export, GDPR, delete account'     },
      { label: 'Offline & Sync',    href: '/dashboard/settings/sync',         icon: Zap,          desc: 'Cache mode, sync status'          },
    ],
  },
] as const;

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { addToast } = useAppStore();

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
      <aside className="w-64 shrink-0 border-r border-white/10 bg-[#09090c] flex flex-col sticky top-0 h-screen overflow-y-auto">
        <div className="px-5 pt-6 pb-4 border-b border-white/10">
          <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-1">Mastermind</p>
          <h2 className="text-lg font-black text-white">Settings</h2>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-6">
          {SETTINGS_NAV.map(({ group, items }) => (
            <div key={group}>
              <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest px-3 mb-1.5">{group}</p>
              <div className="space-y-0.5">
                {items.map(({ label, href, icon: Icon, desc }) => {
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
                        <p className="text-xs font-semibold truncate">{label}</p>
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
      <main className="flex-1 px-10 py-8 min-w-0">
        {children}
      </main>
    </div>
  );
}
