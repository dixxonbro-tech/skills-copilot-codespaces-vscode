'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { UserCheck, Plus, Search, Phone, Mail, Calendar, MessageSquare, Star, Filter, ChevronRight, Clock } from 'lucide-react';
import { useCRM, type UICRMContact } from '@/hooks/useCRM';

type LeadStatus = 'new' | 'contacted' | 'quoted' | 'booked' | 'lost';

interface Lead {
  id: string;
  clientName: string;
  email: string;
  phone: string;
  eventType: string;
  eventDate: string;
  budget: number;
  status: LeadStatus;
  priority: 'high' | 'medium' | 'low';
  lastContact: string;
  notes: string;
  source: 'calendar' | 'booking_widget' | 'referral' | 'manual';
}

const STATUS_CONFIG: Record<LeadStatus, { label: string; color: string }> = {
  new:       { label: 'New Lead',   color: 'text-sky-400 bg-sky-500/10 border-sky-500/20' },
  contacted: { label: 'Contacted',  color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
  quoted:    { label: 'Quoted',     color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
  booked:    { label: 'Booked ✓',  color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
  lost:      { label: 'Lost',       color: 'text-zinc-500 bg-zinc-800/50 border-zinc-700/30' },
};

const PRIORITY_DOT: Record<string, string> = {
  high: 'bg-rose-500',
  medium: 'bg-amber-400',
  low: 'bg-zinc-600',
};

// Rich mock fallback for when hook has no real data
const RICH_LEADS: Lead[] = [
  { id: '1', clientName: 'Jennifer & Mark Torres', email: 'jtorres@email.com', phone: '(555) 201-4422', eventType: 'Wedding', eventDate: 'Mar 14, 2027', budget: 55000, status: 'quoted', priority: 'high', lastContact: '2 hours ago', notes: 'Interested in full-service package. Needs venue recommendation.', source: 'booking_widget' },
  { id: '2', clientName: 'Apex Technologies', email: 'events@apextech.io', phone: '(555) 800-1199', eventType: 'Corporate', eventDate: 'Feb 05, 2027', budget: 85000, status: 'contacted', priority: 'high', lastContact: 'Yesterday', notes: 'Annual company retreat. 200+ attendees. AV heavy.', source: 'calendar' },
  { id: '3', clientName: 'Rachel Nguyen', email: 'rachel.n@gmail.com', phone: '(555) 303-7784', eventType: 'Birthday', eventDate: 'Jan 25, 2027', budget: 8000, status: 'new', priority: 'medium', lastContact: '3 days ago', notes: 'Sweet 16. Wants DJ and photo booth.', source: 'booking_widget' },
  { id: '4', clientName: 'Downtown Art Gallery', email: 'director@downtownart.com', phone: '(555) 445-2200', eventType: 'Private Party', eventDate: 'Dec 20, 2026', budget: 12000, status: 'booked', priority: 'low', lastContact: '1 week ago', notes: 'Holiday gala. Contract signed.', source: 'referral' },
  { id: '5', clientName: 'David & Claire Walsh', email: 'david.walsh@email.com', phone: '(555) 677-9933', eventType: 'Wedding', eventDate: 'Jun 06, 2027', budget: 72000, status: 'new', priority: 'high', lastContact: '1 day ago', notes: 'Inquiry via availability calendar. Hot lead.', source: 'calendar' },
];

function crmToLead(c: UICRMContact): Lead {
  const stageToStatus: Record<string, LeadStatus> = {
    new: 'new', contacted: 'contacted', qualified: 'quoted', proposal: 'quoted',
    negotiation: 'quoted', won: 'booked', lost: 'lost',
  };
  return {
    id: c.id, clientName: c.name, email: c.email, phone: c.phone,
    eventType: c.eventTypeInterest || 'General', eventDate: '',
    budget: c.estimatedBudget ?? 0,
    status: stageToStatus[c.stage] ?? 'new',
    priority: c.score >= 80 ? 'high' : c.score >= 50 ? 'medium' : 'low',
    lastContact: c.lastContactedAt ? new Date(c.lastContactedAt).toLocaleDateString() : 'Never',
    notes: c.notes, source: (c.source as Lead['source']) ?? 'manual',
  };
}

export default function CRMPage() {
  const { contacts: hookContacts, loading, usingMockData } = useCRM();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<LeadStatus | 'all'>('all');
  const [selected, setSelected] = useState<Lead | null>(null);

  const leads = useMemo(() => {
    if (usingMockData) return RICH_LEADS;
    return hookContacts.map(crmToLead);
  }, [hookContacts, usingMockData]);

  const filtered = leads.filter(l => {
    const q = search.toLowerCase();
    const matchSearch = l.clientName.toLowerCase().includes(q) || l.email.toLowerCase().includes(q) || l.eventType.toLowerCase().includes(q);
    const matchStatus = statusFilter === 'all' || l.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const stats = {
    total: leads.length,
    new: leads.filter(l => l.status === 'new').length,
    quoted: leads.filter(l => l.status === 'quoted').length,
    booked: leads.filter(l => l.status === 'booked').length,
    pipeline: leads.filter(l => l.status !== 'lost' && l.status !== 'booked').reduce((s, l) => s + l.budget, 0),
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-emerald-400" /> CRM
          </h1>
          <p className="text-sm text-zinc-500 mt-1">Lead pipeline from availability calendar &amp; booking widget inquiries.</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-bold transition-all shadow-lg shadow-emerald-500/20">
          <Plus className="w-4 h-4" /> Add Lead
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        {[
          { label: 'Total Leads', value: stats.total, color: 'zinc' },
          { label: 'New', value: stats.new, color: 'sky' },
          { label: 'Quoted', value: stats.quoted, color: 'amber' },
          { label: 'Booked', value: stats.booked, color: 'emerald' },
          { label: 'Pipeline Value', value: `$${stats.pipeline.toLocaleString()}`, color: 'indigo' },
        ].map(s => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className={`p-4 rounded-xl border border-${s.color}-500/20 bg-${s.color}-500/5`}>
            <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">{s.label}</p>
            <p className="text-2xl font-black text-white mt-1">{s.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lead List */}
        <div className="lg:col-span-2 space-y-3">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search leads..."
                className="w-full bg-white/5 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/40" />
            </div>
            <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0">
              <Filter className="w-4 h-4 text-zinc-500" />
              {(['all', 'new', 'contacted', 'quoted', 'booked', 'lost'] as const).map(s => (
                <button key={s} onClick={() => setStatusFilter(s)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize transition-colors ${
                    statusFilter === s ? 'bg-emerald-500/20 text-emerald-300' : 'text-zinc-500 hover:text-zinc-300'
                  }`}>{s}</button>
              ))}
            </div>
          </div>

          {/* Leads */}
          <div className="space-y-2">
            {filtered.map((lead, i) => (
              <motion.div key={lead.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                onClick={() => setSelected(lead === selected ? null : lead)}
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  selected?.id === lead.id ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-white/10 bg-white/3 hover:border-white/20'
                }`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${PRIORITY_DOT[lead.priority]}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white">{lead.clientName}</p>
                      <p className="text-xs text-zinc-500">{lead.eventType} · {lead.eventDate}</p>
                      <p className="text-xs text-zinc-600 mt-0.5">${lead.budget.toLocaleString()} budget · from {lead.source.replace('_', ' ')}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${STATUS_CONFIG[lead.status].color}`}>
                      {STATUS_CONFIG[lead.status].label}
                    </span>
                    <span className="text-[10px] text-zinc-600 flex items-center gap-1"><Clock className="w-3 h-3" />{lead.lastContact}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Detail Panel */}
        <div>
          {selected ? (
            <motion.div key={selected.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
              className="rounded-xl border border-white/10 bg-white/3 overflow-hidden sticky top-6">
              <div className="p-5 border-b border-white/10 bg-white/3">
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-1">{selected.eventType} Lead</p>
                <h2 className="text-lg font-black text-white">{selected.clientName}</h2>
                <span className={`inline-block mt-1 text-[9px] font-black uppercase px-2 py-0.5 rounded border ${STATUS_CONFIG[selected.status].color}`}>
                  {STATUS_CONFIG[selected.status].label}
                </span>
              </div>
              <div className="p-5 space-y-4">
                {[
                  { icon: Mail, label: selected.email },
                  { icon: Phone, label: selected.phone },
                  { icon: Calendar, label: selected.eventDate },
                  { icon: Star, label: `$${selected.budget.toLocaleString()} budget` },
                ].map(({ icon: Icon, label }) => (
                  <div key={label} className="flex items-center gap-3 text-sm text-zinc-300">
                    <Icon className="w-4 h-4 text-zinc-500 shrink-0" />{label}
                  </div>
                ))}
                <div className="p-3 bg-black/20 rounded-lg border border-white/5">
                  <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1">Notes</p>
                  <p className="text-xs text-zinc-300 leading-relaxed">{selected.notes}</p>
                </div>
                <div className="flex gap-2">
                  <button className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all">
                    <Mail className="w-3.5 h-3.5" /> Email
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-bold transition-all">
                    <MessageSquare className="w-3.5 h-3.5" /> Note
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all">
                    <ChevronRight className="w-3.5 h-3.5" /> Book
                  </button>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="rounded-xl border border-dashed border-white/10 p-10 text-center">
              <UserCheck className="w-8 h-8 text-zinc-700 mx-auto mb-3" />
              <p className="text-sm text-zinc-600">Select a lead to view details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
