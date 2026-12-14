'use client';

import { useMemo } from 'react';
import { LogoIcon } from '@/components/ui/LogoIcon';
import { useAnalytics } from '@/hooks/useAnalytics';
import { motion } from 'framer-motion';
import { PieChart, TrendingUp, TrendingDown, DollarSign, Calendar, Users, Star, BarChart3, ArrowUpRight, ArrowDownRight, Target, Award, Clock } from 'lucide-react';

// ── Rich mock data (kept as fallback for unauthenticated / demo mode) ─────────

// Mock data removed

const DEFAULT_EVENT_COLOR = { color: 'bg-zinc-500', bg: 'bg-zinc-500/10', text: 'text-zinc-500' };
const EVENT_TYPE_COLORS: Record<string, { color: string; bg: string; text: string }> = {
  'Wedding': { color: 'bg-indigo-500', bg: 'bg-indigo-500/10', text: 'text-indigo-500' },
  'Corporate': { color: 'bg-blue-500', bg: 'bg-blue-500/10', text: 'text-blue-500' },
  'Concert': { color: 'bg-purple-500', bg: 'bg-purple-500/10', text: 'text-purple-500' },
  'Private Party': { color: 'bg-rose-500', bg: 'bg-rose-500/10', text: 'text-rose-500' },
  'Other': DEFAULT_EVENT_COLOR
};

