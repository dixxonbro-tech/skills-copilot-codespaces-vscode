'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import {
  Settings, UserCircle, Building, Shield, CalendarDays, Link as LinkIcon,
  Lock, Mail, Cloud, Bot, Users, CreditCard as CreditCardIcon, Music,
  ArrowUpRight, X, Calendar, MapPin, Bell, Palette,
  AlertTriangle, Save, Globe, Webhook, Database, Check, Copy,
} from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useAppStore } from '@/lib/store';

const MOCK_EVENTS_SETTINGS: Record<string, { name: string; date: string; location: string; type: string }> = {
  '1': { name: 'Smith-Johnson Wedding',  date: 'Oct 15, 2026', location: 'The Grand Estate, NY', type: 'Wedding'       },
  '2': { name: 'TechCorp Annual Summit', date: 'Nov 02, 2026', location: 'Moscone Center, SF',   type: 'Corporate'     },
  '3': { name: 'Summer Vibes Festival',  date: 'Jul 20, 2026', location: 'Golden Gate Park',     type: 'Concert'       },
  '4': { name: 'Davis Anniversary Gala', date: 'Sep 05, 2026', location: 'Ritz Carlton, Chicago',type: 'Private Party' },
};

const TABS = ['Owner Profile', 'Company Settings', 'Staff & HR', 'Extended Settings', 'Resilience & AI'] as const;
type TabName = typeof TABS[number];

