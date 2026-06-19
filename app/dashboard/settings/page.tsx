'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion } from 'framer-motion';
import { Settings, UserCircle, Building, Shield, Plus, CalendarDays, Link as LinkIcon, Lock, Mail, Cloud, Bot, Users, CreditCard as CreditCardIcon, Music, Volume2, Radio, Zap, ArrowUpRight, X, Calendar, MapPin, Bell, Palette, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useAppStore } from '@/lib/store';

const MOCK_EVENTS_SETTINGS: Record<string, { name: string; date: string; location: string; type: string }> = {
  '1': { name: 'Smith-Johnson Wedding',  date: 'Oct 15, 2026', location: 'The Grand Estate, NY', type: 'Wedding'       },
  '2': { name: 'TechCorp Annual Summit', date: 'Nov 02, 2026', location: 'Moscone Center, SF',   type: 'Corporate'     },
  '3': { name: 'Summer Vibes Festival',  date: 'Jul 20, 2026', location: 'Golden Gate Park',     type: 'Concert'       },
  '4': { name: 'Davis Anniversary Gala', date: 'Sep 05, 2026', location: 'Ritz Carlton, Chicago',type: 'Private Party' },
};

const tabs = ['Owner Profile', 'Company Settings', 'Staff & HR', 'Extended Settings', 'Resilience & AI'];

