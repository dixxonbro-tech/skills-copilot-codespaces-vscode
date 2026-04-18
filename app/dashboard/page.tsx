'use client';

import { motion } from 'framer-motion';
import { Sparkles, Calendar, DollarSign, Users, CheckCircle2, ArrowRight } from 'lucide-react';

const metrics = [
  { label: 'Upcoming Events', value: '12', change: '+2 this week', icon: Calendar, color: 'text-blue-400', bg: 'bg-blue-400/10' },
  { label: 'Total Revenue YTD', value: '$124,500', change: '+14% vs last year', icon: DollarSign, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
  { label: 'Active Vendors', value: '48', change: '3 pending approval', icon: Users, color: 'text-purple-400', bg: 'bg-purple-400/10' },
];

const generatedTasks = [
  { id: 1, title: 'Finalize catering menu for Smith Wedding', due: 'Today', status: 'Pending' },
  { id: 2, title: 'Send invoice to TechCorp for Annual Retreat', due: 'Tomorrow', status: 'Pending' },
  { id: 3, title: 'Confirm AV setup with Vendor #42', due: 'In 2 days', status: 'Completed' },
];

export default function DashboardOverview() {
  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Dashboard Overview</h1>
          <p className="text-zinc-400 mt-1">Here is what's happening with your events today.</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors">
          <Calendar className="w-4 h-4" />
          New Event
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {metrics.map((metric, i) => (
          <motion.div
            key={metric.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="p-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-zinc-400">{metric.label}</p>
                <p className="mt-2 text-3xl font-semibold text-white">{metric.value}</p>
              </div>
              <div className={`p-3 rounded-xl ${metric.bg}`}>
                <metric.icon className={`w-5 h-5 ${metric.color}`} />
              </div>
            </div>
            <p className="mt-4 text-xs font-medium text-zinc-500">{metric.change}</p>
          </motion.div>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Zynn Task Generator Widget */}
        <div className="col-span-1 lg:col-span-2">
          <div className="p-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm h-full">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                </div>
                <h2 className="text-lg font-semibold text-white">Zynn Generated Tasks</h2>
              </div>
              <button className="text-sm text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1">
                View all <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            
            <div className="space-y-4">
              {generatedTasks.map((task) => (
                <div key={task.id} className="group flex items-center justify-between p-4 rounded-xl border border-white/5 bg-black/20 hover:bg-white/5 transition-colors cursor-pointer">
                  <div className="flex items-center gap-4">
                    <button className={`w-5 h-5 rounded-full border flex items-center justify-center ${task.status === 'Completed' ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400' : 'border-zinc-600 group-hover:border-indigo-400'}`}>
                      {task.status === 'Completed' && <CheckCircle2 className="w-3 h-3" />}
                    </button>
                    <div>
                      <p className={`font-medium ${task.status === 'Completed' ? 'text-zinc-500 line-through' : 'text-zinc-200'}`}>
                        {task.title}
                      </p>
                      <p className="text-xs text-zinc-500 mt-1">Due {task.due}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Actions / Recent Activity */}
        <div className="col-span-1">
           <div className="p-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm h-full">
             <h2 className="text-lg font-semibold text-white mb-6">Recent Activity</h2>
             <div className="relative pl-4 space-y-6 before:absolute before:inset-y-0 before:left-[11px] before:w-[2px] before:bg-white/10">
                <div className="relative">
                  <div className="absolute -left-6 w-3 h-3 rounded-full bg-emerald-500 ring-4 ring-[#0a0a0a]" />
                  <p className="text-sm font-medium text-white">Invoice #1024 Paid</p>
                  <p className="text-xs text-zinc-500 mt-1">10 mins ago</p>
                </div>
                <div className="relative">
                  <div className="absolute -left-6 w-3 h-3 rounded-full bg-blue-500 ring-4 ring-[#0a0a0a]" />
                  <p className="text-sm font-medium text-white">New Vendor Proposal</p>
                  <p className="text-xs text-zinc-500 mt-1">2 hours ago</p>
                </div>
                <div className="relative">
                  <div className="absolute -left-6 w-3 h-3 rounded-full bg-purple-500 ring-4 ring-[#0a0a0a]" />
                  <p className="text-sm font-medium text-white">Client Portal Accessed</p>
                  <p className="text-xs text-zinc-500 mt-1">5 hours ago</p>
                </div>
             </div>
           </div>
        </div>

      </div>
    </div>
  );
}