export default function AnalyticsPage() {
  const { analytics, loading } = useAnalytics();

  // ── Derive chart-ready data from hook or rich mocks ────────────────────────

  const monthlyRevenue = useMemo(() => {
    return analytics.monthlyRevenue.map((m) => ({
      month: m.month,
      revenue: m.revenue,
      events: 0,               // hook doesn't carry per-month event count
      margin: m.expenses > 0 ? Math.round(((m.revenue - m.expenses) / m.revenue) * 100) : 0,
    }));
  }, [analytics.monthlyRevenue]);

  const eventTypeBreakdown = useMemo(() => {
    return analytics.eventTypeBreakdown.map((et) => {
      const style = EVENT_TYPE_COLORS[et.type] ?? DEFAULT_EVENT_COLOR;
      return {
        type: et.type,
        revenue: et.revenue,
        count: et.count,
        margin: 0,              // hook doesn't carry per-type margin
        ...style,
      };
    });
  }, [analytics.eventTypeBreakdown]);

  const topVendors = useMemo(() => {
    return analytics.topVendors.map((v) => ({
      name: v.name,
      spend: 0,                 // hook doesn't carry vendor spend
      events: 0,
      rating: v.rating ?? 0,
      onTime: 0,                // hook doesn't carry on-time %
    }));
  }, [analytics.topVendors]);

  const maxRevenue = useMemo(
    () => Math.max(...monthlyRevenue.map((m) => m.revenue), 1),
    [monthlyRevenue],
  );

  // ── KPI values ─────────────────────────────────────────────────────────────

  const totalRevenue = useMemo(() => {
    return analytics.totalRevenue;
  }, [analytics.totalRevenue]);

  const avgMargin = useMemo(() => {
    return analytics.margin;
  }, [analytics.margin]);

  const totalEvents = useMemo(() => {
    return analytics.eventCount;
  }, [analytics.eventCount]);

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
            <BarChart3 className="w-8 h-8 text-indigo-400" />
            Business Analytics
          </h1>
          <p className="text-zinc-400 mt-1">Year-to-date performance, profitability, and vendor intelligence.</p>
        </div>
        <div className="px-4 py-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-sm font-bold text-indigo-400 shrink-0">
          FY 2026
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Revenue', value: `$${(totalRevenue / 1000).toFixed(0)}K`, change: '+14%', up: true, icon: DollarSign, color: 'emerald' },
          { label: 'Net Margin (Avg)', value: `${avgMargin}%`, change: '+3.2pts', up: true, icon: TrendingUp, color: 'indigo' },
          { label: 'Events Managed', value: String(totalEvents), change: '+8 YoY', up: true, icon: Calendar, color: 'purple' },
          { label: 'Vendor On-Time Rate', value: '96.4%', change: '+1.2%', up: true, icon: Clock, color: 'blue' },
        ].map((kpi, i) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="p-5 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm"
          >
            <div className="flex items-start justify-between mb-3">
              <span className="text-xs font-medium text-zinc-400">{kpi.label}</span>
              <div className={`p-2 rounded-lg bg-${kpi.color}-500/10`}>
                <kpi.icon className={`w-4 h-4 text-${kpi.color}-400`} />
              </div>
            </div>
            <p className="text-2xl font-black text-white">{kpi.value}</p>
            <div className={`flex items-center gap-1 mt-2 text-xs font-bold ${kpi.up ? 'text-emerald-400' : 'text-red-400'}`}>
              {kpi.up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
              {kpi.change} vs last year
            </div>
          </motion.div>
        ))}
      </div>

      {/* Revenue Bar Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-indigo-400" />
            Monthly Revenue
          </h2>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm bg-indigo-500/60" />
              <span className="text-zinc-400">Revenue</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm bg-emerald-500/60" />
              <span className="text-zinc-400">Margin %</span>
            </div>
          </div>
        </div>
        <div className="flex items-end gap-2 h-48">
          {monthlyRevenue.map((m, i) => (
            <motion.div
              key={m.month}
              className="flex-1 flex flex-col items-center gap-1"
              initial={{ opacity: 0, scaleY: 0 }}
              animate={{ opacity: 1, scaleY: 1 }}
              transition={{ delay: 0.3 + i * 0.04, duration: 0.4 }}
              style={{ transformOrigin: 'bottom' }}
            >
              <div className="w-full flex flex-col items-stretch gap-0.5 justify-end" style={{ height: '180px' }}>
                {/* Margin bar */}
                <div
                  className="w-full bg-emerald-500/40 rounded-t-sm"
                  style={{ height: `${(m.margin / 60) * 40}px` }}
                  title={`Margin: ${m.margin}%`}
                />
                {/* Revenue bar */}
                <div
                  className="w-full bg-indigo-500/70 hover:bg-indigo-500 transition-colors rounded-t-sm cursor-pointer"
                  style={{ height: `${(m.revenue / maxRevenue) * 130}px` }}
                  title={`$${(m.revenue / 1000).toFixed(1)}K`}
                />
              </div>
              <span className="text-[9px] text-zinc-500 font-bold">{m.month}</span>
            </motion.div>
          ))}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue by Event Type */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm"
        >
          <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-6">
            <PieChart className="w-5 h-5 text-purple-400" />
            Revenue by Event Type
          </h2>
          <div className="space-y-4">
            {eventTypeBreakdown.map((et, i) => {
              const totalAllRevenue = eventTypeBreakdown.reduce((s, e) => s + e.revenue, 0);
              const pct = Math.round((et.revenue / totalAllRevenue) * 100);
              return (
                <motion.div key={et.type} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 + i * 0.1 }}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full bg-gradient-to-r ${et.color}`} />
                      <span className="text-sm font-medium text-zinc-300">{et.type}</span>
                      <span className="text-[10px] text-zinc-500">({et.count} events)</span>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-bold text-white">${(et.revenue / 1000).toFixed(0)}K</span>
                      <span className={`text-[10px] ml-2 ${et.text}`}>{et.margin}% margin</span>
                    </div>
                  </div>
                  <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ delay: 0.6 + i * 0.1, duration: 0.6 }}
                      className={`h-full bg-gradient-to-r ${et.color} rounded-full`}
                    />
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        {/* Top Vendor Performance */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="p-6 border border-white/10 rounded-2xl bg-white/5 backdrop-blur-sm"
        >
          <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-6">
            <Award className="w-5 h-5 text-amber-400" />
            Top Vendor Performance
          </h2>
          <div className="space-y-3">
            {topVendors.map((vendor, i) => (
              <motion.div
                key={vendor.name}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 + i * 0.08 }}
                className="flex items-center justify-between p-3 bg-black/30 rounded-xl border border-white/5 hover:border-white/10 transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-white/10 flex items-center justify-center text-sm font-black text-white">
                    {i + 1}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{vendor.name}</p>
                    <p className="text-[10px] text-zinc-500">{vendor.events} events • ${(vendor.spend / 1000).toFixed(0)}K spend</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-1 justify-end">
                    <Star className="w-3 h-3 text-amber-400 fill-current" />
                    <span className="text-sm font-bold text-white">{vendor.rating}</span>
                  </div>
                  <p className="text-[10px] text-emerald-400 font-bold">{vendor.onTime}% on-time</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* iQue Weekly Intelligence Report */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="p-8 border border-indigo-500/30 rounded-2xl bg-gradient-to-br from-indigo-500/5 to-purple-500/5 backdrop-blur-md relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none" />
        <div className="flex items-start gap-4 mb-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
            <LogoIcon className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">iQue Weekly Business Intelligence</h2>
            <p className="text-zinc-400 text-sm mt-1">Auto-generated · Week of Apr 21, 2026</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-black/30 rounded-xl border border-white/5">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest">Strong Signal</span>
            </div>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Wedding margin is up <span className="text-emerald-400 font-bold">5.3%</span> this quarter. Primary driver: optimized vendor sourcing with Elite Catering&apos;s new bulk-rate agreement.
            </p>
          </div>
          <div className="p-4 bg-black/30 rounded-xl border border-white/5">
            <div className="flex items-center gap-2 mb-2">
              <Target className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">Action Required</span>
            </div>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Corporate events average <span className="text-amber-400 font-bold">41% margin</span> vs your 45% target. 3 upcoming corporate events with uncapped vendor budgets need review.
            </p>
          </div>
          <div className="p-4 bg-black/30 rounded-xl border border-white/5">
            <div className="flex items-center gap-2 mb-2">
              <Star className="w-4 h-4 text-blue-400" />
              <span className="text-xs font-bold text-blue-400 uppercase tracking-widest">Opportunity</span>
            </div>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Private parties yield <span className="text-blue-400 font-bold">52% margin</span> — your highest category. iQue recommends increasing private event intake by 20% in Q3.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
