'use client';

import { motion } from 'framer-motion';
import { Users, FileSignature, Clock, DollarSign, Cloud, Link as LinkIcon, Download, ShieldCheck, UserCircle, Search, Filter, Plus, Calendar, MapPin, CheckCircle2, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { useAppStore } from '@/lib/store';
import Link from 'next/link';

const tabs = ['Roster & Onboarding', 'Event Assignments', 'Payroll & Hours', 'Tax & Documents', 'QuickBooks Sync'];

// Mock Data
const STAFF = [
  { id: '1', name: 'Sarah Jenkins', role: 'Mastermind', level: 'Owner', status: 'Active', payRate: 'Salary', onboarded: 100 },
  { id: '2', name: 'James Wilson', role: 'Coordinator', level: 'Event Lead', status: 'Active', payRate: '$45/hr', onboarded: 100 },
  { id: '3', name: 'Emma Thompson', role: 'Planner', level: 'Co-Supervisor / Trainer', status: 'Active', payRate: '$35/hr', onboarded: 100 },
  { id: '4', name: 'Michael Davis', role: 'Event Staff', level: 'Execution', status: 'Onboarding', payRate: '$25/hr', onboarded: 60 },
];

export default function StaffManagementPage() {
  const [activeTab, setActiveTab] = useState(tabs[0]);
  const { agencyId } = useAppStore();

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Link href="/dashboard/settings" className="text-zinc-500 hover:text-zinc-300 text-sm font-medium transition-colors">Settings</Link>
          <span className="text-zinc-700">/</span>
          <span className="text-indigo-400 text-sm font-bold">Staff & HR Management</span>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              <Users className="w-8 h-8 text-indigo-500" />
              Staff & HR Management
            </h1>
            <p className="text-zinc-400 mt-1">Manage your team hierarchy, onboarding, payroll, and event assignments.</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-3 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs font-mono text-zinc-500">
              Agency Isolation: <span className="text-emerald-400 font-bold">{agencyId || 'ZYN-7839-4A'}</span>
            </span>
            <button className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-indigo-500/25">
              <Plus className="w-4 h-4" /> Add Employee
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/10 overflow-x-auto hide-scrollbar">
        {tabs.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === tab 
                ? 'border-indigo-500 text-indigo-400' 
                : 'border-transparent text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="pt-4">
        
        {/* TAB: ROSTER & ONBOARDING */}
        {activeTab === 'Roster & Onboarding' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="relative w-96">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input type="text" placeholder="Search staff members..." className="w-full bg-black/40 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/50" />
              </div>
              <button className="flex items-center gap-2 px-3 py-2 border border-white/10 rounded-lg text-sm text-zinc-400 hover:text-zinc-200 transition-colors bg-white/5">
                <Filter className="w-4 h-4" /> Filter by Role
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {STAFF.map(person => (
                <div key={person.id} className="p-5 border border-white/10 rounded-2xl bg-white/5 hover:bg-white/10 transition-colors flex items-center justify-between group">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg">
                      {person.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <h3 className="text-white font-bold text-lg">{person.name}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                          {person.role}
                        </span>
                        <span className="text-xs text-zinc-500">{person.level}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-8">
                    <div className="text-right">
                      <p className="text-xs text-zinc-500 uppercase font-bold tracking-widest mb-1">Onboarding</p>
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-1.5 bg-black/40 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${person.onboarded === 100 ? 'bg-emerald-500' : 'bg-amber-500'}`} style={{ width: `${person.onboarded}%` }} />
                        </div>
                        <span className="text-xs font-medium text-zinc-300">{person.onboarded}%</span>
                      </div>
                    </div>
                    <div className="text-right w-24">
                      <p className="text-xs text-zinc-500 uppercase font-bold tracking-widest mb-1">Pay Rate</p>
                      <p className="text-sm font-medium text-white">{person.payRate}</p>
                    </div>
                    <button className="p-2 rounded-lg bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors">
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* TAB: EVENT ASSIGNMENTS */}
        {activeTab === 'Event Assignments' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-white flex items-center gap-2"><Calendar className="w-5 h-5 text-purple-400" /> Upcoming Staffing Needs</h3>
              </div>
              
              <div className="p-5 border border-purple-500/20 bg-purple-500/5 rounded-xl">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h4 className="text-lg font-bold text-white">TechCorp Annual Summit</h4>
                    <p className="text-sm text-zinc-400 mt-1 flex items-center gap-4">
                      <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Nov 02, 2026</span>
                      <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> Moscone Center, SF</span>
                    </p>
                  </div>
                  <button className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold transition-colors">
                    Publish Schedule
                  </button>
                </div>
                
                <div className="space-y-3">
                  <div className="p-3 bg-black/40 rounded-lg border border-white/5 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-indigo-400">Lead Coordinator (Supervisor)</p>
                      <p className="text-xs text-zinc-400 mt-0.5">Responsible for overall execution</p>
                    </div>
                    <select className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none">
                      <option>James Wilson</option>
                      <option>Unassigned</option>
                    </select>
                  </div>
                  <div className="p-3 bg-black/40 rounded-lg border border-white/5 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-blue-400">Planner (Co-Supervisor / Trainer)</p>
                      <p className="text-xs text-zinc-400 mt-0.5">Assists lead, manages event staff</p>
                    </div>
                    <select className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none">
                      <option>Emma Thompson</option>
                      <option>Unassigned</option>
                    </select>
                  </div>
                  <div className="p-3 bg-black/40 rounded-lg border border-white/5 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-emerald-400">Event Staff (Execution)</p>
                      <p className="text-xs text-zinc-400 mt-0.5">Setup, operations, teardown</p>
                    </div>
                    <button className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white text-xs font-bold rounded-lg border border-white/10 transition-colors">
                      + Select Staff (2/4 Assigned)
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB: PAYROLL & HOURS */}
        {activeTab === 'Payroll & Hours' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl border border-white/10 bg-white/5">
                <p className="text-sm font-medium text-zinc-400">Est. Payroll (Current Period)</p>
                <p className="mt-2 text-3xl font-semibold text-white">$12,450</p>
                <p className="mt-4 text-xs font-medium text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> All shifts approved
                </p>
              </div>
              <div className="p-6 rounded-2xl border border-white/10 bg-white/5">
                <p className="text-sm font-medium text-zinc-400">Total Hours Tracked</p>
                <p className="mt-2 text-3xl font-semibold text-white">342.5</p>
                <p className="mt-4 text-xs font-medium text-amber-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> 12 hours pending review
                </p>
              </div>
              <div className="p-6 rounded-2xl border border-white/10 bg-white/5">
                <p className="text-sm font-medium text-zinc-400">Active Pay Structures</p>
                <div className="mt-4 space-y-2">
                  <div className="flex justify-between text-xs"><span className="text-zinc-500">Hourly</span><span className="text-white font-medium">8 Staff</span></div>
                  <div className="flex justify-between text-xs"><span className="text-zinc-500">Flat-Rate / Event</span><span className="text-white font-medium">3 Staff</span></div>
                  <div className="flex justify-between text-xs"><span className="text-zinc-500">Salary / Comm.</span><span className="text-white font-medium">1 Staff</span></div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB: TAX & DOCUMENTS */}
        {activeTab === 'Tax & Documents' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="p-6 border border-white/10 rounded-2xl bg-white/5">
              <h3 className="text-xl font-bold text-white flex items-center gap-2 mb-6"><FileSignature className="w-5 h-5 text-emerald-400" /> Compliance & Documents</h3>
              
              <div className="overflow-hidden border border-white/10 rounded-xl bg-black/20">
                <table className="w-full text-left text-sm">
                  <thead className="bg-white/5 border-b border-white/10 text-zinc-400 text-xs uppercase tracking-wider font-bold">
                    <tr>
                      <th className="px-6 py-4">Employee</th>
                      <th className="px-6 py-4 text-center">W-4 / W-9</th>
                      <th className="px-6 py-4 text-center">I-9 Status</th>
                      <th className="px-6 py-4 text-center">Direct Deposit</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {STAFF.map(person => (
                      <tr key={person.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-6 py-4 font-medium text-white">{person.name}</td>
                        <td className="px-6 py-4 text-center">
                          {person.status === 'Active' ? <span className="inline-flex items-center gap-1 text-emerald-400"><CheckCircle2 className="w-4 h-4"/> Signed</span> : <span className="inline-flex items-center gap-1 text-amber-400"><Clock className="w-4 h-4"/> Pending</span>}
                        </td>
                        <td className="px-6 py-4 text-center">
                           {person.status === 'Active' ? <span className="inline-flex items-center gap-1 text-emerald-400"><ShieldCheck className="w-4 h-4"/> Verified</span> : <span className="inline-flex items-center gap-1 text-amber-400"><Clock className="w-4 h-4"/> Pending</span>}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="text-zinc-500 font-mono">****1234</span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button className="text-indigo-400 hover:text-indigo-300 font-bold text-xs bg-indigo-500/10 px-3 py-1.5 rounded-lg transition-colors">View File</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB: QUICKBOOKS */}
        {activeTab === 'QuickBooks Sync' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="p-8 border border-emerald-500/20 rounded-2xl bg-emerald-500/5 text-center max-w-2xl mx-auto mt-10">
              <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Cloud className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">QuickBooks Intuit Connected</h2>
              <p className="text-zinc-400 mb-8">Zyntune automatically syncs payroll, timesheets, and contractor payouts to your QuickBooks account.</p>
              
              <div className="grid grid-cols-2 gap-4 text-left">
                <div className="p-4 bg-black/40 rounded-xl border border-white/5">
                  <p className="text-xs text-zinc-500 uppercase font-bold tracking-widest mb-1">Last Sync</p>
                  <p className="text-white font-medium">Today, 04:30 AM</p>
                </div>
                <div className="p-4 bg-black/40 rounded-xl border border-white/5">
                  <p className="text-xs text-zinc-500 uppercase font-bold tracking-widest mb-1">Pending Export</p>
                  <p className="text-amber-400 font-medium">3 Timesheets</p>
                </div>
              </div>
              
              <div className="mt-8 flex gap-4 justify-center">
                <button className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-emerald-500/20 flex items-center gap-2">
                  <Cloud className="w-4 h-4" /> Force Sync Now
                </button>
                <button className="px-6 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl text-sm font-bold border border-white/10 transition-all flex items-center gap-2">
                  <LinkIcon className="w-4 h-4" /> Manage Connection
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
