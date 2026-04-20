'use client';

import { motion } from 'framer-motion';
import { Settings, UserCircle, Building, Shield, Sparkles, Plus, CalendarDays, Link as LinkIcon, Lock, Mail, Smartphone, Globe, Cloud, Bot, QrCode } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

const tabs = ['Owner Profile', 'Company Settings', 'Extended Settings'];

export default function SystemSettingsPage() {
  const [activeTab, setActiveTab] = useState(tabs[0]);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
          <Settings className="w-8 h-8 text-zinc-500" />
          System Settings
        </h1>
        <p className="text-zinc-400 mt-1">Manage your personal profile, company details, and Zyntune configurations.</p>
      </div>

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
                  <button className="w-full flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 border border-white/10 rounded-lg px-4 py-2 text-white transition-colors">
                    <UserCircle className="w-4 h-4" />
                    Manage Roles & Logins
                  </button>
                </div>
              </div>
            </div>

            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
                <Sparkles className="w-5 h-5 text-emerald-400" />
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

        {/* EXTENDED SETTINGS */}
        {activeTab === 'Extended Settings' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <div className="p-6 border border-indigo-500/30 rounded-2xl bg-indigo-500/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-4">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                Premium Upgrades
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button className="p-4 border border-indigo-500/20 hover:border-indigo-500/50 rounded-xl bg-black/40 text-left transition-colors">
                  <p className="font-semibold text-white">White-label Brand Settings</p>
                  <p className="text-xs text-zinc-400 mt-1">Remove Zyntune branding</p>
                </button>
                <button className="p-4 border border-indigo-500/20 hover:border-indigo-500/50 rounded-xl bg-black/40 text-left transition-colors">
                  <p className="font-semibold text-white">Storage & Staff Logins</p>
                  <p className="text-xs text-zinc-400 mt-1">Upgrade capacity limits</p>
                </button>
              </div>
            </div>

            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
                <Bot className="w-5 h-5 text-purple-400" />
                Workflow & Automation
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button className="py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors border border-white/5">
                  CRM Automations
                </button>
                <button className="py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors border border-white/5">
                  Workflow Manager
                </button>
                <button className="py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors border border-white/5">
                  Zynn AI Preferences
                </button>
              </div>
            </div>

            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
                <QrCode className="w-5 h-5 text-emerald-400" />
                Ticketing & Events
              </h2>
              <div className="flex flex-col sm:flex-row gap-4">
                <button className="flex-1 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors border border-white/5">
                  Registration Preferences
                </button>
                <button className="flex-1 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors border border-white/5 flex items-center justify-center gap-2">
                  <QrCode className="w-4 h-4" /> Timeline QR Generator
                </button>
              </div>
            </div>

            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
                <Shield className="w-5 h-5 text-zinc-400" />
                Admin, Security & Utilities
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <button className="p-3 text-sm text-zinc-300 hover:text-white bg-black/40 rounded-lg border border-white/5 text-left">Subscription History</button>
                <button className="p-3 text-sm text-zinc-300 hover:text-white bg-black/40 rounded-lg border border-white/5 text-left">Audit Log</button>
                <button className="p-3 text-sm text-zinc-300 hover:text-white bg-black/40 rounded-lg border border-white/5 text-left">Magic Link Creation</button>
                <button className="p-3 text-sm text-zinc-300 hover:text-white bg-black/40 rounded-lg border border-white/5 text-left">Contract Signatures</button>
                <button className="p-3 text-sm text-zinc-300 hover:text-white bg-black/40 rounded-lg border border-white/5 text-left">Zoom Integration</button>
                <button className="p-3 text-sm text-zinc-300 hover:text-white bg-black/40 rounded-lg border border-white/5 text-left">Help / Support</button>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
