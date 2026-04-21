'use client';

import { PieChart, BarChart2, Calendar, Target } from 'lucide-react';

export default function AnalyticsPage() {
  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
          <PieChart className="w-8 h-8 text-pink-400" />
          Insight Analytics
        </h1>
        <p className="text-zinc-400 mt-1">Data-driven performance metrics for your agency.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Conversion Rate', value: '64%', icon: Target, color: 'text-pink-400' },
          { label: 'Monthly Growth', value: '+18.4%', icon: BarChart2, color: 'text-indigo-400' },
          { label: 'Event Frequency', value: '4.2/mo', icon: Calendar, color: 'text-amber-400' },
          { label: 'Customer Satisfaction', value: '4.9/5', icon: Target, color: 'text-emerald-400' },
        ].map((stat, i) => (
          <div key={i} className="p-4 rounded-2xl border border-white/5 bg-white/[0.02] backdrop-blur-sm">
            <div className="flex items-center justify-between mb-2">
              <stat.icon className={`w-4 h-4 ${stat.color}`} />
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Live</span>
            </div>
            <p className="text-xl font-bold text-white">{stat.value}</p>
            <p className="text-xs text-zinc-500 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="h-96 w-full rounded-3xl border border-white/10 bg-black/40 flex items-center justify-center relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
        <div className="text-center z-10">
          <BarChart2 className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">Interactive Analytics Engine</h3>
          <p className="text-zinc-500 text-sm max-w-xs mx-auto">
            Visualizing your event performance and financial growth. 
            Engine activation in progress.
          </p>
        </div>
      </div>
    </div>
  );
}
