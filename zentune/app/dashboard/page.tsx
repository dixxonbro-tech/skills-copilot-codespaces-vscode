'use client';

import { motion } from 'framer-motion';
import { Sparkles, Calendar, DollarSign, Users, CheckCircle2, ArrowRight, TrendingUp, Activity, Plus } from 'lucide-react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { EventSetupWizard } from '@/components/events/EventSetupWizard';
import { toast } from 'sonner';

const metrics = [
  { label: 'Live Events', value: '03', change: '2 starting soon', icon: Activity, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
  { label: 'Upcoming', value: '12', change: '+2 this week', icon: Calendar, color: 'text-purple-400', bg: 'bg-purple-400/10' },
  { label: 'Revenue YTD', value: '$124,500', change: '+14% vs last year', icon: TrendingUp, color: 'text-white', bg: 'bg-white/10' },
];

const generatedTasks = [
  { id: 1, title: 'Finalize catering menu for Smith Wedding', due: 'Today', status: 'Pending', type: 'High Priority' },
  { id: 2, title: 'Send invoice to TechCorp for Annual Retreat', due: 'Tomorrow', status: 'Pending', type: 'Financial' },
  { id: 3, title: 'Confirm AV setup with Vendor #42', due: 'In 2 days', status: 'Completed', type: 'Coordination' },
];

export default function DashboardOverview() {
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [tasks, setTasks] = useState(generatedTasks);
  const router = useRouter();

  const toggleTask = (id: number) => {
    setTasks(prev => prev.map(t => 
      t.id === id ? { ...t, status: t.status === 'Completed' ? 'Pending' : 'Completed' } : t
    ));
    const task = tasks.find(t => t.id === id);
    if (task?.status === 'Pending') {
      toast.success(`"${task.title}" marked as complete`);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-12 pb-20">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-5xl font-black tracking-tighter text-white leading-none">
            Command Center.
          </h1>
          <p className="text-zinc-500 mt-4 text-lg font-medium max-w-xl">
            Your agency's operational pulse. All systems are performing optimally.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => router.push('/dashboard/team')}
            className="flex items-center gap-3 px-6 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl text-xs font-black uppercase tracking-widest transition-all border border-white/5"
          >
            <Users className="w-4 h-4" />
            Team Activity
          </button>
          <button 
            onClick={() => setIsWizardOpen(true)}
            className="flex items-center gap-3 px-8 py-4 bg-purple-600 hover:bg-purple-500 text-white rounded-2xl text-xs font-black uppercase tracking-widest transition-all shadow-xl shadow-purple-600/20 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            New Event
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {metrics.map((metric, i) => (
          <motion.div
            key={metric.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="p-8 rounded-[2rem] border border-white/5 bg-[#0A0A0A] hover:border-white/10 transition-all group"
          >
            <div className="flex items-start justify-between mb-8">
              <div className={`p-4 rounded-2xl ${metric.bg} group-hover:scale-110 transition-transform`}>
                <metric.icon className={`w-6 h-6 ${metric.color}`} />
              </div>
              <div className="text-right">
                 <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">{metric.label}</p>
                 <p className="text-4xl font-black text-white tracking-tighter mt-1">{metric.value}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-1 flex-1 bg-white/5 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: '70%' }}
                  className="h-full bg-white/20"
                />
              </div>
              <span className="text-[10px] font-black text-zinc-500 uppercase">{metric.change}</span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Zynn Task Generator Widget */}
        <div className="lg:col-span-8">
          <div className="p-10 rounded-[2.5rem] border border-white/5 bg-[#0A0A0A] h-full relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
              <Sparkles className="w-32 h-32 text-purple-600" />
            </div>

            <div className="relative z-10">
              <div className="flex items-center justify-between mb-10">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-purple-600/20 flex items-center justify-center border border-purple-500/20">
                    <Sparkles className="w-6 h-6 text-purple-400" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-white tracking-tight">AI Task Engine</h2>
                    <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest mt-1">Zynn Intelligence Active</p>
                  </div>
                </div>
                <button 
                  onClick={() => router.push('/dashboard/tasks')}
                  className="px-5 py-2 rounded-full border border-white/5 hover:bg-white/5 text-[10px] font-black uppercase tracking-widest text-zinc-400 transition-all"
                >
                  Manage Queue
                </button>
              </div>
              
              <div className="space-y-4">
                {tasks.map((task) => (
                  <div 
                    key={task.id} 
                    onClick={() => router.push('/dashboard/tasks')}
                    className="group flex items-center justify-between p-6 rounded-3xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.05] transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-6">
                      <button 
                        onClick={(e) => { e.stopPropagation(); toggleTask(task.id); }}
                        className={`w-8 h-8 rounded-xl border-2 flex items-center justify-center transition-all ${task.status === 'Completed' ? 'bg-emerald-500 border-emerald-500 text-black shadow-lg shadow-emerald-500/20' : 'border-white/10 group-hover:border-purple-500 group-hover:bg-purple-600/10'}`}
                      >
                        {task.status === 'Completed' && <CheckCircle2 className="w-4 h-4" />}
                      </button>
                      <div>
                        <div className="flex items-center gap-3">
                          <p className={`text-lg font-black tracking-tight ${task.status === 'Completed' ? 'text-zinc-600' : 'text-white'}`}>
                            {task.title}
                          </p>
                          <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${task.type === 'High Priority' ? 'bg-red-500/10 text-red-500' : 'bg-white/10 text-zinc-400'}`}>
                            {task.type}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest mt-1">Due {task.due}</p>
                      </div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-zinc-800 group-hover:text-white transition-colors" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity Feed */}
        <div className="lg:col-span-4">
           <div className="p-10 rounded-[2.5rem] border border-white/5 bg-[#0A0A0A] h-full">
             <h2 className="text-2xl font-black text-white tracking-tight mb-10">Live Stream</h2>
             <div className="relative pl-6 space-y-8 before:absolute before:inset-y-0 before:left-[11px] before:w-[2px] before:bg-white/5">
                <div className="relative">
                  <div className="absolute -left-[18px] w-3 h-3 rounded-full bg-emerald-500 ring-[8px] ring-black shadow-lg shadow-emerald-500/20" />
                  <p className="text-sm font-black text-white tracking-tight">Invoice #1024 Paid</p>
                  <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mt-1">10 mins ago • Client Portal</p>
                </div>
                <div className="relative">
                  <div className="absolute -left-[18px] w-3 h-3 rounded-full bg-blue-500 ring-[8px] ring-black" />
                  <p className="text-sm font-black text-white tracking-tight">New Vendor Proposal</p>
                  <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mt-1">2 hours ago • System</p>
                </div>
                <div className="relative opacity-60">
                  <div className="absolute -left-[18px] w-3 h-3 rounded-full bg-purple-500 ring-[8px] ring-black" />
                  <p className="text-sm font-black text-white tracking-tight">Portal Accessed</p>
                  <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mt-1">5 hours ago • IP: 192.168.1.1</p>
                </div>
             </div>

             <div className="mt-12 p-6 rounded-3xl bg-white/5 border border-white/5">
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-4">Storage Usage</p>
                <div className="flex items-center justify-between text-xs font-black mb-2">
                  <span className="text-white">42.8 GB / 100 GB</span>
                  <span className="text-zinc-500">42%</span>
                </div>
                <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full w-[42%] bg-gradient-to-r from-purple-500 to-indigo-600" />
                </div>
             </div>
           </div>
        </div>

      </div>

      <EventSetupWizard 
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        importedEvents={[{ name: 'New Event', date: new Date().toISOString() }]}
        onComplete={() => {
          setIsWizardOpen(false);
          // Refresh dashboard data
        }}
      />
    </div>
  );
}
