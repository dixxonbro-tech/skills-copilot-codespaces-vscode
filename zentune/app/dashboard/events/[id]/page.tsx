'use client';

import { motion } from 'framer-motion';
import { ArrowLeft, Calendar, Clock, MapPin, DollarSign, ListTodo, Presentation, Link as LinkIcon, Edit3, CheckCircle2, Circle, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { useState, use } from 'react';
import AssignedStaffList from '@/components/events/AssignedStaffList';

const tabs = ['Overview', 'Budget', 'Planning Phase', 'Vendors', 'Analysis'];

export default function EventDetailView({ params }: { params: Promise<{ id: string }> }) {
  // Use React.use() to unwrap the Promise
  const resolvedParams = use(params);
  const eventId = resolvedParams.id;
  const [activeTab, setActiveTab] = useState(tabs[2]); // Default to Planning Phase for demo
  const [expandedPhase, setExpandedPhase] = useState<number | null>(2); // Phase 2 expanded by default

  // Mock Event Phases
  const eventPhases = [
    {
      id: 1, title: 'Pre-booking & Onboarding', status: 'done', progress: 100, date: 'Aug 10',
      tasks: [
        { name: 'Signed Master Service Agreement', done: true },
        { name: 'Initial Deposit Received', done: true },
        { name: 'Client Questionnaire Completed', done: true },
      ]
    },
    {
      id: 2, title: 'Initial Planning & Design', status: 'active', progress: 40, date: 'Current',
      tasks: [
        { name: 'Create initial mood board', done: true },
        { name: 'Draft event timeline', done: false },
        { name: 'Define vendor requirements', done: false },
      ]
    },
    {
      id: 3, title: 'Vendor Procurement', status: 'pending', progress: 0, date: 'Oct 01',
      tasks: [
        { name: 'Book Catering & Bar', done: false },
        { name: 'Secure Entertainment/DJ', done: false },
        { name: 'Confirm Florist & Rentals', done: false },
      ]
    },
    {
      id: 4, title: 'Month-Of Coordination', status: 'pending', progress: 0, date: 'Oct 15',
      tasks: [
        { name: 'Final venue walk-through', done: false },
        { name: 'Vendor timeline distribution', done: false },
        { name: 'Final headcount & floorplan', done: false },
      ]
    },
    {
      id: 5, title: 'Event Day Execution', status: 'pending', progress: 0, date: 'Nov 02',
      tasks: [
        { name: 'On-site coordinator arrival', done: false },
        { name: 'Vendor load-in management', done: false },
        { name: 'Timeline execution', done: false },
      ]
    }
  ];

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
            href={`/dj-booth/${eventId}`}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 rounded-lg text-sm font-medium transition-colors"
          >
            <Presentation className="w-4 h-4" />
            Launch DJ Booth
          </Link>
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
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-4xl mx-auto space-y-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div>
              <h2 className="text-xl font-bold text-white">Event Phase Plan</h2>
              <p className="text-sm text-zinc-400 mt-1">Track the progression of the event lifecycle.</p>
            </div>
            <div className="text-right">
              <span className="text-2xl font-bold text-indigo-400">28%</span>
              <p className="text-xs text-zinc-500 uppercase tracking-wider font-semibold">Total Progress</p>
            </div>
          </div>

          <div className="relative pt-4">
            {/* Vertical timeline line */}
            <div className="absolute top-8 bottom-8 left-6 w-0.5 bg-white/10 z-0 hidden md:block"></div>
            
            <div className="space-y-6 relative z-10">
              {eventPhases.map((phase) => {
                const isExpanded = expandedPhase === phase.id;
                const isActive = phase.status === 'active';
                const isDone = phase.status === 'done';

                return (
                  <div key={phase.id} className="flex flex-col md:flex-row gap-4 md:gap-6 group">
                    {/* Status Indicator */}
                    <div className="hidden md:flex flex-col items-center mt-4">
                      <div className={`w-12 h-12 rounded-full border-4 border-[#0a0a0a] flex items-center justify-center shrink-0 z-10 transition-colors ${
                        isDone ? 'bg-emerald-500/20 text-emerald-400' :
                        isActive ? 'bg-indigo-500/20 text-indigo-400 ring-2 ring-indigo-500/50' :
                        'bg-zinc-900 text-zinc-600'
                      }`}>
                        <span className="text-sm font-bold">{phase.id}</span>
                      </div>
                    </div>

                    {/* Phase Card */}
                    <div className={`flex-1 rounded-2xl border transition-all ${
                      isActive ? 'bg-indigo-500/[0.03] border-indigo-500/30 shadow-lg shadow-indigo-500/5' :
                      isDone ? 'bg-white/[0.02] border-white/10' :
                      'bg-black/20 border-white/5 opacity-70 hover:opacity-100'
                    }`}>
                      <button 
                        onClick={() => setExpandedPhase(isExpanded ? null : phase.id)}
                        className="w-full text-left px-6 py-5 flex items-center justify-between"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-3">
                            <h3 className={`text-lg font-semibold ${isActive ? 'text-indigo-100' : 'text-zinc-200'}`}>
                              {phase.title}
                            </h3>
                            {isDone && <span className="bg-emerald-500/10 text-emerald-400 text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">Complete</span>}
                            {isActive && <span className="bg-indigo-500/20 text-indigo-400 text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider font-bold animate-pulse">In Progress</span>}
                          </div>
                          <p className="text-sm text-zinc-500 flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5" />
                            Target: {phase.date}
                          </p>
                        </div>
                        <div className="flex items-center gap-6">
                          <div className="hidden sm:block text-right">
                            <p className="text-xs font-medium text-zinc-400 mb-1">{phase.progress}% Done</p>
                            <div className="w-24 h-1.5 bg-black/50 rounded-full overflow-hidden">
                              <div className={`h-full rounded-full transition-all duration-1000 ${
                                isDone ? 'bg-emerald-500' : isActive ? 'bg-indigo-500' : 'bg-zinc-700'
                              }`} style={{ width: `${phase.progress}%` }} />
                            </div>
                          </div>
                          <ChevronDown className={`w-5 h-5 text-zinc-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                        </div>
                      </button>

                      {/* Expanded Sub-tasks */}
                      {isExpanded && (
                        <div className="px-6 pb-5 pt-2 border-t border-white/5">
                          <div className="space-y-2">
                            {phase.tasks.map((task, idx) => (
                              <div key={idx} className={`flex items-center gap-3 p-3 rounded-xl border ${
                                task.done ? 'bg-emerald-500/5 border-emerald-500/10' : 'bg-black/40 border-white/5'
                              }`}>
                                <button className={`flex-shrink-0 transition-colors ${
                                  task.done ? 'text-emerald-400' : 'text-zinc-600 hover:text-indigo-400'
                                }`}>
                                  {task.done ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                                </button>
                                <span className={`text-sm ${task.done ? 'text-zinc-400 line-through' : 'text-zinc-200'}`}>
                                  {task.name}
                                </span>
                              </div>
                            ))}
                          </div>
                          
                          {isActive && (
                            <button className="mt-4 text-xs font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors">
                              <ListTodo className="w-3.5 h-3.5" />
                              Add new sub-task to this phase
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>
      )}

      {/* Other tabs would follow the same parsimonious design pattern */}
      {!['Overview', 'Planning Phase'].includes(activeTab) && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center py-20 text-center border border-white/5 rounded-2xl bg-white/[0.02]">
           <h3 className="text-xl font-medium text-white mb-2">{activeTab}</h3>
           <p className="text-zinc-400 max-w-md mx-auto">
             This module is isolated to keep the workspace uncluttered. Details for {activeTab.toLowerCase()} will appear here.
           </p>
        </motion.div>
      )}
    </div>
  );
}
