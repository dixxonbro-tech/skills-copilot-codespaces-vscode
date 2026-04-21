'use client';

import { PieChart, BarChart2, Calendar, Target, Bot, Sparkles } from 'lucide-react';

export default function AnalyticsPage() {
  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
            <PieChart className="w-8 h-8 text-pink-400" />
            Insight Analytics
          </h1>
          <p className="text-zinc-400 mt-1">Data-driven performance metrics for your agency.</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg text-sm font-bold transition-all border border-white/10">
          Export Report
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Conversion Rate', value: '64.2%', icon: Target, color: 'text-pink-400', trend: '+4.1%' },
          { label: 'Avg Event Profit', value: '$2,840', icon: BarChart2, color: 'text-indigo-400', trend: '+12.5%' },
          { label: 'Lead Velocity', value: '1.2d', icon: Calendar, color: 'text-amber-400', trend: '-0.3d' },
          { label: 'Agency Rating', value: '4.95/5', icon: Sparkles, color: 'text-emerald-400', trend: '+0.1' },
        ].map((stat, i) => (
          <div key={i} className="p-4 rounded-2xl border border-white/5 bg-white/[0.02] backdrop-blur-sm">
            <div className="flex items-center justify-between mb-2">
              <stat.icon className={`w-4 h-4 ${stat.color}`} />
              <span className={`text-[10px] font-bold ${stat.trend.startsWith('+') ? 'text-emerald-400' : 'text-zinc-500'}`}>{stat.trend}</span>
            </div>
            <p className="text-xl font-bold text-white">{stat.value}</p>
            <p className="text-xs text-zinc-500 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Zynn Performance Forecast */}
      <div className="p-6 border border-pink-500/20 rounded-3xl bg-pink-500/5 backdrop-blur-sm relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-6">
          <Bot className="w-8 h-8 text-pink-400 opacity-20 group-hover:opacity-100 transition-opacity" />
        </div>
        <div className="space-y-4 max-w-2xl">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-pink-400" />
            Zynn Performance Forecast
          </h3>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Based on current inquiry velocity and conversion trends, your revenue is projected to hit <span className="text-pink-400 font-bold">$142,000</span> by EOY. 
            I recommend increasing "Wedding" package availability for Q4 to capture the current market spike.
          </p>
          <button className="px-6 py-2 bg-pink-500 hover:bg-pink-400 text-black rounded-lg text-sm font-bold transition-all shadow-lg shadow-pink-500/20">
            View Deep Dive
          </button>
        </div>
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
