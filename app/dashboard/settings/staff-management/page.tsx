'use client';

import { motion } from 'framer-motion';
import { Users, FileSignature, Clock, DollarSign, Cloud, Link as LinkIcon, ShieldCheck, Search, Filter, Plus, Calendar, MapPin, CheckCircle2, ArrowRight, Download, X } from 'lucide-react';
import { useState } from 'react';
import { useAppStore } from '@/lib/store';
import Link from 'next/link';
import AddEmployeeModal, { StaffMember } from '@/components/staff/AddEmployeeModal';
import StaffDetailDrawer from '@/components/staff/StaffDetailDrawer';
import StaffAssignmentModal from '@/components/staff/StaffAssignmentModal';

const tabs = ['Roster & Onboarding', 'Event Assignments', 'Payroll & Hours', 'Tax & Documents', 'QuickBooks Sync'];

// Mock data removed in favor of Supabase persistence

interface EventStaffing {
  id: string;
  eventName: string;
  date: string;
  location: string;
  assignments: { role: string; description: string; assignedIds: string[]; color: string; }[];
}

const INITIAL_EVENTS: EventStaffing[] = [
  {
    id: 'e1', eventName: 'TechCorp Annual Summit', date: 'Nov 02, 2026', location: 'Moscone Center, SF',
    assignments: [
      { role: 'Lead Coordinator', description: 'Overall execution', assignedIds: ['2'], color: 'text-indigo-400' },
      { role: 'Planner', description: 'Manages event staff', assignedIds: ['3'], color: 'text-blue-400' },
      { role: 'Event Staff', description: 'Setup & Operations', assignedIds: ['4'], color: 'text-emerald-400' },
    ]
  },
  {
    id: 'e2', eventName: 'Golden State Gala', date: 'Dec 15, 2026', location: 'Palace of Fine Arts, SF',
    assignments: [
      { role: 'Lead Coordinator', description: 'Overall execution', assignedIds: [], color: 'text-indigo-400' },
      { role: 'Planner', description: 'Manages event staff', assignedIds: [], color: 'text-blue-400' },
      { role: 'Event Staff', description: 'Setup & Operations', assignedIds: [], color: 'text-emerald-400' },
    ]
  }
];

const RECENT_PAYROLL = [
  { id: 'p1', staff: 'James Wilson', event: 'TechCorp Summit', hours: 12.5, rate: '$45/hr', total: '$562.50', status: 'Approved' },
  { id: 'p2', staff: 'Emma Thompson', event: 'TechCorp Summit', hours: 14.0, rate: '$35/hr', total: '$490.00', status: 'Approved' },
  { id: 'p3', staff: 'Michael Davis', event: 'Private Wedding (SF)', hours: 8.0, rate: '$25/hr', total: '$200.00', status: 'Pending' },
];

import { supabase } from '@/lib/supabase';
import { useEffect } from 'react';