function MiniToggle({ enabled, onToggle, color = 'bg-indigo-600' }: { enabled: boolean; onToggle: () => void; color?: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`w-9 h-5 rounded-full transition-all relative shrink-0 ${enabled ? color : 'bg-white/10'}`}
    >
      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${enabled ? 'left-4.5' : 'left-0.5'}`} />
    </button>
  );
}

export default function SystemSettingsPage() {
  const [activeTab, setActiveTab] = useState<TabName>('Owner Profile');
  const [mobileView, setMobileView] = useState<'directory' | 'tabs'>('directory');
  const [saved, setSaved] = useState(false);

  const { isOnline, setIsOnline, lastSyncedAt, pendingChangesCount, activeEventId, setActiveEventId, role, addToast } = useAppStore();
  const activeEvent = activeEventId ? MOCK_EVENTS_SETTINGS[activeEventId] : null;

  // Interactive compact state
  const [emailNotif, setEmailNotif] = useState(true);
  const [smsNotif, setSmsNotif] = useState(true);
  const [bgSync, setBgSync] = useState(true);
  const [autoRsvp, setAutoRsvp] = useState(true);
  const [autoLogistics, setAutoLogistics] = useState(false);
  const [confidence, setConfidence] = useState(85);
  const [marginAlert, setMarginAlert] = useState(20);
  const [autoDjEnabled, setAutoDjEnabled] = useState(false);
  const [crossfade, setCrossfade] = useState(3);
  const [cuePlay, setCuePlay] = useState(true);
  const [cueStop, setCueStop] = useState(false);
  const [cueDuck, setCueDuck] = useState(true);
  const [webhookEvts, setWebhookEvts] = useState<Record<string, boolean>>({
    'event.created': true,
    'invoice.paid': true,
    'guest.rsvp': true,
    'timeline.updated': false,
  });

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [setIsOnline]);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    addToast('✅ System settings saved.', 'success');
  };

  const QUICK_DIRECTORY = [
    {
      group: 'Account & Security',
      items: [
        { icon: UserCircle,     label: 'Profile & Avatar',  desc: 'Photo, name & timezone',   href: '/dashboard/settings/profile',       color: 'text-indigo-400' },
        { icon: Bell,           label: 'Notifications',     desc: 'Email, SMS & push matrix', href: '/dashboard/settings/notifications', color: 'text-blue-400'   },
        { icon: Shield,         label: 'Security & 2FA',    desc: 'Password & sessions',      href: '/dashboard/settings/security',      color: 'text-emerald-400'},
        { icon: CreditCardIcon, label: 'Billing & Plan',    desc: 'SP1 / A1 & invoices',      href: '/dashboard/settings/billing',       color: 'text-violet-400' },
      ],
    },
    {
      group: 'Company & Team',
      items: [
        { icon: Building,       label: 'Business Info',     desc: 'Entity, EIN & defaults',   href: '/dashboard/settings/business',         color: 'text-indigo-400' },
        { icon: Palette,        label: 'Brand Settings',    desc: 'Logo, colors & surfaces',  href: '/dashboard/settings/branding',         color: 'text-purple-400' },
        { icon: Users,          label: 'Staff & HR Hub',    desc: 'Roster, onboarding & pay', href: '/dashboard/settings/staff-management', color: 'text-emerald-400'},
        { icon: Shield,         label: 'Role Permissions',  desc: '5-role access matrix',     href: '/dashboard/settings/permissions',      color: 'text-amber-400'  },
        { icon: Globe,          label: 'Booking Widget',    desc: 'Embed & availability',     href: '/dashboard/settings/booking-widget',   color: 'text-cyan-400'   },
        { icon: AlertTriangle,  label: 'Danger Zone',       desc: 'Resets & termination',     href: '/dashboard/settings/danger',           color: 'text-red-400'    },
      ],
    },
    {
      group: 'Integrations & Platform',
      items: [
        { icon: Bot,            label: 'iQue AI Config',    desc: 'Voice, tone & rules',      href: '/dashboard/settings/queo-config',   color: 'text-indigo-400' },
        { icon: CreditCardIcon, label: 'Payout Methods',    desc: 'Stripe & PayPal',          href: '/dashboard/settings/stripe',        color: 'text-emerald-400'},
        { icon: CalendarDays,   label: 'Calendar Sync',     desc: 'Google, Outlook, iCal',    href: '/dashboard/settings/calendar-sync', color: 'text-blue-400'   },
        { icon: Mail,           label: 'Email Templates',   desc: 'Automated client emails',  href: '/dashboard/settings/email',         color: 'text-purple-400' },
        { icon: Webhook,        label: 'Webhooks & API',    desc: 'Endpoints & secrets',      href: '/dashboard/settings/webhooks',      color: 'text-amber-400'  },
        { icon: Database,       label: 'Data & Sync',       desc: 'Exports, GDPR & cache',    href: '/dashboard/settings/data',          color: 'text-cyan-400'   },
      ],
    },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      {/* ── Page Header (Title + Mobile View Toggle on top, Menu Bar neatly below) ─ */}
      <div className="flex flex-col gap-3 pb-3 border-b border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2.5 leading-tight tracking-tight">
              <Settings className="w-5 h-5 text-indigo-400 shrink-0" />
              System Settings
            </h1>
            <p className="text-xs sm:text-sm text-zinc-300 mt-0.5">
              Control plane for profile, agency, team, AutoDJ, and iQue resilience.
            </p>
          </div>

          {/* Mobile/Tablet view mode toggle */}
          <div className="flex lg:hidden items-center gap-1 bg-[#0b0b10] border border-white/15 p-1 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setMobileView('directory')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                mobileView === 'directory'
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/25'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              Directory
            </button>
            <button
              type="button"
              onClick={() => setMobileView('tabs')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                mobileView === 'tabs'
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/25'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              Quick Edit
            </button>
          </div>
        </div>

        {/* Inline Pill Tabs + Save Button placed cleanly below the page header */}
        <div className={`flex-wrap items-center justify-between gap-2.5 ${mobileView === 'directory' ? 'hidden lg:flex' : 'flex'}`}>
          <div className="flex flex-wrap items-center gap-1.5 bg-[#0b0b10] border border-white/10 p-1.5 rounded-xl">
            {TABS.map(tab => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap border transition-all ${
                  activeTab === tab
                    ? 'bg-indigo-600/25 border-indigo-400/50 text-white shadow-sm shadow-indigo-500/15'
                    : 'bg-transparent border-transparent text-zinc-300 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSave}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all ${
              saved ? 'bg-emerald-500 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-500/20'
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            {saved ? 'Saved!' : 'Save'}
          </button>
        </div>
      </div>

      {/* ── Compact Event Context Bar (if navigated from an event) ────────── */}
      {activeEvent && (
        <div className="px-3.5 py-2 rounded-xl border border-indigo-500/25 bg-indigo-500/8 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest px-1.5 py-0.5 rounded bg-indigo-500/15">Event Context</span>
            <span className="text-xs font-bold text-white truncate">{activeEvent.name}</span>
            <span className="text-[11px] text-indigo-300/70 hidden sm:inline-flex items-center gap-1">
              <Calendar className="w-3 h-3" />{activeEvent.date}
            </span>
            <span className="text-[11px] text-indigo-300/70 hidden md:inline-flex items-center gap-1">
              <MapPin className="w-3 h-3" />{activeEvent.location}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {[
              { label: 'Workspace', href: `/dashboard/events/${activeEventId}` },
              { label: 'Budget',    href: `/dashboard/events/${activeEventId}/budget` },
              { label: 'Timeline',  href: `/dashboard/events/${activeEventId}/timeline` },
            ].map(({ label, href }) => (
              <Link key={label} href={href} className="px-2 py-1 rounded-md bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 text-[10.5px] font-bold flex items-center gap-0.5">
                {label} <ArrowUpRight className="w-2.5 h-2.5" />
              </Link>
            ))}
            <button onClick={() => setActiveEventId(null)} className="p-1 text-indigo-400/60 hover:text-indigo-300">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ── Mobile & Tablet Compact Directory (< lg when in directory mode) ─ */}
      {mobileView === 'directory' && (
        <div className="lg:hidden space-y-3">
          {QUICK_DIRECTORY.map(section => (
            <div key={section.group} className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
              <div className="px-3.5 py-1.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
                <span className="text-[9.5px] font-black uppercase tracking-widest text-zinc-400">{section.group}</span>
                <span className="text-[9.5px] text-zinc-600">{section.items.length} modules</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 divide-x divide-y divide-white/5">
                {section.items.map(({ icon: Icon, label, desc, href, color }) => (
                  <Link
                    key={href}
                    href={href}
                    className="flex items-center gap-2.5 p-2.5 hover:bg-white/[0.03] active:bg-white/[0.05] transition-colors min-w-0"
                  >
                    <div className="w-7 h-7 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center shrink-0">
                      <Icon className={`w-3.5 h-3.5 ${color}`} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{label}</p>
                      <p className="text-[10px] text-zinc-500 truncate">{desc}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Main Tab Views (Always visible on desktop lg+, or Quick Edit on mobile/tablet) ─ */}
      <div className={mobileView === 'directory' ? 'hidden lg:block' : 'block'}>
        {/* TAB 1: OWNER PROFILE */}
        {activeTab === 'Owner Profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-start">
            {/* Left Table: Personal Information */}
            <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                  <UserCircle className="w-3.5 h-3.5 text-indigo-400" /> Personal Identity
                </span>
                <Link href="/dashboard/settings/profile" className="text-[10.5px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-0.5">
                  Full Profile <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>
              <div className="divide-y divide-white/5">
                <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
                  Verified Mastermind Record
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <span className="text-xs text-zinc-400 flex items-center gap-1.5">Legal Name <Lock className="w-3 h-3 text-zinc-600" /></span>
                  <input type="text" disabled defaultValue="Sarah Jenkins" className="w-48 bg-black/25 border border-white/5 rounded-lg px-3 py-1 text-xs text-zinc-500 cursor-not-allowed" />
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <span className="text-xs text-zinc-400 flex items-center gap-1.5">System Role <Lock className="w-3 h-3 text-zinc-600" /></span>
                  <input type="text" disabled defaultValue={`${role} / Owner`} className="w-48 bg-black/25 border border-white/5 rounded-lg px-3 py-1 text-xs text-zinc-500 cursor-not-allowed" />
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <span className="text-xs text-zinc-400 flex items-center gap-1.5">Billing Zip <Lock className="w-3 h-3 text-zinc-600" /></span>
                  <input type="text" disabled defaultValue="90210" className="w-48 bg-black/25 border border-white/5 rounded-lg px-3 py-1 text-xs font-mono text-zinc-500 cursor-not-allowed" />
                </div>
                <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
                  Editable Display Preferences
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-zinc-300">Display Name</label>
                  <input type="text" defaultValue="Sarah J." className="w-48 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none" />
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-zinc-300">Pronouns</label>
                  <input type="text" defaultValue="She/Her" className="w-48 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none" />
                </div>
              </div>
            </div>

            {/* Right Table: Security & Notifications */}
            <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-emerald-400" /> Credentials & Alerts
                </span>
                <Link href="/dashboard/settings/security" className="text-[10.5px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-0.5">
                  2FA & Sessions <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>
              <div className="divide-y divide-white/5">
                <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
                  Account Credentials
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-zinc-300">Login Email</label>
                  <input type="email" defaultValue="sarah@upque.app" className="w-52 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none" />
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-zinc-300">Password</label>
                  <input type="password" defaultValue="********" className="w-52 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none" />
                </div>
                <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500 flex items-center justify-between">
                  <span>Direct Notification Channels</span>
                  <Link href="/dashboard/settings/notifications" className="text-[9.5px] text-indigo-400 hover:text-indigo-300 normal-case font-bold">
                    Channel Matrix →
                  </Link>
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-zinc-300">Email Notifications</p>
                    <p className="text-[10px] text-zinc-500">Daily digest, RSVPs & contract alerts</p>
                  </div>
                  <MiniToggle enabled={emailNotif} onToggle={() => setEmailNotif(!emailNotif)} />
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-zinc-300">SMS Day-of Dispatch Alerts</p>
                    <p className="text-[10px] text-zinc-500">Urgent timeline & deposit confirmations</p>
                  </div>
                  <MiniToggle enabled={smsNotif} onToggle={() => setSmsNotif(!smsNotif)} />
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-zinc-300">SMS Mobile Number</label>
                  <input type="tel" defaultValue="(555) 123-4567" className="w-44 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: COMPANY SETTINGS */}
        {activeTab === 'Company Settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-start">
            {/* Left Table: Agency Profile & Client Experience */}
            <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-indigo-400" /> Agency Profile & Access
                </span>
                <span className="text-[10px] font-mono text-zinc-400 bg-white/5 px-2 py-0.5 rounded border border-white/10">
                  ID: ZYN-7839-4A
                </span>
              </div>
              <div className="divide-y divide-white/5">
                <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
                  Basic Organization Info
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-zinc-300">Company Name</label>
                  <input type="text" defaultValue="upQue Events LLC" className="w-52 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none" />
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-zinc-300">Industry Classification</label>
                  <select defaultValue="Event Coordinator" className="w-52 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none">
                    <option value="DJ/Audio">DJ / Audio Services</option>
                    <option value="Event Coordinator">Event Coordinator / Planner</option>
                    <option value="Photography">Photography / Videography</option>
                  </select>
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-zinc-300">Company Size (Payroll)</label>
                  <select defaultValue="2-5" className="w-52 bg-black/40 border border-white/10 focus:border-indigo-500/50 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none">
                    <option value="1">1 (Solo Proprietor)</option>
                    <option value="2-5">2-5 staff</option>
                    <option value="6-15">6-15 staff</option>
                    <option value="16+">16+ staff</option>
                  </select>
                </div>
                <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
                  Client Experience & Marketing
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-zinc-300">Event Service Types</span>
                  <span className="px-2.5 py-1 rounded-lg bg-black/40 border border-white/10 text-xs text-zinc-300">
                    Weddings, Corporate, DJ
                  </span>
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-zinc-300">Guest Portal & Branding</span>
                  <Link href="/dashboard/settings/branding" className="px-2.5 py-1 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 text-xs font-bold flex items-center gap-1">
                    Configure Brand <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-zinc-300">Public Booking Widget</span>
                  <Link href="/dashboard/settings/booking-widget" className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-bold flex items-center gap-1">
                    Embed & Rules <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Right Table: Company Modules & Integrations Matrix */}
            <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                  <LinkIcon className="w-3.5 h-3.5 text-indigo-400" /> Company Modules & Integrations
                </span>
                <span className="text-[10px] text-emerald-400 font-bold">All Systems Ready</span>
              </div>
              <div className="divide-y divide-white/5">
                <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
                  Governance & Administration
                </div>
                {[
                  { label: 'Business Information', desc: 'Legal entity, EIN, address & tax defaults', href: '/dashboard/settings/business', badge: 'Verified', badgeColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25' },
                  { label: 'Brand Settings',       desc: 'Logo mark, color palette & surface matrix', href: '/dashboard/settings/branding', badge: 'Active',   badgeColor: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/25' },
                  { label: 'Role Permissions',     desc: '5-role feature access control matrix',      href: '/dashboard/settings/permissions', badge: '17 Rules', badgeColor: 'text-purple-400 bg-purple-500/10 border-purple-500/25' },
                  { label: 'Danger Zone',          desc: 'Workspace resets, key rotation & deletion', href: '/dashboard/settings/danger',   badge: 'Protected',badgeColor: 'text-red-400 bg-red-500/10 border-red-500/25' },
                ].map(row => (
                  <Link key={row.href} href={row.href} className="px-4 py-2 flex items-center justify-between gap-2 hover:bg-white/[0.02] transition-colors">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-zinc-200">{row.label}</p>
                      <p className="text-[10px] text-zinc-500 truncate">{row.desc}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-[9.5px] font-black uppercase px-2 py-0.5 rounded border ${row.badgeColor}`}>{row.badge}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500" />
                    </div>
                  </Link>
                ))}

                <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
                  Connected Integrations
                </div>
                {[
                  { label: 'Stripe Connect Payouts', href: '/dashboard/settings/stripe',        status: 'Connected', ok: true  },
                  { label: 'Calendar Two-Way Sync',  href: '/dashboard/settings/calendar-sync', status: 'Synced',    ok: true  },
                  { label: 'Automated Email Engine', href: '/dashboard/settings/email',         status: '6 Active',  ok: true  },
                ].map(intg => (
                  <Link key={intg.href} href={intg.href} className="px-4 py-2 flex items-center justify-between gap-2 hover:bg-white/[0.02] transition-colors">
                    <span className="text-xs font-medium text-zinc-300">{intg.label}</span>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-400">
                      <Check className="w-3 h-3" /> {intg.status}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: STAFF & HR */}
        {activeTab === 'Staff & HR' && (
          <div className="space-y-3.5">
            {/* Compact 4-KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { label: 'Total Employees', value: '12', color: 'text-indigo-400', sub: 'of 100 A1 cap' },
                { label: 'Fully Onboarded', value: '9',  color: 'text-emerald-400', sub: 'W-9 & Direct Dep' },
                { label: 'Pending Docs',    value: '3',  color: 'text-amber-400',   sub: 'Awaiting signature' },
                { label: 'Active Events',   value: '4',  color: 'text-purple-400',  sub: 'Staffed this month' },
              ].map(kpi => (
                <div key={kpi.label} className="px-4 py-2.5 rounded-xl border border-white/10 bg-[#0b0b10] flex items-center justify-between">
                  <div>
                    <p className="text-[9.5px] font-black text-zinc-500 uppercase tracking-widest">{kpi.label}</p>
                    <p className="text-[10px] text-zinc-500 mt-0.5">{kpi.sub}</p>
                  </div>
                  <p className={`text-xl font-black ${kpi.color}`}>{kpi.value}</p>
                </div>
              ))}
            </div>

            {/* 2-Column Staff & Access Matrix */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-start">
              <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
                <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Team Hierarchy & Onboarding</span>
                  <Link href="/dashboard/settings/staff-management" className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold flex items-center gap-1">
                    <Users className="w-3 h-3" /> Open Staff Hub
                  </Link>
                </div>
                <div className="divide-y divide-white/5">
                  {[
                    { role: 'Lead Coordinators', count: '4 active', access: 'Full Event & CRM Edit', color: 'text-emerald-400' },
                    { role: 'DJs & Audio Techs', count: '3 active', access: 'DJ Booth & Live Cue Sheet', color: 'text-purple-400' },
                    { role: 'Event Assistants',  count: '5 active', access: 'Day-of Run-of-Show Checklists', color: 'text-blue-400' },
                    { role: 'External Vendors',  count: '18 linked',access: 'Scoped Vendor Portal Link', color: 'text-amber-400' },
                  ].map(r => (
                    <div key={r.role} className="px-4 py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <p className={`text-xs font-bold ${r.color}`}>{r.role}</p>
                        <p className="text-[10.5px] text-zinc-500">{r.access}</p>
                      </div>
                      <span className="text-xs font-mono text-zinc-300 bg-white/5 px-2 py-0.5 rounded border border-white/10">{r.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
                <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">HR & Permission Controls</span>
                  <Link href="/dashboard/settings/permissions" className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                    Edit Role Matrix <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </div>
                <div className="divide-y divide-white/5">
                  <div className="px-4 py-2.5 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-zinc-200">Auto-Send Staff Welcome Kit</p>
                      <p className="text-[10.5px] text-zinc-500">Dispatches cue sheet & call times on assignment</p>
                    </div>
                    <MiniToggle enabled={true} onToggle={() => addToast('Welcome kit rule updated.', 'info')} />
                  </div>
                  <div className="px-4 py-2.5 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-zinc-200">Require Signed NDA / Contractor Agreement</p>
                      <p className="text-[10.5px] text-zinc-500">Blocks sensitive guest list view until signed</p>
                    </div>
                    <MiniToggle enabled={true} onToggle={() => addToast('NDA gate updated.', 'info')} />
                  </div>
                  <div className="px-4 py-2.5 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-zinc-200">QuickBooks Payroll Export Format</p>
                      <p className="text-[10.5px] text-zinc-500">Syncs logged event hours & flat stipends</p>
                    </div>
                    <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">1099 / W-2 CSV</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: EXTENDED SETTINGS */}
        {activeTab === 'Extended Settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-start">
            {/* Left Table: AutoDJ & Plan Summary */}
            <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5 text-indigo-400" /> AutoDJ & Subscription
                </span>
                <span className="text-[9px] font-black uppercase bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-full">
                  Solo Mode Ready
                </span>
              </div>
              <div className="divide-y divide-white/5">
                <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
                  AutoDJ Timeline Audio Engine
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-white">Enable AutoDJ Cue Sync</p>
                    <p className="text-[10px] text-zinc-500">Automatically fires tracks on timeline cues</p>
                  </div>
                  <MiniToggle enabled={autoDjEnabled} onToggle={() => setAutoDjEnabled(!autoDjEnabled)} />
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-zinc-300">Audio Output Device</span>
                  <select className="w-44 bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none">
                    <option>System Default</option>
                    <option>AudioBox USB 96</option>
                    <option>Bluetooth Main PA</option>
                    <option>HDMI Output</option>
                  </select>
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-zinc-300">Crossfade Duration</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={10}
                      value={crossfade}
                      onChange={e => setCrossfade(Number(e.target.value))}
                      className="w-24 accent-indigo-500"
                    />
                    <span className="text-xs font-bold text-indigo-400 font-mono w-6 text-right">{crossfade}s</span>
                  </div>
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-zinc-300">Auto-Cue Rules</span>
                  <div className="flex items-center gap-1.5">
                    {[
                      { label: 'Play on Cue', val: cuePlay, set: setCuePlay },
                      { label: 'Stop Between', val: cueStop, set: setCueStop },
                      { label: 'Mic Duck', val: cueDuck, set: setCueDuck },
                    ].map(c => (
                      <button
                        key={c.label}
                        onClick={() => c.set(!c.val)}
                        className={`px-2 py-1 rounded-md text-[10px] font-bold border transition-all ${
                          c.val ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300' : 'bg-white/5 border-white/10 text-zinc-500'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500 flex items-center justify-between">
                  <span>Subscription & Plan Tiers</span>
                  <Link href="/dashboard/settings/billing" className="text-[9.5px] text-indigo-400 hover:text-indigo-300 normal-case font-bold">
                    Manage Billing →
                  </Link>
                </div>
                <div className="px-4 py-2 flex items-center justify-between text-xs">
                  <span className="text-zinc-300 font-medium">Single Planner (SP1)</span>
                  <span className="text-zinc-400 font-mono">$19/mo · $119/yr</span>
                </div>
                <div className="px-4 py-2 flex items-center justify-between text-xs">
                  <span className="text-white font-bold flex items-center gap-1.5">
                    Agency Plan (A1)
                    <span className="text-[9px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 px-1.5 py-0.5 rounded uppercase font-black">Active</span>
                  </span>
                  <span className="text-indigo-300 font-mono">$49/mo · 100 Staff</span>
                </div>
              </div>
            </div>

            {/* Right Table: API, Webhooks, Data & Audit Log */}
            <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                  <Webhook className="w-3.5 h-3.5 text-purple-400" /> API, Data & Audit Log
                </span>
                <Link href="/dashboard/settings/webhooks" className="text-[10.5px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-0.5">
                  Webhooks <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>
              <div className="divide-y divide-white/5">
                <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
                  Developer Credentials & Exports
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-zinc-300">Live API Key</span>
                  <div className="flex items-center gap-1.5">
                    <code className="text-[11px] font-mono text-zinc-400 bg-black/40 border border-white/10 px-2.5 py-1 rounded-lg">
                      upq_live_••••94a
                    </code>
                    <button
                      onClick={() => addToast('API key copied to clipboard.', 'success')}
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300"
                      title="Copy API Key"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-zinc-300">Webhook Events</span>
                  <div className="flex flex-wrap justify-end gap-1">
                    {Object.keys(webhookEvts).map(ev => (
                      <button
                        key={ev}
                        onClick={() => setWebhookEvts(p => ({ ...p, [ev]: !p[ev] }))}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-all ${
                          webhookEvts[ev] ? 'bg-indigo-500/20 border-indigo-500/35 text-indigo-300' : 'bg-white/5 border-white/10 text-zinc-500'
                        }`}
                      >
                        {ev}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-zinc-300">Data & Ledger Exports</span>
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => addToast('CSV export started.', 'success')} className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-zinc-200">
                      Export CSV
                    </button>
                    <button onClick={() => addToast('PDF report generated.', 'success')} className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-zinc-200">
                      Export PDF
                    </button>
                  </div>
                </div>

                <div className="px-4 py-1.5 bg-white/[0.02] text-[9.5px] font-black uppercase tracking-widest text-zinc-500">
                  Recent Security & System Audit Log
                </div>
                {[
                  { action: 'Plan verified on Agency A1 tier', by: 'Sarah Jenkins', time: '2d ago' },
                  { action: 'Staff member "Marcus Lee" onboarded', by: 'System', time: '3d ago' },
                  { action: 'Webhook endpoint & API key rotated', by: 'Sarah Jenkins', time: '5d ago' },
                  { action: 'QuickBooks ledger sync connected', by: 'System', time: '2w ago' },
                ].map((log, i) => (
                  <div key={i} className="px-4 py-1.5 flex items-center justify-between text-xs">
                    <span className="text-zinc-300 truncate">{log.action}</span>
                    <span className="text-[10.5px] text-zinc-500 shrink-0 ml-2">{log.by} · {log.time}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: RESILIENCE & AI */}
        {activeTab === 'Resilience & AI' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-start">
            {/* Left Table: Offline-First Resilience */}
            <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                  <Cloud className="w-3.5 h-3.5 text-blue-400" /> Offline-First Resilience
                </span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-bold text-zinc-300">
                  <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-400' : 'bg-red-400'}`} />
                  {isOnline ? 'Cloud Synced' : 'Offline Mode'}
                </span>
              </div>
              <div className="divide-y divide-white/5">
                <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-white">Background Auto-Syncing</p>
                    <p className="text-[10px] text-zinc-500">Replays queued mutations when venue Wi-Fi reconnects</p>
                  </div>
                  <MiniToggle enabled={bgSync} onToggle={() => setBgSync(!bgSync)} />
                </div>
                <div className="px-4 py-2 flex items-center justify-between text-xs">
                  <span className="text-zinc-400">Last Successful Cloud Sync</span>
                  <span className="text-zinc-200 font-mono">{lastSyncedAt || 'Just now'}</span>
                </div>
                <div className="px-4 py-2 flex items-center justify-between text-xs">
                  <span className="text-zinc-400">Local IndexedDB Mutations Pending</span>
                  <span className="text-emerald-400 font-mono">{pendingChangesCount} queued</span>
                </div>
                <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                  <Link href="/dashboard/settings/sync" className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                    Connected Services Status <ArrowUpRight className="w-3 h-3" />
                  </Link>
                  <button
                    onClick={() => addToast('✅ Local cache verified and synced with cloud.', 'success')}
                    className="px-3 py-1.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 text-xs font-bold transition-all"
                  >
                    Force Re-Sync Now
                  </button>
                </div>
              </div>
            </div>

            {/* Right Table: iQue Triage & Profitability Thresholds */}
            <div className="rounded-2xl border border-white/10 bg-[#0b0b10] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                  <Bot className="w-3.5 h-3.5 text-purple-400" /> iQue Triage & Margin Guard
                </span>
                <Link href="/dashboard/settings/queo-config" className="text-[10.5px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-0.5">
                  Full AI Config <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>
              <div className="divide-y divide-white/5">
                <div className="px-4 py-2.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-300">Autonomous Confidence Threshold</span>
                    <span className="text-xs font-bold font-mono text-purple-400">{confidence}%</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={100}
                    value={confidence}
                    onChange={e => setConfidence(Number(e.target.value))}
                    className="w-full h-1.5 bg-zinc-800 rounded-lg cursor-pointer accent-purple-500"
                  />
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <span className="text-xs text-zinc-300">Auto-resolve Guest RSVP Updates</span>
                  <MiniToggle enabled={autoRsvp} onToggle={() => setAutoRsvp(!autoRsvp)} color="bg-purple-600" />
                </div>
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  <span className="text-xs text-zinc-300">Auto-update Timeline for Venue/Caterer Delays</span>
                  <MiniToggle enabled={autoLogistics} onToggle={() => setAutoLogistics(!autoLogistics)} color="bg-purple-600" />
                </div>
                <div className="px-4 py-2.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-300 flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded overflow-hidden bg-[#0d0d0f] ring-1 ring-amber-500/40 inline-flex items-center justify-center">
                        <LogoIcon className="w-full h-full object-cover" />
                      </span>
                      Minimum Net Profit Margin Alert
                    </span>
                    <span className="text-xs font-bold font-mono text-amber-400">{marginAlert}%</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={50}
                    value={marginAlert}
                    onChange={e => setMarginAlert(Number(e.target.value))}
                    className="w-full h-1.5 bg-zinc-800 rounded-lg cursor-pointer accent-amber-500"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
