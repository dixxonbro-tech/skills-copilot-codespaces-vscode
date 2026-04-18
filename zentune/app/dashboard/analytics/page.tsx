'use client';

import { useState } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend, Area, AreaChart
} from 'recharts';
import { TrendingUp, Users, Calendar, DollarSign, ArrowUpRight, ArrowDownRight } from 'lucide-react';

const revenueData = [
  { name: 'Jan', revenue: 40000, profit: 24000 },
  { name: 'Feb', revenue: 30000, profit: 13980 },
  { name: 'Mar', revenue: 20000, profit: 9800 },
  { name: 'Apr', revenue: 27800, profit: 39080 },
  { name: 'May', revenue: 18900, profit: 4800 },
  { name: 'Jun', revenue: 23900, profit: 3800 },
  { name: 'Jul', revenue: 34900, profit: 4300 },
  { name: 'Aug', revenue: 44900, profit: 14300 },
  { name: 'Sep', revenue: 54900, profit: 34300 },
  { name: 'Oct', revenue: 64900, profit: 44300 },
  { name: 'Nov', revenue: 84900, profit: 54300 },
  { name: 'Dec', revenue: 104900, profit: 74300 },
];

const vendorData = [
  { name: 'DJs', cost: 4000, events: 24 },
  { name: 'Catering', cost: 30000, events: 13 },
  { name: 'Florists', cost: 20000, events: 98 },
  { name: 'Venues', cost: 27800, events: 39 },
  { name: 'Photography', cost: 18900, events: 48 },
];

export default function AnalyticsDashboardPage() {
  const [timeframe, setTimeframe] = useState('1Y');

  return (
    <div className="flex-1 p-8 h-[calc(100vh-4rem)] overflow-y-auto bg-[#0a0a0a] text-white custom-scrollbar">
      
      {/* Header */}
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-light tracking-tight">Analytics & Intelligence</h1>
          <p className="text-zinc-400 mt-2">Track performance, vendor payouts, and revenue growth.</p>
        </div>
        <div className="flex gap-2 p-1 bg-white/5 rounded-lg border border-white/10">
          {['1M', '3M', '6M', '1Y', 'YTD'].map(t => (
            <button
              key={t}
              onClick={() => setTimeframe(t)}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                timeframe === t 
                  ? 'bg-indigo-600 text-white shadow-lg' 
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-6 mb-8">
        {[
          { label: 'Total Revenue', value: '$459,200', change: '+12.5%', isPositive: true, icon: DollarSign },
          { label: 'Active Events', value: '42', change: '+5', isPositive: true, icon: Calendar },
          { label: 'Vendor Payouts', value: '$124,500', change: '-2.4%', isPositive: false, icon: Users },
          { label: 'Avg Profit Margin', value: '42.8%', change: '+4.1%', isPositive: true, icon: TrendingUp },
        ].map((kpi, i) => (
          <div key={i} className="bg-[#121212] p-6 rounded-2xl border border-white/10 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-indigo-500/10 to-transparent rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110" />
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-white/5 rounded-lg border border-white/10">
                <kpi.icon className="w-5 h-5 text-indigo-400" />
              </div>
              <div className={`flex items-center gap-1 text-sm font-medium px-2 py-1 rounded-full ${
                kpi.isPositive ? 'text-emerald-400 bg-emerald-400/10' : 'text-rose-400 bg-rose-400/10'
              }`}>
                {kpi.isPositive ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                {kpi.change}
              </div>
            </div>
            <h3 className="text-zinc-400 text-sm font-medium mb-1">{kpi.label}</h3>
            <p className="text-3xl font-semibold tracking-tight">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Charts Area */}
      <div className="grid grid-cols-3 gap-6 mb-8">
        {/* Main Revenue Chart */}
        <div className="col-span-2 bg-[#121212] p-6 rounded-2xl border border-white/10">
          <div className="mb-6">
            <h3 className="font-medium">Revenue vs Profit</h3>
            <p className="text-xs text-zinc-400">Monthly performance tracking</p>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#818cf8" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#818cf8" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#34d399" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#34d399" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                <XAxis dataKey="name" stroke="#ffffff40" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#ffffff40" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value/1000}k`} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1a1a1a', borderColor: '#ffffff20', borderRadius: '8px' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#818cf8" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" />
                <Area type="monotone" dataKey="profit" stroke="#34d399" strokeWidth={2} fillOpacity={1} fill="url(#colorProfit)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Vendor Costs */}
        <div className="bg-[#121212] p-6 rounded-2xl border border-white/10">
          <div className="mb-6">
            <h3 className="font-medium">Vendor Category Spend</h3>
            <p className="text-xs text-zinc-400">Total payouts by service type</p>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={vendorData} layout="vertical" margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" horizontal={false} />
                <XAxis type="number" stroke="#ffffff40" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value/1000}k`} />
                <YAxis dataKey="name" type="category" stroke="#ffffff80" fontSize={12} tickLine={false} axisLine={false} width={80} />
                <Tooltip 
                  cursor={{fill: '#ffffff05'}}
                  contentStyle={{ backgroundColor: '#1a1a1a', borderColor: '#ffffff20', borderRadius: '8px' }}
                />
                <Bar dataKey="cost" fill="#c084fc" radius={[0, 4, 4, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

    </div>
  );
}