export default function StaffManagementPage() {
  const [activeTab, setActiveTab] = useState(tabs[0]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [events, setEvents] = useState<EventStaffing[]>(INITIAL_EVENTS);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [assignModal, setAssignModal] = useState<{ eventId: string; roleIndex: number } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const { agencyId } = useAppStore();

  useEffect(() => {
    async function fetchStaff() {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('staff')
        .select('*')
        .order('name', { ascending: true });

      if (error) {
        console.error('Error fetching staff:', error);
      } else if (data) {
        setStaff(data.map(s => ({
          id: s.id,
          name: s.name,
          email: s.email,
          phone: s.phone,
          role: s.role,
          level: s.level,
          status: s.status,
          payType: s.pay_type,
          payRate: s.pay_rate,
          onboarded: s.onboarded_pct,
          startDate: s.start_date,
          onboardingChecklist: s.onboarding_checklist,
          stripeAccountId: s.stripe_account_id,
          stripeCustomerId: s.stripe_customer_id
        })));
      }
      setIsLoading(false);
    }
    fetchStaff();
  }, []);

  const handleAddStaff = async (newMember: StaffMember) => {
    const { data, error } = await supabase
      .from('staff')
      .insert({
        agency_id: agencyId || '00000000-0000-0000-0000-000000000000',
        name: newMember.name,
        email: newMember.email,
        phone: newMember.phone,
        role: newMember.role,
        level: newMember.level,
        status: newMember.status,
        pay_type: newMember.payType,
        pay_rate: newMember.payRate,
        onboarded_pct: newMember.onboarded,
        start_date: newMember.startDate,
        onboarding_checklist: newMember.onboardingChecklist,
        stripe_account_id: newMember.stripeAccountId,
        stripe_customer_id: newMember.stripeCustomerId
      })
      .select()
      .single();

    if (error) console.error('Error adding staff:', error);
    else if (data) {
      setStaff(prev => [...prev, {
        id: data.id,
        name: data.name,
        email: data.email,
        phone: data.phone,
        role: data.role,
        level: data.level,
        status: data.status,
        payType: data.pay_type,
        payRate: data.pay_rate,
        onboarded: data.onboarded_pct,
        startDate: data.start_date,
        onboardingChecklist: data.onboarding_checklist,
        stripeAccountId: data.stripe_account_id,
        stripeCustomerId: data.stripe_customer_id
      }]);
    }
  };

  const handleUpdateStaff = async (updated: StaffMember) => {
    const { error } = await supabase
      .from('staff')
      .update({
        name: updated.name,
        email: updated.email,
        phone: updated.phone,
        role: updated.role,
        level: updated.level,
        status: updated.status,
        pay_type: updated.payType,
        pay_rate: updated.payRate,
        onboarded_pct: updated.onboarded,
        onboarding_checklist: updated.onboardingChecklist
      })
      .eq('id', updated.id);

    if (error) console.error('Error updating staff:', error);
    else {
      setStaff(prev => prev.map(s => s.id === updated.id ? updated : s));
      if (selectedStaff?.id === updated.id) setSelectedStaff(updated);
    }
  };

  const handleAssignStaff = async (selectedIds: string[]) => {
    if (!assignModal) return;
    
    const { eventId, roleIndex } = assignModal;
    const roleName = events.find(e => e.id === eventId)?.assignments[roleIndex].role || 'Staff';

    // 1. Delete existing assignments for this role in this event
    const { error: delError } = await supabase
      .from('event_staff_assignments')
      .delete()
      .eq('event_id', eventId)
      .eq('role_name', roleName);

    if (delError) {
      console.error('Error clearing assignments:', delError);
      return;
    }

    // 2. Insert new assignments
    if (selectedIds.length > 0) {
      const inserts = selectedIds.map(sid => ({
        event_id: eventId,
        staff_id: sid,
        role_name: roleName
      }));

      const { error: insError } = await supabase
        .from('event_staff_assignments')
        .insert(inserts);

      if (insError) {
        console.error('Error saving assignments:', insError);
        return;
      }
    }

    // 3. Update local UI state
    setEvents(prev => prev.map(ev => {
      if (ev.id !== eventId) return ev;
      const nas = [...ev.assignments];
      nas[roleIndex] = { ...nas[roleIndex], assignedIds: selectedIds };
      return { ...ev, assignments: nas };
    }));
  };

  const filteredStaff = staff.filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()) || s.role.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20 px-4 md:px-0">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-2 text-xs md:text-sm">
          <Link href="/dashboard/settings" className="text-zinc-500 hover:text-zinc-300 font-medium transition-colors">Settings</Link>
          <span className="text-zinc-700">/</span>
          <span className="text-indigo-400 font-bold">Staff & HR Management</span>
        </div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              <Users className="w-8 h-8 text-indigo-500" /> Staff & HR Management
            </h1>
            <p className="text-zinc-400 mt-1 text-sm md:text-base">Manage team hierarchy, onboarding, payroll, and event assignments.</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden md:inline px-3 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs font-mono text-zinc-500">
              Agency: <span className="text-emerald-400 font-bold">{agencyId || 'ZYN-7839-4A'}</span>
            </span>
            <button onClick={() => setIsAddModalOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-all shadow-lg shadow-indigo-500/25">
              <Plus className="w-4 h-4" /> Add Employee
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/10 overflow-x-auto hide-scrollbar scroll-smooth">
        {tabs.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${activeTab === tab ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}>
            {tab}
          </button>
        ))}
      </div>

      <div className="pt-4">
        {activeTab === 'Roster & Onboarding' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="relative w-full md:w-96">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input type="text" placeholder="Search staff..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/50" />
              </div>
              <button className="flex items-center gap-2 px-3 py-2 border border-white/10 rounded-lg text-sm text-zinc-400 hover:text-zinc-200 bg-white/5 transition-colors"><Filter className="w-4 h-4" /> Filter</button>
            </div>
            <div className="grid grid-cols-1 gap-4">
              {filteredStaff.map(person => (
                <div key={person.id} onClick={() => setSelectedStaff(person)} className="p-5 border border-white/10 rounded-2xl bg-white/5 hover:bg-white/10 transition-all flex items-center justify-between group cursor-pointer">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg shadow-lg">{person.name[0]}</div>
                    <div>
                      <h3 className="text-white font-bold text-lg">{person.name}</h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">{person.role}</span>
                        <span className="text-xs text-zinc-500">{person.level}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-8">
                    <div className="text-right hidden lg:block">
                      <p className="text-[10px] text-zinc-500 uppercase font-black tracking-widest mb-1">Onboarding</p>
                      <div className="flex items-center gap-3">
                        <div className="w-24 h-1.5 bg-black/40 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${person.onboarded === 100 ? 'bg-emerald-500' : 'bg-amber-500'}`} style={{ width: `${person.onboarded}%` }} />
                        </div>
                        <span className="text-xs font-bold text-zinc-300">{person.onboarded}%</span>
                      </div>
                    </div>
                    <div className="text-right w-24 hidden md:block">
                      <p className="text-[10px] text-zinc-500 uppercase font-black tracking-widest mb-1">Pay Rate</p>
                      <p className="text-sm font-bold text-white">{person.payRate}</p>
                    </div>
                    <button className="p-2 rounded-lg bg-white/5 text-zinc-400 group-hover:text-white group-hover:bg-indigo-500 transition-all"><ArrowRight className="w-5 h-5" /></button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {activeTab === 'Event Assignments' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <h3 className="text-xl font-bold text-white flex items-center gap-2"><Calendar className="w-5 h-5 text-purple-400" /> Staffing Schedules</h3>
            <div className="grid grid-cols-1 gap-6">
              {events.map(ev => (
                <div key={ev.id} className="p-6 border border-white/10 bg-white/5 rounded-2xl group hover:bg-white/10 transition-colors">
                  <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
                    <div>
                      <h4 className="text-xl font-black text-white">{ev.eventName}</h4>
                      <p className="text-sm text-zinc-500 mt-1 flex items-center gap-4">
                        <span className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-purple-400" /> {ev.date}</span>
                        <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-rose-400" /> {ev.location}</span>
                      </p>
                    </div>
                    <button className="px-6 py-2 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-xl text-xs font-black transition-all">Publish Schedule</button>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    {ev.assignments.map((asgn, idx) => (
                      <div key={asgn.role} className="p-4 bg-black/40 rounded-xl border border-white/5 flex flex-col justify-between gap-4">
                        <div>
                          <p className={`text-[10px] font-black uppercase tracking-widest ${asgn.color}`}>{asgn.role}</p>
                          <p className="text-[11px] text-zinc-500 mt-0.5">{asgn.description}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {asgn.assignedIds.map(id => (
                            <div key={id} className="px-2 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] text-white flex items-center gap-2 group/tag">
                              {staff.find(s => s.id === id)?.name || 'Unknown'}
                              <button onClick={(e) => {
                                e.stopPropagation();
                                const nids = asgn.assignedIds.filter(aid => aid !== id);
                                setEvents(prev => prev.map(e => e.id === ev.id ? { ...e, assignments: e.assignments.map((a, i) => i === idx ? { ...a, assignedIds: nids } : a) } : e));
                              }} className="text-zinc-600 hover:text-rose-400 transition-colors"><X className="w-3 h-3" /></button>
                            </div>
                          ))}
                          <button onClick={() => setAssignModal({ eventId: ev.id, roleIndex: idx })} className="px-3 py-1 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 text-[10px] font-black rounded-lg border border-indigo-500/20 transition-all">+ Assign</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {activeTab === 'Payroll & Hours' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { label: 'Est. Payroll (Current)', value: '$12,450', info: 'All shifts approved', icon: DollarSign, color: 'text-emerald-400' },
                { label: 'Total Hours', value: '342.5', info: '12 hours pending', icon: Clock, color: 'text-amber-400' },
                { label: 'Active Structures', value: '12', info: 'Hourly, Salary, Flat', icon: ShieldCheck, color: 'text-indigo-400' },
              ].map(k => (
                <div key={k.label} className="p-6 rounded-2xl border border-white/10 bg-white/5">
                  <p className="text-xs font-black text-zinc-500 uppercase tracking-widest">{k.label}</p>
                  <p className="mt-2 text-3xl font-black text-white">{k.value}</p>
                  <p className={`mt-4 text-[10px] font-bold ${k.color} flex items-center gap-1.5`}><k.icon className="w-3.5 h-3.5" /> {k.info}</p>
                </div>
              ))}
            </div>
            <div className="p-6 border border-white/10 rounded-2xl bg-white/5">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-white">Recent Timesheets</h3>
                <button className="text-indigo-400 hover:text-indigo-300 text-sm font-bold flex items-center gap-2"><Download className="w-4 h-4" /> Export</button>
              </div>
              <div className="overflow-hidden border border-white/10 rounded-xl bg-black/20">
                <table className="w-full text-left text-sm">
                  <thead className="bg-white/5 border-b border-white/10 text-zinc-400 text-[10px] uppercase font-black tracking-widest">
                    <tr><th className="px-6 py-4">Employee</th><th className="px-6 py-4">Event</th><th className="px-6 py-4 text-center">Hours</th><th className="px-6 py-4 text-center">Total</th><th className="px-6 py-4 text-right">Status</th></tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {RECENT_PAYROLL.map(p => (
                      <tr key={p.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-6 py-4 font-bold text-white">{p.staff}</td>
                        <td className="px-6 py-4 text-zinc-400">{p.event}</td>
                        <td className="px-6 py-4 text-center text-zinc-300 font-mono">{p.hours}</td>
                        <td className="px-6 py-4 text-center font-bold text-indigo-400">{p.total}</td>
                        <td className="px-6 py-4 text-right"><span className={`px-2 py-1 rounded text-[10px] font-black uppercase tracking-widest ${p.status === 'Approved' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>{p.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'Tax & Documents' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="p-6 border border-white/10 rounded-2xl bg-white/5">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-white flex items-center gap-2"><FileSignature className="w-5 h-5 text-emerald-400" /> Compliance & Documents</h3>
                <div className="flex gap-2">
                  <button className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white text-xs font-bold rounded-lg border border-white/10 transition-colors">Request Missing</button>
                  <button className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-2"><Plus className="w-3.5 h-3.5" /> Upload File</button>
                </div>
              </div>
              
              <div className="overflow-hidden border border-white/10 rounded-xl bg-black/20">
                <table className="w-full text-left text-sm">
                  <thead className="bg-white/5 border-b border-white/10 text-zinc-400 text-[10px] uppercase tracking-widest font-black">
                    <tr>
                      <th className="px-6 py-4">Employee</th>
                      <th className="px-6 py-4 text-center">W-4 / W-9</th>
                      <th className="px-6 py-4 text-center">I-9 Status</th>
                      <th className="px-6 py-4 text-center">Direct Deposit</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {staff.map(person => (
                      <tr key={person.id} className="hover:bg-white/[0.02] transition-colors group">
                        <td className="px-6 py-4 font-bold text-white">{person.name}</td>
                        <td className="px-6 py-4 text-center">
                          {person.status === 'Active' ? <span className="inline-flex items-center gap-1.5 text-emerald-400 text-[10px] font-black uppercase"><CheckCircle2 className="w-3.5 h-3.5"/> Verified</span> : <span className="inline-flex items-center gap-1.5 text-amber-400 text-[10px] font-black uppercase"><Clock className="w-3.5 h-3.5"/> Pending</span>}
                        </td>
                        <td className="px-6 py-4 text-center">
                           {person.status === 'Active' ? <span className="inline-flex items-center gap-1.5 text-emerald-400 text-[10px] font-black uppercase"><ShieldCheck className="w-3.5 h-3.5"/> Verified</span> : <span className="inline-flex items-center gap-1.5 text-amber-400 text-[10px] font-black uppercase"><Clock className="w-3.5 h-3.5"/> Pending</span>}
                        </td>
                        <td className="px-6 py-4 text-center font-mono text-zinc-500 text-xs">****1234</td>
                        <td className="px-6 py-4 text-right">
                          <button className="opacity-0 group-hover:opacity-100 text-indigo-400 hover:text-indigo-300 font-black text-[10px] uppercase tracking-widest bg-indigo-500/10 px-3 py-1.5 rounded-lg transition-all">View Files</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'QuickBooks Sync' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="p-8 border border-emerald-500/20 rounded-2xl bg-emerald-500/5 text-center max-w-2xl mx-auto mt-10">
              <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-500/10">
                <Cloud className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-black text-white mb-2 tracking-tight">QuickBooks Intuit Connected</h2>
              <p className="text-zinc-400 mb-8 text-sm max-w-md mx-auto">Zyntune automatically syncs payroll, timesheets, and contractor payouts directly to your QuickBooks general ledger.</p>
              
              <div className="grid grid-cols-2 gap-4 text-left">
                <div className="p-4 bg-black/40 rounded-xl border border-white/5">
                  <p className="text-[10px] text-zinc-500 uppercase font-black tracking-widest mb-1">Last Successful Sync</p>
                  <p className="text-white font-bold">Today, 04:30 AM</p>
                </div>
                <div className="p-4 bg-black/40 rounded-xl border border-white/5">
                  <p className="text-[10px] text-zinc-500 uppercase font-black tracking-widest mb-1">Pending Export</p>
                  <p className="text-amber-400 font-bold">3 Timesheets</p>
                </div>
              </div>
              
              <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
                <button className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-black transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2">
                  <Cloud className="w-4 h-4" /> Force Sync Now
                </button>
                <button className="px-8 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl text-sm font-black border border-white/10 transition-all flex items-center justify-center gap-2">
                  <LinkIcon className="w-4 h-4" /> Connection Settings
                </button>
              </div>
              <div className="mt-8 pt-8 border-t border-white/5 flex items-center justify-center gap-6">
                <div className="flex items-center gap-2 text-[10px] text-emerald-400 font-black uppercase tracking-widest">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> API Heartbeat Active
                </div>
                <div className="text-[10px] text-zinc-600 font-black uppercase tracking-widest">
                  ID: QBO-98234-A
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      <AddEmployeeModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} onAdd={handleAddStaff} />
      <StaffDetailDrawer staff={selectedStaff} onClose={() => setSelectedStaff(null)} onUpdate={handleUpdateStaff} />
      <StaffAssignmentModal 
        isOpen={!!assignModal} 
        onClose={() => setAssignModal(null)} 
        staffList={staff} 
        roleName={assignModal ? events.find(e => e.id === assignModal.eventId)?.assignments[assignModal.roleIndex].role || 'Staff' : ''}
        alreadyAssigned={assignModal ? events.find(e => e.id === assignModal.eventId)?.assignments[assignModal.roleIndex].assignedIds || [] : []}
        onAssign={handleAssignStaff} 
      />
    </div>
  );
}
