'use client';

import { motion } from 'framer-motion';
import { Settings, CreditCard, Users, Link as LinkIcon, Building, CalendarDays } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

const tabs = ['Company Profile', 'Payroll & Staff', 'Integrations'];

export default function SystemSettingsPage() {
  const [activeTab, setActiveTab] = useState(tabs[0]);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
          <Settings className="w-8 h-8 text-zinc-500" />
          System Administration
        </h1>
        <p className="text-zinc-400 mt-1">Mastermind controls for global company settings, payroll, and integrations.</p>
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
        {activeTab === 'Company Profile' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
                <Building className="w-5 h-5 text-indigo-400" />
                Company Details
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400">Company Name</label>
                  <input type="text" defaultValue="Zyntune Events LLC" className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-400">Business Type</label>
                  <select className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-2 text-zinc-200 focus:outline-none focus:border-indigo-500/50">
                    <option>Event Management Company</option>
                    <option>Sole Proprietor</option>
                    <option>LLC</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                  <CalendarDays className="w-5 h-5 text-indigo-400" />
                  Booking Widget & Calendar
                </h2>
                <Link href="/dashboard/settings/booking-widget" className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors">
                  Customize Widget
                </Link>
              </div>
              <p className="text-zinc-400 text-sm">Configure your public availability calendar and services for the external booking widget.</p>
            </div>
          </motion.div>
        )}

        {activeTab === 'Payroll & Staff' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-6">
                <Users className="w-5 h-5 text-emerald-400" />
                Staff Management
              </h2>
              <p className="text-zinc-400 text-sm mb-4">Manage Masterminds, Planners, Coordinators, and DJs.</p>
              {/* Simplified mock table for elegance */}
              <div className="space-y-2">
                <div className="flex items-center justify-between p-4 bg-black/40 rounded-xl border border-white/5">
                  <div>
                    <p className="text-white font-medium">Sarah Jenkins</p>
                    <p className="text-xs text-emerald-400 font-medium">Mastermind / CEO</p>
                  </div>
                  <button className="text-zinc-500 hover:text-white text-sm">Edit</button>
                </div>
                <div className="flex items-center justify-between p-4 bg-black/40 rounded-xl border border-white/5">
                  <div>
                    <p className="text-white font-medium">David Miller</p>
                    <p className="text-xs text-blue-400 font-medium">Lead Coordinator</p>
                  </div>
                  <button className="text-zinc-500 hover:text-white text-sm">Edit</button>
                </div>
                <div className="flex items-center justify-between p-4 bg-black/40 rounded-xl border border-white/5">
                  <div>
                    <p className="text-white font-medium">DJ Apollo</p>
                    <p className="text-xs text-purple-400 font-medium">DJ (Co-coordinator)</p>
                  </div>
                  <button className="text-zinc-500 hover:text-white text-sm">Edit</button>
                </div>
              </div>
            </div>

            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-white flex items-center gap-2 mb-2">
                    <CreditCard className="w-5 h-5 text-emerald-400" />
                    Payroll Processing
                  </h2>
                  <p className="text-zinc-400 text-sm">Automatically sync staff hours and vendor payouts to QuickBooks.</p>
                </div>
                <button className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-medium transition-colors">
                  Run Payroll
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'Integrations' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-blue-500/20 rounded-2xl flex items-center justify-center mb-4 border border-blue-500/30">
                  <span className="text-2xl font-bold text-blue-400">Z</span>
                </div>
                <h3 className="text-lg font-semibold text-white">Zoom</h3>
                <p className="text-sm text-zinc-400 mt-2 mb-6">Virtual meetings & consultations.</p>
                <button className="w-full py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors mt-auto">
                  Connected
                </button>
              </div>

              <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-emerald-500/20 rounded-2xl flex items-center justify-center mb-4 border border-emerald-500/30">
                  <span className="text-2xl font-bold text-emerald-400">qb</span>
                </div>
                <h3 className="text-lg font-semibold text-white">QuickBooks</h3>
                <p className="text-sm text-zinc-400 mt-2 mb-6">Accounting, payroll, and financials sync.</p>
                <button className="w-full py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors mt-auto">
                  Connected
                </button>
              </div>

              <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-indigo-500/20 rounded-2xl flex items-center justify-center mb-4 border border-indigo-500/30">
                  <span className="text-2xl font-bold text-indigo-400">S</span>
                </div>
                <h3 className="text-lg font-semibold text-white">Stripe</h3>
                <p className="text-sm text-zinc-400 mt-2 mb-6">Payment processing & client invoicing.</p>
                <button className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors mt-auto shadow-lg shadow-indigo-500/20">
                  Manage Settings
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