export default function SystemSettingsPage() {
  const [activeTab, setActiveTab] = useState(tabs[0]);
  const { isOnline, setIsOnline, lastSyncedAt, pendingChangesCount, activeEventId, setActiveEventId, role } = useAppStore();
  const activeEvent = activeEventId ? MOCK_EVENTS_SETTINGS[activeEventId] : null;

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

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
          <Settings className="w-8 h-8 text-zinc-500" />
          System Settings
        </h1>
        <p className="text-zinc-400 mt-1">Manage your personal profile, company details, and Zyntune configurations.</p>
      </div>

      {/* Phase 1 — Event Context Card */}
      {activeEvent && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
          className="p-5 rounded-2xl border border-indigo-500/25 bg-gradient-to-r from-indigo-500/8 to-purple-500/5 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[9px] font-black text-indigo-400/70 uppercase tracking-widest">Opened from Event</p>
              <p className="text-base font-black text-white mt-0.5 truncate">{activeEvent.name}</p>
              <div className="flex items-center gap-4 mt-1 flex-wrap">
                <span className="text-[11px] text-indigo-300/60 flex items-center gap-1">
                  <Calendar className="w-3 h-3" />{activeEvent.date}
                </span>
                <span className="text-[11px] text-indigo-300/60 flex items-center gap-1">
                  <MapPin className="w-3 h-3" />{activeEvent.location}
                </span>
              </div>
            </div>
            <button onClick={() => setActiveEventId(null)} className="p-1 text-indigo-500/40 hover:text-indigo-400 transition-colors shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'Event Workspace', href: `/dashboard/events/${activeEventId}` },
              { label: 'Budget',          href: `/dashboard/events/${activeEventId}/budget` },
              { label: 'Guests',          href: `/dashboard/events/${activeEventId}/guests` },
              { label: 'Vendors',         href: `/dashboard/events/${activeEventId}/vendors` },
              { label: 'Timeline',        href: `/dashboard/events/${activeEventId}/timeline` },
            ].map(({ label, href }) => (
              <Link key={label} href={href}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 text-indigo-300 text-xs font-bold transition-all">
                {label} <ArrowUpRight className="w-3 h-3" />
              </Link>
            ))}
          </div>
        </motion.div>
      )}

      {/* ── Mobile tile grid (hidden on lg+) ─────────────────────────── */}
      <div className="lg:hidden space-y-6">
        {/* Personal section */}
        <div>
          <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-3">Personal</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: UserCircle, label: 'Profile',        desc: 'Avatar, name & contact',    href: '/dashboard/settings/profile' },
              { icon: Bell,       label: 'Notifications',  desc: 'Email, SMS & push',          href: '/dashboard/settings/notifications' },
              { icon: Shield,     label: 'Security',       desc: 'Password & sessions',        href: '/dashboard/settings/security' },
              { icon: CreditCardIcon, label: 'Billing',   desc: 'Plan & invoices',            href: '/dashboard/settings/billing' },
              { icon: Users,      label: 'Staff & HR',     desc: 'Team management',            href: '/dashboard/settings/staff-management' },
              { icon: Zap,        label: 'AI & Sync',      desc: 'Automation & resilience',    href: '/dashboard/settings/sync' },
            ].map(({ icon: Icon, label, desc, href }) => (
              <Link key={href} href={href}
                className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border border-white/10 bg-white/5 hover:bg-white/10 hover:border-indigo-500/30 active:scale-95 transition-all text-center">
                <Icon className="w-8 h-8 text-indigo-400" />
                <p className="text-sm font-bold text-white">{label}</p>
                <p className="text-xs text-zinc-500 leading-tight">{desc}</p>
              </Link>
            ))}
          </div>
        </div>

        {/* Mastermind-only Company Settings */}
        {role === 'Mastermind' && (
          <div>
            <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-3">Company Settings</p>
            <div className="grid grid-cols-2 gap-3">
              <Link href="/dashboard/settings/branding"
                className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border border-white/10 bg-white/5 hover:bg-white/10 hover:border-indigo-500/30 active:scale-95 transition-all text-center">
                <Palette className="w-8 h-8 text-indigo-400" />
                <p className="text-sm font-bold text-white">Branding</p>
                <p className="text-xs text-zinc-500 leading-tight">Logo & colors</p>
              </Link>
              <Link href="/dashboard/settings/business"
                className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border border-white/10 bg-white/5 hover:bg-white/10 hover:border-indigo-500/30 active:scale-95 transition-all text-center">
                <Building className="w-8 h-8 text-indigo-400" />
                <p className="text-sm font-bold text-white">Business Info</p>
                <p className="text-xs text-zinc-500 leading-tight">Company details</p>
              </Link>
              <Link href="/dashboard/settings/permissions"
                className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border border-white/10 bg-white/5 hover:bg-white/10 hover:border-indigo-500/30 active:scale-95 transition-all text-center">
                <Shield className="w-8 h-8 text-red-400" />
                <p className="text-sm font-bold text-white">Permissions</p>
                <p className="text-xs text-zinc-500 leading-tight">Role access control</p>
              </Link>
              <Link href="/dashboard/settings/danger"
                className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border border-red-500/20 bg-red-500/5 hover:bg-red-500/10 active:scale-95 transition-all text-center">
                <AlertTriangle className="w-8 h-8 text-red-400" />
                <p className="text-sm font-bold text-white">Danger Zone</p>
                <p className="text-xs text-zinc-500 leading-tight">Irreversible actions</p>
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* ── Desktop tabs (hidden on mobile) ───────────────────────────── */}
      <div className="hidden lg:block">
      <div className="flex border-b border-white/10">
        {tabs.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab 
                ? 'border-indigo-500 text-indigo-400' 
                : 'border-transparent text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="pt-4">
        {/* OWNER PROFILE */}
        {activeTab === 'Owner Profile' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
                <UserCircle className="w-5 h-5 text-indigo-400" />
                Personal Information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400 flex items-center gap-2">
                    Legal Name <Lock className="w-3 h-3 text-zinc-500" />
                  </label>
                  <input type="text" disabled defaultValue="Sarah Jenkins" className="w-full bg-black/20 border border-white/5 rounded-lg px-4 py-2 text-zinc-500 cursor-not-allowed" title="Contact support to change locked fields" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400 flex items-center gap-2">
                    Role <Lock className="w-3 h-3 text-zinc-500" />
                  </label>
                  <input type="text" disabled defaultValue="Owner / CEO" className="w-full bg-black/20 border border-white/5 rounded-lg px-4 py-2 text-zinc-500 cursor-not-allowed" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400 flex items-center gap-2">
                    Billing Zip Code <Lock className="w-3 h-3 text-zinc-500" />
                  </label>
                  <input type="text" disabled defaultValue="90210" className="w-full bg-black/20 border border-white/5 rounded-lg px-4 py-2 text-zinc-500 cursor-not-allowed" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400">Display Name</label>
                  <input type="text" defaultValue="Sarah J." className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400">Pronouns</label>
                  <input type="text" defaultValue="She/Her" className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50" />
                </div>
              </div>
            </div>

            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
                <Shield className="w-5 h-5 text-emerald-400" />
                Account & Security
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400">Login Email</label>
                  <input type="email" defaultValue="sarah@zyntuneevents.com" className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400">Password</label>
                  <input type="password" defaultValue="********" className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50" />
                </div>
              </div>
            </div>

            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
                <Mail className="w-5 h-5 text-blue-400" />
                Notifications
              </h2>
              <div className="space-y-4">
                <label className="flex items-center gap-3">
                  <input type="checkbox" defaultChecked className="w-4 h-4 rounded border-white/10 bg-black/40 text-indigo-500 focus:ring-indigo-500/50" />
                  <span className="text-zinc-300">Email Notifications</span>
                </label>
                <div className="flex flex-col gap-2">
                  <label className="flex items-center gap-3">
                    <input type="checkbox" defaultChecked className="w-4 h-4 rounded border-white/10 bg-black/40 text-indigo-500 focus:ring-indigo-500/50" />
                    <span className="text-zinc-300">SMS Notifications</span>
                  </label>
                  <div className="pl-7">
                    <input type="tel" placeholder="Enter phone number" defaultValue="(555) 123-4567" className="w-full max-w-xs bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50" />
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* COMPANY SETTINGS */}
        {activeTab === 'Company Settings' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
                <Building className="w-5 h-5 text-indigo-400" />
                Basic Info
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400">Company Name</label>
                  <input type="text" defaultValue="Zyntune Events LLC" className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400">Industry Classification</label>
                  <select defaultValue="DJ/Audio" className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50 appearance-none">
                    <option value="DJ/Audio">DJ / Audio Services</option>
                    <option value="Event Coordinator">Event Coordinator/Planner</option>
                    <option value="Photography">Photography / Videography</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400">Company Size (Payrolled staff)</label>
                  <select defaultValue="2-5" className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50 appearance-none">
                    <option value="1">1 (Solo Proprietor)</option>
                    <option value="2-5">2-5 staff</option>
                    <option value="6-15">6-15 staff</option>
                    <option value="16+">16+ staff</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
                <Building className="w-5 h-5 text-indigo-400" />
                Identity & Access
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400">Agency ID</label>
                  <div className="w-full bg-black/20 border border-white/5 rounded-lg px-4 py-2 text-zinc-400 font-mono">
                    ZYN-7839-4A
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400">Staff Manager</label>
                  <Link href="/dashboard/settings/staff-management" className="w-full flex items-center justify-center gap-2 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 rounded-lg px-4 py-2 text-indigo-300 transition-colors">
                    <Users className="w-4 h-4" />
                    Open Staff & HR Management
                  </Link>
                </div>
              </div>
            </div>

            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
                <LogoIcon className="w-5 h-5 text-emerald-400" />
                Client Experience
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400">Event Service Types</label>
                  <button className="w-full flex items-center justify-between bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 hover:border-indigo-500/50 transition-colors">
                    <span>Weddings, Corporate, DJ</span>
                    <Plus className="w-4 h-4 text-zinc-400" />
                  </button>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400">Guest Portal Configuration</label>
                  <button className="w-full flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 border border-white/10 rounded-lg px-4 py-2 text-white transition-colors">
                    Configure Portal Settings
                  </button>
                </div>
              </div>
            </div>

            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
                <CalendarDays className="w-5 h-5 text-amber-400" />
                Marketing Tools
              </h2>
              <div className="flex flex-col sm:flex-row gap-4">
                <button className="flex-1 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors border border-white/5">
                  Availability Calendar
                </button>
                <Link href="/dashboard/settings/booking-widget" className="flex-1 py-3 text-center bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors border border-white/5">
                  Booking Widget
                </Link>
                <button className="flex-1 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors border border-white/5">
                  Email Setup
                </button>
              </div>
            </div>

            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
                <LinkIcon className="w-5 h-5 text-blue-400" />
                Integrations
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 border border-white/10 rounded-xl bg-black/40 text-center">
                  <p className="font-semibold text-white">Stripe</p>
                  <p className="text-xs text-emerald-400 mt-1">Connected</p>
                </div>
                <div className="p-4 border border-white/10 rounded-xl bg-black/40 text-center">
                  <p className="font-semibold text-white">Calendar Imports</p>
                  <p className="text-xs text-zinc-400 mt-1">Configure</p>
                </div>
                <div className="p-4 border border-white/10 rounded-xl bg-black/40 text-center">
                  <p className="font-semibold text-white">QuickBooks</p>
                  <p className="text-xs text-zinc-400 mt-1">Connect</p>
                </div>
                <div className="p-4 border border-white/10 rounded-xl bg-black/40 text-center">
                  <p className="font-semibold text-white">Tax Software</p>
                  <p className="text-xs text-zinc-400 mt-1">Connect</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* STAFF & HR SETTINGS */}
        {activeTab === 'Staff & HR' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            {/* Summary KPIs */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Total Employees', value: '12', color: 'text-indigo-400' },
                { label: 'Fully Onboarded', value: '9', color: 'text-emerald-400' },
                { label: 'Pending Docs', value: '3', color: 'text-amber-400' },
                { label: 'Active Events', value: '4', color: 'text-purple-400' },
              ].map(kpi => (
                <div key={kpi.label} className="p-4 rounded-2xl border border-white/10 bg-white/5 text-center">
                  <p className={`text-2xl font-black ${kpi.color}`}>{kpi.value}</p>
                  <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">{kpi.label}</p>
                </div>
              ))}
            </div>
            <div className="p-6 border border-indigo-500/20 rounded-2xl bg-indigo-500/5 backdrop-blur-sm flex flex-col sm:flex-row items-center justify-between gap-6">
              <div>
                <h2 className="text-xl font-bold text-white mb-1">Staff & HR Management</h2>
                <p className="text-zinc-400 text-sm">Full team hierarchy, onboarding checklists, event assignments, payroll structures, and QuickBooks sync — all in one place.</p>
              </div>
              <Link href="/dashboard/settings/staff-management" className="shrink-0 inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20 whitespace-nowrap">
                <Users className="w-4 h-4" /> Open Staff Hub
              </Link>
            </div>
          </motion.div>
        )}

        {/* RESILIENCE & AI SETTINGS */}
        {activeTab === 'Resilience & AI' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            {/* Sync & Connectivity */}
            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                  <Cloud className="w-5 h-5 text-blue-400" />
                  System Resilience (Offline-First)
                </h2>
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10">
                  <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
                  <span className="text-xs font-medium text-zinc-300">{isOnline ? 'Cloud Synced' : 'Offline Mode'}</span>
                </div>
              </div>
              
              <div className="space-y-6">
                <div className="flex items-center justify-between p-4 bg-black/40 rounded-xl border border-white/5">
                  <div>
                    <p className="text-sm font-semibold text-white">Background Syncing</p>
                    <p className="text-xs text-zinc-500">Automatically sync changes when connectivity is restored.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" defaultChecked className="sr-only peer" />
                    <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-black/40 rounded-xl border border-white/5">
                    <p className="text-xs text-zinc-500 uppercase tracking-wider font-bold mb-1">Last Successful Sync</p>
                    <p className="text-sm text-zinc-200">{lastSyncedAt || 'Never'}</p>
                  </div>
                  <div className="p-4 bg-black/40 rounded-xl border border-white/5">
                    <p className="text-xs text-zinc-500 uppercase tracking-wider font-bold mb-1">Local Changes Pending</p>
                    <p className="text-sm text-zinc-200">{pendingChangesCount} mutations</p>
                  </div>
                </div>

                <button className="w-full py-2 text-sm font-medium text-indigo-400 hover:text-indigo-300 border border-indigo-500/30 hover:border-indigo-500/50 rounded-lg transition-colors">
                  Force Re-Sync All Local Data
                </button>
              </div>
            </div>

            {/* Zynn AI Triage Preferences */}
            <div className="p-6 border border-purple-500/20 rounded-2xl bg-purple-500/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
                <Bot className="w-5 h-5 text-purple-400" />
                Zynn AI Triage & Automation
              </h2>

              <div className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-zinc-300">Automation Confidence Threshold</label>
                    <span className="text-sm font-bold text-purple-400">85%</span>
                  </div>
                  <input type="range" min="50" max="100" defaultValue="85" className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-purple-500" />
                  <p className="text-xs text-zinc-500">Zynn will only act autonomously if its confidence in the solution exceeds this value. Otherwise, it will flag the event for human review.</p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-black/40 rounded-xl border border-white/5">
                    <span className="text-sm text-zinc-300">Auto-resolve Guest RSVP updates</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" defaultChecked className="sr-only peer" />
                      <div className="w-9 h-5 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-purple-600"></div>
                    </label>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-black/40 rounded-xl border border-white/5">
                    <span className="text-sm text-zinc-300">Auto-update Timeline for logistics (Venue/Caterer)</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" />
                      <div className="w-9 h-5 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-purple-600"></div>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Profitability Thresholds */}
            <div className="p-6 border border-amber-500/20 rounded-2xl bg-amber-500/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
                <LogoIcon className="w-5 h-5 text-amber-400" />
                Real-Time Profitability Alerts
              </h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-zinc-300">Minimum Margin Alert</label>
                  <span className="text-sm font-bold text-amber-400">20%</span>
                </div>
                <input type="range" min="5" max="50" defaultValue="20" className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500" />
                <p className="text-xs text-zinc-500">Zynn AI will immediately notify you if an event's net profit margin falls below this threshold due to vendor invoice increases.</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* EXTENDED SETTINGS */}
        {activeTab === 'Extended Settings' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            {/* Billing & Subscription */}
            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
                <CreditCardIcon className="w-5 h-5 text-emerald-400" />
                Billing & Subscription
              </h2>
              <div className="flex items-center justify-between p-4 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 rounded-xl mb-4">
                <div>
                  <p className="text-sm font-bold text-white">Professional Plan</p>
                  <p className="text-xs text-zinc-400 mt-0.5">$29/month · Renews Jun 1, 2026</p>
                </div>
                <div className="flex gap-2">
                  <button className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all">
                    Upgrade to Enterprise
                  </button>
                  <button className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 hover:text-white rounded-lg text-xs font-bold transition-all">
                    Manage
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-black/40 rounded-xl border border-white/5 text-center">
                  <p className="text-lg font-black text-white">$29</p>
                  <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">Monthly Cost</p>
                </div>
                <div className="p-4 bg-black/40 rounded-xl border border-white/5 text-center">
                  <p className="text-lg font-black text-emerald-400">Active</p>
                  <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">Status</p>
                </div>
                <div className="p-4 bg-black/40 rounded-xl border border-white/5 text-center">
                  <p className="text-lg font-black text-white">Jun 1</p>
                  <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">Next Billing</p>
                </div>
              </div>
            </div>

            {/* AutoDJ Automation */}
            <div className="p-6 border border-indigo-500/20 rounded-2xl bg-gradient-to-br from-indigo-500/5 to-purple-500/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-2">
                <Music className="w-5 h-5 text-indigo-400" />
                AutoDJ Automation
                <span className="text-[8px] font-black uppercase bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 px-2 py-0.5 rounded-full ml-2">Solo Mode</span>
              </h2>
              <p className="text-xs text-zinc-500 mb-6 leading-relaxed">
                Perfect for solo coordinators. AutoDJ plays music through your system&apos;s audio output, 
                synced to your event timeline cues — no separate DJ needed.
              </p>

              <div className="space-y-4">
                {/* Master Toggle */}
                <div className="flex items-center justify-between p-4 bg-black/40 rounded-xl border border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                      <Zap className="w-5 h-5 text-indigo-400" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">Enable AutoDJ</p>
                      <p className="text-[10px] text-zinc-500">Automatically play/stop music based on timeline cues</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" />
                    <div className="w-11 h-6 bg-zinc-700 peer-checked:bg-indigo-600 rounded-full peer-focus:ring-2 peer-focus:ring-indigo-500/50 transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5"></div>
                  </label>
                </div>

                {/* Audio Output */}
                <div className="flex items-center justify-between p-4 bg-black/40 rounded-xl border border-white/5">
                  <div className="flex items-center gap-3">
                    <Volume2 className="w-4 h-4 text-zinc-500" />
                    <div>
                      <p className="text-sm font-semibold text-white">Audio Output Device</p>
                      <p className="text-[10px] text-zinc-500">Routes to whichever system audio output is active</p>
                    </div>
                  </div>
                  <select className="bg-black/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-indigo-500/50">
                    <option>System Default</option>
                    <option>MacBook Pro Speakers</option>
                    <option>AudioBox USB 96</option>
                    <option>Bluetooth Speaker</option>
                    <option>HDMI Output</option>
                  </select>
                </div>

                {/* Crossfade */}
                <div className="flex items-center justify-between p-4 bg-black/40 rounded-xl border border-white/5">
                  <div className="flex items-center gap-3">
                    <Radio className="w-4 h-4 text-zinc-500" />
                    <div>
                      <p className="text-sm font-semibold text-white">Crossfade Duration</p>
                      <p className="text-[10px] text-zinc-500">Smooth transition between queued tracks</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="range" min="0" max="10" defaultValue="3" className="w-24 accent-indigo-500" />
                    <span className="text-xs font-bold text-indigo-400 tabular-nums w-6 text-right">3s</span>
                  </div>
                </div>

                {/* Auto-cue behavior */}
                <div className="p-4 bg-black/40 rounded-xl border border-white/5">
                  <p className="text-sm font-semibold text-white mb-3">Auto-Cue Behavior</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {[
                      { label: 'Auto-Play on Cue', desc: 'Start track when timeline cue fires', default: true },
                      { label: 'Auto-Stop Between', desc: 'Silence between event phases', default: false },
                      { label: 'Volume Duck on Mic', desc: 'Lower music when mic is active', default: true },
                    ].map((opt) => (
                      <label key={opt.label} className="flex items-start gap-2.5 p-3 bg-black/30 rounded-lg border border-white/5 cursor-pointer hover:border-indigo-500/20 transition-colors">
                        <input type="checkbox" defaultChecked={opt.default} className="w-3.5 h-3.5 mt-0.5 rounded border-white/10 bg-black/40 text-indigo-500 focus:ring-indigo-500/50" />
                        <div>
                          <p className="text-xs font-bold text-white">{opt.label}</p>
                          <p className="text-[10px] text-zinc-600 mt-0.5">{opt.desc}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Info banner */}
                <div className="flex items-start gap-3 p-4 bg-indigo-500/5 border border-indigo-500/15 rounded-xl">
                  <LogoIcon className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    <span className="text-indigo-300 font-bold">How it works: </span>
                    AutoDJ reads your event timeline cues and automatically plays the assigned tracks 
                    through your selected audio output. Tracks are queued in the DJ Booth and fire at 
                    the scheduled time — no manual intervention needed. Perfect for solo coordinators 
                    managing everything from one device.
                  </p>
                </div>
              </div>
            </div>

            {/* Data Management */}
            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
                <Cloud className="w-5 h-5 text-blue-400" />
                Data Management
              </h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-black/40 rounded-xl border border-white/5">
                  <div>
                    <p className="text-sm font-semibold text-white">Export All Data</p>
                    <p className="text-xs text-zinc-500">Download a full copy of your events, contacts, and financial records.</p>
                  </div>
                  <button className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/10 text-white rounded-lg text-xs font-bold transition-all">
                    Export CSV
                  </button>
                </div>
                <div className="flex items-center justify-between p-4 bg-black/40 rounded-xl border border-white/5">
                  <div>
                    <p className="text-sm font-semibold text-white">Export Financial Reports</p>
                    <p className="text-xs text-zinc-500">Generate PDF reports of invoices, expenses, and profit margins.</p>
                  </div>
                  <button className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/10 text-white rounded-lg text-xs font-bold transition-all">
                    Export PDF
                  </button>
                </div>
                <div className="flex items-center justify-between p-4 border border-red-500/20 bg-red-500/5 rounded-xl">
                  <div>
                    <p className="text-sm font-semibold text-red-400">Delete Account</p>
                    <p className="text-xs text-zinc-500">Permanently remove your account and all associated data.</p>
                  </div>
                  <button className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-400 rounded-lg text-xs font-bold transition-all">
                    Request Deletion
                  </button>
                </div>
              </div>
            </div>

            {/* API & Webhooks */}
            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
                <LinkIcon className="w-5 h-5 text-purple-400" />
                API & Webhooks
              </h2>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400">API Key</label>
                  <div className="flex gap-2">
                    <input type="password" readOnly defaultValue="zyn_live_sk_xxxxxxxxxxxxxxxxxxxxxxxxxx" className="flex-1 bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 font-mono text-sm" />
                    <button className="px-3 py-2 bg-white/10 hover:bg-white/20 border border-white/10 text-zinc-300 rounded-lg text-xs font-bold transition-all">
                      Copy
                    </button>
                    <button className="px-3 py-2 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 text-amber-400 rounded-lg text-xs font-bold transition-all">
                      Regenerate
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400">Webhook Endpoint</label>
                  <div className="flex gap-2">
                    <input type="url" placeholder="https://your-server.com/api/webhooks/zyntune" className="flex-1 bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 text-sm focus:outline-none focus:border-indigo-500/50" />
                    <button className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all">
                      Save
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
                  {['event.created', 'invoice.paid', 'guest.rsvp', 'timeline.updated'].map(evt => (
                    <label key={evt} className="flex items-center gap-2 p-3 bg-black/40 rounded-xl border border-white/5">
                      <input type="checkbox" defaultChecked={evt !== 'timeline.updated'} className="w-3.5 h-3.5 rounded border-white/10 bg-black/40 text-indigo-500 focus:ring-indigo-500/50" />
                      <span className="text-[11px] font-mono text-zinc-400">{evt}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Audit Log */}
            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
                <Shield className="w-5 h-5 text-amber-400" />
                Audit Log
              </h2>
              <div className="relative pl-6 space-y-4 before:absolute before:inset-y-0 before:left-[11px] before:w-[2px] before:bg-white/10">
                {[
                  { action: 'Plan upgraded to Professional', by: 'Sarah Jenkins', time: '2 days ago', color: 'bg-indigo-500' },
                  { action: 'Staff member "Marcus Lee" onboarded', by: 'System', time: '3 days ago', color: 'bg-emerald-500' },
                  { action: 'Webhook endpoint updated', by: 'Sarah Jenkins', time: '5 days ago', color: 'bg-purple-500' },
                  { action: 'API key regenerated', by: 'Sarah Jenkins', time: '1 week ago', color: 'bg-amber-500' },
                  { action: 'QuickBooks integration connected', by: 'System', time: '2 weeks ago', color: 'bg-blue-500' },
                  { action: 'Account created', by: 'System', time: 'Apr 1, 2026', color: 'bg-zinc-500' },
                ].map((log, i) => (
                  <div key={i} className="relative">
                    <div className={`absolute -left-[19px] w-3 h-3 rounded-full ${log.color} ring-4 ring-[#0a0a0a]`} />
                    <div>
                      <p className="text-sm font-medium text-white">{log.action}</p>
                      <p className="text-[10px] text-zinc-500 mt-0.5">{log.by} · {log.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </div>
      </div>{/* end hidden lg:block */}
    </div>
  );
}
