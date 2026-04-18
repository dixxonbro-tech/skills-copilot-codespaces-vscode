'use client';

import { motion } from 'framer-motion';
import { ArrowLeft, Calendar, Clock, MapPin, DollarSign, ListTodo, Presentation, Link as LinkIcon, Edit3 } from 'lucide-react';
import Link from 'next/link';
import { useState, use } from 'react';
import AssignedStaffList from '@/components/events/AssignedStaffList';

const tabs = ['Overview', 'Budget', 'Planning Phase', 'Vendors', 'Analysis'];

export default function EventDetailView({ params }: { params: Promise<{ id: string }> }) {
  // Use React.use() to unwrap the Promise
  const resolvedParams = use(params);
  const eventId = resolvedParams.id;
  const [activeTab, setActiveTab] = useState(tabs[0]);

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

      {/* Other tabs would follow the same parsimonious design pattern */}
      {activeTab !== 'Overview' && (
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
