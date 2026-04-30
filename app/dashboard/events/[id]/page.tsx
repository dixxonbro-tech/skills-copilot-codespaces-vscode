'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion } from 'framer-motion';
import { ArrowLeft, Calendar, Clock, MapPin, DollarSign, ListTodo, Presentation, Link as LinkIcon, Edit3, Check, X, Bot, AlertTriangle, Users, Copy, Download, TrendingUp, TrendingDown, Phone, Mail, Star, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { useState, use, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AssignedStaffList from '@/components/events/AssignedStaffList';
import { useAppStore } from '@/lib/store';
import { exportTimelinePDF } from '@/lib/pdf';


const tabs = ['Overview', 'Budget', 'Planning Phase', 'Vendors', 'Guests', 'Timeline', 'Collaboration'];

export default function EventDetailView({ params }: { params: Promise<{ id: string }> }) {
  // Use React.use() to unwrap the Promise
  const resolvedParams = use(params);
  const eventId = resolvedParams.id;
  const [activeTab, setActiveTab] = useState(tabs[0]);
  const { addToast, role } = useAppStore();
  const router = useRouter();

  // Client role should use the Client Portal, not the Mastermind event view
  useEffect(() => {
    if (role === 'Client') {
      router.replace(`/dashboard/events/${eventId}/portal`);
    }
  }, [role, eventId, router]);

  if (role === 'Client') {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3 text-zinc-400">
          <LogoIcon className="w-5 h-5 text-indigo-400 animate-spin" />
          <span className="text-sm font-medium">Redirecting to your Event Portal…</span>
        </div>
      </div>
    );
  }

  const handleCloneEvent = () => {
    addToast('✨ Event cloned as template! Redirecting to new event…', 'success');
    setTimeout(() => router.push('/dashboard/events'), 1200);
  };

  const handleExportPDF = () => {
    exportTimelinePDF({
      eventName: 'Smith-Johnson Wedding',
      eventDate: 'October 15, 2026',
      venue: 'The Grand Estate, NY',
      coordinator: 'Sarah J.',
      items: [
        { time: '2:00 PM', label: 'Vendor Load-In Begins', assignedTo: 'All Vendors', status: 'done' },
        { time: '3:30 PM', label: 'Ceremony Rehearsal', assignedTo: 'Coordinator Team', status: 'done' },
        { time: '4:00 PM', label: 'Ceremony Begins', assignedTo: 'DJ Marcus', status: 'active', notes: 'Processional: "Can\'t Help Falling in Love"' },
        { time: '4:30 PM', label: 'Cocktail Hour', assignedTo: 'Elite Catering', status: 'upcoming' },
        { time: '5:30 PM', label: 'Reception Grand Entrance', assignedTo: 'DJ Marcus', status: 'upcoming' },
        { time: '6:00 PM', label: 'Dinner Service', assignedTo: 'Elite Catering', status: 'upcoming' },
        { time: '7:00 PM', label: 'First Dance', assignedTo: 'DJ Marcus', notes: '"Thinking Out Loud" - Ed Sheeran', status: 'upcoming' },
        { time: '7:30 PM', label: 'Cake Cutting', assignedTo: 'Coordinator', status: 'upcoming' },
        { time: '10:00 PM', label: 'Last Song & Send-Off', assignedTo: 'DJ Marcus', status: 'upcoming' },
      ],
    });
    addToast('📄 Timeline PDF opened for print/save.', 'info');
  };

  // In a real app, fetch event details based on eventId
  const mockEvent = {
    name: 'Smith-Johnson Wedding',
    type: 'Wedding',
    status: 'Planning',
    date: 'Oct 15, 2026',
    time: '4:00 PM',
    location: 'The Grand Estate, NY',
    budget: '$45,000',
    spent: '$12,500'
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/events" className="p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors text-zinc-400">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-medium text-zinc-400 px-2 py-0.5 rounded bg-white/5 border border-white/10">
                {mockEvent.type}
              </span>
              <span className="text-xs font-medium text-blue-400 px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20">
                {mockEvent.status}
              </span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              {mockEvent.name}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link 
            href={`/dashboard/events/${eventId}/editor`}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 rounded-lg text-sm font-medium transition-colors"
          >
            <Edit3 className="w-4 h-4" />
            Timeline Editor
          </Link>
          <Link 
            href={`/dashboard/events/${eventId}/timeline`}
            className="flex items-center gap-2 px-4 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-lg text-sm font-medium transition-colors"
          >
            <Clock className="w-4 h-4" />
            Day-of Timeline
          </Link>
          <Link 
            href={`/dashboard/events/${eventId}/collab`}
            className="flex items-center gap-2 px-4 py-2 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 border border-purple-500/30 rounded-lg text-sm font-medium transition-colors"
          >
            <Presentation className="w-4 h-4" />
            Collab Station
          </Link>
          <button onClick={handleCloneEvent} className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg text-sm font-medium transition-colors">
            <Copy className="w-4 h-4" />
            Clone as Template
          </button>
          <button onClick={handleExportPDF} className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-lg text-sm font-medium transition-colors">
            <Download className="w-4 h-4" />
            Export PDF
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors">
            <Edit3 className="w-4 h-4" />
            Edit Event
          </button>
        </div>
      </div>

      <div className="flex overflow-x-auto border-b border-white/10 hide-scrollbar">
        {tabs.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              activeTab === tab 
                ? 'border-indigo-500 text-indigo-400' 
                : 'border-transparent text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'Overview' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {/* Quick Details */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
              <div>
                <p className="text-zinc-500 text-xs font-medium mb-1 flex items-center gap-1"><Calendar className="w-3 h-3"/> Date</p>
                <p className="text-white text-sm font-medium">{mockEvent.date}</p>
              </div>
              <div>
                <p className="text-zinc-500 text-xs font-medium mb-1 flex items-center gap-1"><Clock className="w-3 h-3"/> Time</p>
                <p className="text-white text-sm font-medium">{mockEvent.time}</p>
              </div>
              <div className="col-span-2">
                <p className="text-zinc-500 text-xs font-medium mb-1 flex items-center gap-1"><MapPin className="w-3 h-3"/> Location</p>
                <p className="text-white text-sm font-medium truncate">{mockEvent.location}</p>
              </div>
            </div>

            {/* Quick Workflow View */}
            <div className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm">
               <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <ListTodo className="w-5 h-5 text-indigo-400" />
                  Upcoming Tasks
                </h3>
                <Link href="/dashboard/tasks" className="text-sm text-indigo-400 hover:text-indigo-300 font-medium">View all</Link>
               </div>
               <div className="space-y-3">
                 <div className="flex items-center justify-between p-3 bg-black/40 rounded-xl border border-white/5">
                    <p className="text-sm text-zinc-200">Finalize catering menu</p>
                    <span className="text-xs text-zinc-500">Oct 10</span>
                 </div>
                 <div className="flex items-center justify-between p-3 bg-black/40 rounded-xl border border-white/5">
                    <p className="text-sm text-zinc-200">Send out invitations</p>
                    <span className="text-xs text-emerald-400">Done</span>
                 </div>
               </div>
            </div>
          </div>

          <div className="space-y-8">
            <div className="p-6 border border-purple-500/20 rounded-2xl bg-purple-500/5 backdrop-blur-sm">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-purple-400" />
                </div>
                <h3 className="text-lg font-semibold text-white">Zynn Triage</h3>
              </div>
              <div className="space-y-4">
                <div className="p-3 bg-black/40 rounded-xl border border-white/5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold text-purple-400 uppercase tracking-widest">Active Suggestion</span>
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">92% Confidence</span>
                  </div>
                  <p className="text-xs text-zinc-300 mb-3">Zynn intercepted a dietary update for 12 guests. Suggesting Menu Revision B (Gluten-Free).</p>
                  <div className="flex gap-2">
                    <button className="flex-1 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-[10px] font-bold transition-all">
                      Approve Sync
                    </button>
                    <button className="flex-1 py-1.5 bg-white/5 hover:bg-white/10 text-zinc-400 border border-white/10 rounded-lg text-[10px] font-bold transition-all">
                      Review
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <AssignedStaffList />
            
            <div className="p-6 border border-white/10 rounded-2xl bg-gradient-to-br from-indigo-500/10 to-purple-500/10 backdrop-blur-sm">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                <DollarSign className="w-5 h-5 text-emerald-400" />
                Budget Overview
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-baseline">
                  <p className="text-zinc-400 text-sm">Total Budget</p>
                  <p className="text-xl font-bold text-white">{mockEvent.budget}</p>
                </div>
                <div className="flex justify-between items-baseline">
                  <p className="text-zinc-400 text-sm">Spent</p>
                  <p className="text-lg font-medium text-emerald-400">{mockEvent.spent}</p>
                </div>
                <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden border border-white/5">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: '27%' }} />
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {activeTab === 'Planning Phase' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="p-6 border border-white/10 rounded-2xl bg-white/5">
                <h3 className="text-lg font-semibold text-white mb-6">Logistics Triage Log</h3>
                <div className="space-y-4">
                  {[
                    { id: 1, type: 'Venue', action: 'Floor plan update requested by coordinator', confidence: 98, status: 'Synced' },
                    { id: 2, type: 'Catering', action: 'Menu revision for dietary restrictions', confidence: 92, status: 'Pending Approval' },
                    { id: 3, type: 'Timeline', action: 'Shift "First Dance" by +15 mins due to delay', confidence: 85, status: 'Flagged for Review' },
                  ].map((item) => (
                    <div key={item.id} className="p-4 bg-black/40 rounded-xl border border-white/5 flex items-center justify-between group hover:border-indigo-500/30 transition-all">
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                          item.status === 'Synced' ? 'bg-emerald-500/10' : 
                          item.status === 'Pending Approval' ? 'bg-purple-500/10' : 'bg-amber-500/10'
                        }`}>
                          {item.status === 'Synced' ? <Check className="w-5 h-5 text-emerald-500" /> : 
                           item.status === 'Pending Approval' ? <LogoIcon className="w-5 h-5 text-purple-500" /> : 
                           <AlertTriangle className="w-5 h-5 text-amber-500" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{item.type}</span>
                            <span className="text-[10px] font-bold text-zinc-600">•</span>
                            <span className="text-[10px] font-bold text-zinc-500">{item.confidence}% Match</span>
                          </div>
                          <p className="text-sm font-medium text-white mt-0.5">{item.action}</p>
                        </div>
                      </div>
                      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        {item.status !== 'Synced' && (
                          <>
                            <button className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg border border-emerald-500/30 hover:bg-emerald-500 hover:text-white transition-all">
                              <Check className="w-4 h-4" />
                            </button>
                            <button className="p-2 bg-red-500/20 text-red-400 rounded-lg border border-red-500/30 hover:bg-red-500 hover:text-white transition-all">
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="p-6 border border-white/10 rounded-2xl bg-white/5">
                <h3 className="text-sm font-semibold text-white mb-4 uppercase tracking-widest">Planning Resources</h3>
                <div className="space-y-2">
                  <button className="w-full flex items-center justify-between p-3 bg-black/40 rounded-xl border border-white/5 hover:border-indigo-500/30 transition-all text-left">
                    <span className="text-xs text-zinc-300">Floor Plan V2.pdf</span>
                    <LinkIcon className="w-3 h-3 text-zinc-500" />
                  </button>
                  <button className="w-full flex items-center justify-between p-3 bg-black/40 rounded-xl border border-white/5 hover:border-indigo-500/30 transition-all text-left">
                    <span className="text-xs text-zinc-300">Catering Contract.docx</span>
                    <LinkIcon className="w-3 h-3 text-zinc-500" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {activeTab === 'Guests' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center py-16 text-center border border-purple-500/20 rounded-2xl bg-purple-500/5 space-y-4">
          <div className="w-14 h-14 rounded-full bg-purple-500/10 flex items-center justify-center">
            <Users className="w-7 h-7 text-purple-400" />
          </div>
          <h3 className="text-xl font-bold text-white">Guest List & RSVP</h3>
          <p className="text-zinc-400 max-w-sm">Manage confirmations, meal selections, headcount vs. capacity, and let Zynn auto-chase pending RSVPs.</p>
          <Link
            href={`/dashboard/events/${eventId}/guests`}
            className="flex items-center gap-2 px-6 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-purple-500/25"
          >
            <Users className="w-4 h-4" /> Open Guest Manager
          </Link>
        </motion.div>
      )}

      {activeTab === 'Timeline' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center py-16 text-center border border-rose-500/20 rounded-2xl bg-rose-500/5 space-y-4">
          <div className="w-14 h-14 rounded-full bg-rose-500/10 flex items-center justify-center">
            <Clock className="w-7 h-7 text-rose-400" />
          </div>
          <h3 className="text-xl font-bold text-white">Day-of Timeline</h3>
          <p className="text-zinc-400 max-w-sm">The full two-column live timeline with auto-completion and vendor cascade alerts lives on a dedicated page.</p>
          <Link
            href={`/dashboard/events/${eventId}/timeline`}
            className="flex items-center gap-2 px-6 py-2.5 bg-rose-500 hover:bg-rose-400 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-rose-500/25"
          >
            <Clock className="w-4 h-4" /> Open Live Timeline
          </Link>
        </motion.div>
      )}

      {activeTab === 'Collaboration' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center py-16 text-center border border-purple-500/20 rounded-2xl bg-purple-500/5 space-y-4">
          <div className="w-14 h-14 rounded-full bg-purple-500/10 flex items-center justify-center">
            <Presentation className="w-7 h-7 text-purple-400" />
          </div>
          <h3 className="text-xl font-bold text-white">Collaboration Station</h3>
          <p className="text-zinc-400 max-w-sm">The shared event workspace — edit sections, exchange messages, and manage approvals with your client and team.</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              href={`/dashboard/events/${eventId}/collab`}
              className="flex items-center gap-2 px-6 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-purple-500/25"
            >
              <Presentation className="w-4 h-4" /> Open Collab Station (A)
            </Link>
            <Link
              href={`/dashboard/events/${eventId}/portal`}
              className="flex items-center gap-2 px-6 py-2.5 bg-white/10 hover:bg-white/20 text-zinc-200 rounded-xl font-bold text-sm transition-all border border-white/10"
            >
              <Users className="w-4 h-4" /> Client Portal View (B)
            </Link>
          </div>
        </motion.div>
      )}

      {activeTab === 'Budget' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Budget Summary Cards */}
            {[
              { label: 'Total Budget', value: '$45,000', sub: 'Client approved', icon: DollarSign, color: 'text-emerald-400', bg: 'bg-emerald-400/10', border: 'border-emerald-500/20' },
              { label: 'Total Spent', value: '$12,500', sub: '27.8% of budget', icon: TrendingDown, color: 'text-blue-400', bg: 'bg-blue-400/10', border: 'border-blue-500/20' },
              { label: 'Profit Margin', value: '38.2%', sub: 'Above 35% target', icon: TrendingUp, color: 'text-purple-400', bg: 'bg-purple-400/10', border: 'border-purple-500/20' },
            ].map((card) => (
              <div key={card.label} className={`p-5 rounded-2xl border ${card.border} bg-white/5 backdrop-blur-sm`}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">{card.label}</p>
                    <p className="text-2xl font-black text-white mt-1">{card.value}</p>
                    <p className="text-[10px] text-zinc-500 mt-1">{card.sub}</p>
                  </div>
                  <div className={`p-2.5 rounded-xl ${card.bg}`}><card.icon className={`w-5 h-5 ${card.color}`} /></div>
                </div>
              </div>
            ))}
          </div>

          {/* Budget progress bar */}
          <div className="p-6 rounded-2xl border border-white/10 bg-white/5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-widest">Budget Utilization</h3>
              <span className="text-xs font-bold text-emerald-400">$32,500 remaining</span>
            </div>
            <div className="w-full h-3 bg-black/40 rounded-full overflow-hidden border border-white/5">
              <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all" style={{ width: '27.8%' }} />
            </div>
          </div>

          {/* Line Items */}
          <div className="p-6 rounded-2xl border border-white/10 bg-white/5">
            <h3 className="text-sm font-bold text-white uppercase tracking-widest mb-4">Expense Breakdown</h3>
            <div className="space-y-3">
              {[
                { category: 'Venue Rental', amount: '$5,000', pct: 40, status: 'Paid', color: 'bg-emerald-500' },
                { category: 'Catering (50% deposit)', amount: '$4,800', pct: 38, status: 'Pending', color: 'bg-amber-500' },
                { category: 'Floral & Décor', amount: '$1,200', pct: 10, status: 'Paid', color: 'bg-emerald-500' },
                { category: 'DJ & Entertainment', amount: '$800', pct: 6, status: 'Paid', color: 'bg-emerald-500' },
                { category: 'Photography Deposit', amount: '$500', pct: 4, status: 'Invoiced', color: 'bg-blue-500' },
                { category: 'Coordination Fee', amount: '$200', pct: 2, status: 'Pending', color: 'bg-amber-500' },
              ].map((item) => (
                <div key={item.category} className="flex items-center gap-4 p-3 bg-black/30 rounded-xl border border-white/5 group hover:border-white/10 transition-all">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-white">{item.category}</span>
                      <span className="text-sm font-bold text-white">{item.amount}</span>
                    </div>
                    <div className="w-full h-1.5 bg-black/40 rounded-full overflow-hidden">
                      <div className={`h-full ${item.color} rounded-full`} style={{ width: `${item.pct}%` }} />
                    </div>
                  </div>
                  <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md border ${
                    item.status === 'Paid' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' :
                    item.status === 'Invoiced' ? 'text-blue-400 bg-blue-500/10 border-blue-500/20' :
                    'text-amber-400 bg-amber-500/10 border-amber-500/20'
                  }`}>{item.status}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Zynn AI Insight */}
          <div className="p-4 border border-indigo-500/20 bg-indigo-500/5 rounded-xl flex items-start gap-3">
            <LogoIcon className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
            <p className="text-xs text-zinc-400">
              <span className="text-indigo-300 font-bold">Zynn AI:</span> Current spend is tracking 12% below comparable weddings at this stage. Catering deposit due by Sep 15 — consider early payment for a 3% discount.
            </p>
          </div>
        </motion.div>
      )}

      {activeTab === 'Vendors' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { name: 'The Grand Estate', role: 'Venue', status: 'Confirmed', rating: 5, email: 'events@grandestate.com', phone: '(212) 555-0100', amount: '$5,000', color: 'from-amber-400/20 to-orange-400/10' },
              { name: 'Elite Catering Co.', role: 'Caterer', status: 'Deposit Paid', rating: 4, email: 'bookings@elitecatering.com', phone: '(212) 555-0200', amount: '$9,600', color: 'from-emerald-400/20 to-teal-400/10' },
              { name: 'DJ Marcus', role: 'DJ / Entertainment', status: 'Confirmed', rating: 5, email: 'marcus@zyntune.site', phone: '(646) 555-0300', amount: '$1,500', color: 'from-purple-400/20 to-indigo-400/10' },
              { name: 'Bloom Florals', role: 'Floral Designer', status: 'Confirmed', rating: 4, email: 'hello@bloomflorals.com', phone: '(212) 555-0400', amount: '$2,400', color: 'from-pink-400/20 to-rose-400/10' },
              { name: 'Aria Photography', role: 'Photographer', status: 'Contract Sent', rating: 5, email: 'aria@ariaphoto.com', phone: '(917) 555-0500', amount: '$3,200', color: 'from-blue-400/20 to-cyan-400/10' },
              { name: 'Sweet Layers Bakery', role: 'Cake & Desserts', status: 'Pending', rating: 3, email: 'orders@sweetlayers.com', phone: '(212) 555-0600', amount: '$850', color: 'from-rose-400/20 to-pink-400/10' },
            ].map((vendor) => (
              <div key={vendor.name} className={`p-5 rounded-2xl border border-white/10 bg-gradient-to-br ${vendor.color} backdrop-blur-sm group hover:border-white/20 transition-all`}>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="text-sm font-bold text-white">{vendor.name}</h4>
                    <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-0.5">{vendor.role}</p>
                  </div>
                  <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md border ${
                    vendor.status === 'Confirmed' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' :
                    vendor.status === 'Deposit Paid' ? 'text-blue-400 bg-blue-500/10 border-blue-500/20' :
                    vendor.status === 'Contract Sent' ? 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20' :
                    'text-amber-400 bg-amber-500/10 border-amber-500/20'
                  }`}>{vendor.status}</span>
                </div>
                <div className="flex items-center gap-0.5 mb-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className={`w-3 h-3 ${i < vendor.rating ? 'text-amber-400 fill-amber-400' : 'text-zinc-700'}`} />
                  ))}
                </div>
                <div className="space-y-1.5 mb-4">
                  <div className="flex items-center gap-2 text-zinc-400">
                    <Mail className="w-3 h-3 shrink-0" />
                    <span className="text-[11px] truncate">{vendor.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-zinc-400">
                    <Phone className="w-3 h-3 shrink-0" />
                    <span className="text-[11px]">{vendor.phone}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-white/10">
                  <span className="text-sm font-black text-white">{vendor.amount}</span>
                  <button className="flex items-center gap-1 text-[10px] font-bold text-indigo-400 hover:text-indigo-300 transition-colors">
                    <ExternalLink className="w-3 h-3" /> View Profile
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Zynn AI Vendor Insight */}
          <div className="p-4 border border-purple-500/20 bg-purple-500/5 rounded-xl flex items-start gap-3">
            <LogoIcon className="w-4 h-4 text-purple-400 mt-0.5 shrink-0" />
            <p className="text-xs text-zinc-400">
              <span className="text-purple-300 font-bold">Zynn AI:</span> All critical vendors are confirmed. Sweet Layers Bakery is still pending — they typically respond within 48 hours. Consider a follow-up email if no response by Oct 5.
            </p>
          </div>
        </motion.div>
      )}
    </div>
  );
}
