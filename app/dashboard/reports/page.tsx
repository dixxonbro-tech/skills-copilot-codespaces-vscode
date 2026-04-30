'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion, AnimatePresence } from 'framer-motion';
import { FileBarChart, TrendingUp, TrendingDown, Clock, Users, DollarSign, Star, AlertTriangle, CheckCircle2, Download, Share2, ChevronDown, MessageSquare, Zap, ThumbsUp, ThumbsDown, BarChart3, Target } from 'lucide-react';
import { useState } from 'react';
import { useAppStore } from '@/lib/store';
import { exportElementPDF } from '@/lib/pdf';

// ── Types ────────────────────────────────────────────────────────────────────

interface InsightItem {
  id: string;
  type: 'success' | 'warning' | 'improvement' | 'stat';
  title: string;
  detail: string;
  metric?: string;
  impact: 'high' | 'medium' | 'low';
}

interface VendorScore {
  name: string;
  role: string;
  rating: number;
  onTime: boolean;
  note: string;
}

// ── Mock Data ────────────────────────────────────────────────────────────────

const EVENT_META = {
  name: 'Smith-Johnson Wedding',
  date: 'October 15, 2026',
  venue: 'The Grand Estate, NY',
  guestCount: 127,
  capacity: 150,
  duration: '6 hrs 30 min',
};

const FINANCIAL_SUMMARY = {
  revenue: 45000,
  costs: 31200,
  profit: 13800,
  margin: 30.7,
  budgetVariance: -2.3,
  tipsCollected: 1850,
};

const TIMELINE_STATS = {
  totalCues: 15,
  completedOnTime: 12,
  delayed: 2,
  skipped: 1,
  avgDelay: '8 min',
  longestDelay: '15 min (Cocktail Hour)',
};

const INSIGHTS: InsightItem[] = [
  { id: 'i1', type: 'success',     title: 'Guest satisfaction exceeded target',       detail: 'Post-event survey shows 94% satisfaction rate — 11% above your 3-month average.', metric: '94%',  impact: 'high' },
  { id: 'i2', type: 'success',     title: 'Timeline execution was near-perfect',      detail: '12 of 15 cues completed on time. Only the cocktail hour and cake cutting ran late.', metric: '80%',  impact: 'high' },
  { id: 'i3', type: 'warning',     title: 'Floral vendor arrived 20 minutes late',    detail: 'Bloom Florals delayed the ceremony rehearsal. Consider adding a load-in buffer or sourcing a backup vendor.', metric: '-20 min', impact: 'medium' },
  { id: 'i4', type: 'improvement', title: 'Cocktail hour exceeded allocated time',     detail: 'Cocktail hour ran 15 min over due to late portrait return. Recommend building a 10-min buffer into future ROS templates.', metric: '+15 min', impact: 'medium' },
  { id: 'i5', type: 'stat',        title: 'Profit margin healthy but below target',   detail: 'You hit 30.7% margin — your target was 33%. The variance came from an unplanned lighting upgrade ($1,050).', metric: '30.7%', impact: 'low' },
  { id: 'i6', type: 'improvement', title: 'Music request engagement was strong',       detail: '87% of guests used the music request feature. "Must Play" list had a 100% play rate. Consider promoting this to clients.', metric: '87%',  impact: 'low' },
];

const VENDOR_SCORES: VendorScore[] = [
  { name: 'DJ Marcus',            role: 'Lead DJ',      rating: 5.0, onTime: true,  note: 'Perfect transitions. Handled the delayed cocktail hour seamlessly.' },
  { name: 'Elite Catering NY',    role: 'Catering',     rating: 4.7, onTime: true,  note: 'Excellent food quality. Dessert service started 5 min late.' },
  { name: 'Lumina Pro Audio',     role: 'AV & Lighting',rating: 4.8, onTime: true,  note: 'Spectacular stage lighting. The fog machine was a crowd favorite.' },
  { name: 'Bloom Florals',        role: 'Floral Design',rating: 3.8, onTime: false, note: 'Beautiful arrangements but 20 min late to load-in.' },
  { name: 'Sweet Surrender Bakery', role: 'Cake',       rating: 4.9, onTime: true,  note: 'Stunning 4-tier cake. Guests raved about the flavor.' },
];

// ── Helpers ──────────────────────────────────────────────────────────────────

const insightIcon: Record<InsightItem['type'], React.ElementType> = {
  success: CheckCircle2, warning: AlertTriangle, improvement: Zap, stat: BarChart3,
};
const insightColor: Record<InsightItem['type'], { color: string; bg: string; border: string }> = {
  success:     { color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
  warning:     { color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/20' },
  improvement: { color: 'text-blue-400',    bg: 'bg-blue-500/10',    border: 'border-blue-500/20' },
  stat:        { color: 'text-indigo-400',  bg: 'bg-indigo-500/10',  border: 'border-indigo-500/20' },
};

function StarDisplay({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`w-3 h-3 ${i <= Math.round(rating) ? 'text-amber-400 fill-amber-400' : 'text-zinc-700'}`} />
      ))}
      <span className="ml-1 text-[10px] font-black text-white tabular-nums">{rating.toFixed(1)}</span>
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────

export default function PostEventReportPage() {
  const { addToast } = useAppStore();
  const [showVendors, setShowVendors] = useState(true);
  const [generating, setGenerating]   = useState(false);

  const handleRegenerate = async () => {
    setGenerating(true);
    await new Promise(r => setTimeout(r, 2500));
    setGenerating(false);
    addToast('✨ Zynn AI has refreshed the post-event report with latest data.', 'success');
  };

  const handleExport = () => {
    exportElementPDF('post-event-report', `Post-Event Report — ${EVENT_META.name}`);
    addToast('📄 Report PDF opened for print/save.', 'info');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8" id="post-event-report">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
            <FileBarChart className="w-8 h-8 text-purple-400" />
            Post-Event Report
          </h1>
          <p className="text-zinc-400 mt-1">{EVENT_META.name} · {EVENT_META.date} · {EVENT_META.venue}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleRegenerate} disabled={generating}
            className="flex items-center gap-2 px-4 py-2 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 text-purple-400 rounded-xl text-sm font-bold transition-all disabled:opacity-50">
            {generating ? <><span className="animate-spin">⏳</span> Generating…</> : <><LogoIcon className="w-4 h-4" /> Regenerate</>}
          </button>
          <button onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl text-sm font-bold transition-all">
            <Download className="w-4 h-4" /> Export PDF
          </button>
          <button onClick={() => addToast('Report shared with client.', 'info')}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20">
            <Share2 className="w-4 h-4" /> Share
          </button>
        </div>
      </div>

      {/* Generated by Zynn banner */}
      <div className="flex items-center gap-3 p-4 bg-purple-500/5 border border-purple-500/20 rounded-2xl">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shrink-0 shadow-lg shadow-purple-500/20">
          <LogoIcon className="w-4 h-4 text-white" />
        </div>
        <div>
          <p className="text-sm font-bold text-white">AI-Generated Report by Zynn</p>
          <p className="text-[10px] text-zinc-500">Analyzed {TIMELINE_STATS.totalCues} cues, {EVENT_META.guestCount} guests, and {VENDOR_SCORES.length} vendor performances to generate this summary.</p>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Revenue',      value: `$${FINANCIAL_SUMMARY.revenue.toLocaleString()}`, icon: DollarSign, color: 'text-emerald-400', delta: null },
          { label: 'Net Profit',   value: `$${FINANCIAL_SUMMARY.profit.toLocaleString()}`,  icon: TrendingUp, color: 'text-emerald-400', delta: `${FINANCIAL_SUMMARY.margin}% margin` },
          { label: 'Guests',       value: EVENT_META.guestCount,                              icon: Users,      color: 'text-indigo-400', delta: `${Math.round((EVENT_META.guestCount / EVENT_META.capacity) * 100)}% capacity` },
          { label: 'On-Time Rate', value: `${Math.round((TIMELINE_STATS.completedOnTime / TIMELINE_STATS.totalCues) * 100)}%`, icon: Clock, color: 'text-amber-400', delta: `${TIMELINE_STATS.delayed} delayed` },
        ].map((kpi, i) => (
          <motion.div key={kpi.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
            className="p-5 rounded-2xl border border-white/10 bg-white/5">
            <div className="flex items-center justify-between mb-2">
              <kpi.icon className={`w-4 h-4 ${kpi.color}`} />
              <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest">{kpi.label}</p>
            </div>
            <p className={`text-2xl font-black ${kpi.color}`}>{kpi.value}</p>
            {kpi.delta && <p className="text-[10px] text-zinc-500 mt-1">{kpi.delta}</p>}
          </motion.div>
        ))}
      </div>

      {/* Financial Breakdown */}
      <div className="p-6 border border-white/10 rounded-2xl bg-white/5 space-y-4">
        <h3 className="text-sm font-bold text-white uppercase tracking-widest flex items-center gap-2">
          <DollarSign className="w-4 h-4 text-emerald-400" /> Financial Summary
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { label: 'Revenue',    value: `$${FINANCIAL_SUMMARY.revenue.toLocaleString()}`,  color: 'text-emerald-400' },
            { label: 'Costs',      value: `$${FINANCIAL_SUMMARY.costs.toLocaleString()}`,    color: 'text-red-400' },
            { label: 'Profit',     value: `$${FINANCIAL_SUMMARY.profit.toLocaleString()}`,   color: 'text-emerald-400' },
            { label: 'Margin',     value: `${FINANCIAL_SUMMARY.margin}%`,                     color: 'text-indigo-400' },
            { label: 'Tips',       value: `$${FINANCIAL_SUMMARY.tipsCollected.toLocaleString()}`, color: 'text-purple-400' },
          ].map(item => (
            <div key={item.label} className="text-center p-3 bg-black/30 rounded-xl border border-white/5">
              <p className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest mb-1">{item.label}</p>
              <p className={`text-lg font-black ${item.color}`}>{item.value}</p>
            </div>
          ))}
        </div>
        {/* Margin bar */}
        <div>
          <div className="flex justify-between text-[10px] text-zinc-500 mb-1">
            <span>Profit Margin</span>
            <span className={FINANCIAL_SUMMARY.margin >= 33 ? 'text-emerald-400' : 'text-amber-400'}>
              {FINANCIAL_SUMMARY.margin}% {FINANCIAL_SUMMARY.budgetVariance < 0 ? `(${FINANCIAL_SUMMARY.budgetVariance}% vs target)` : '✓ On target'}
            </span>
          </div>
          <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
            <div className={`h-full rounded-full transition-all ${FINANCIAL_SUMMARY.margin >= 33 ? 'bg-emerald-500' : 'bg-amber-500'}`}
              style={{ width: `${FINANCIAL_SUMMARY.margin}%` }} />
          </div>
        </div>
      </div>

      {/* AI Insights */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-white uppercase tracking-widest flex items-center gap-2">
          <LogoIcon className="w-4 h-4 text-purple-400" /> Zynn AI Insights
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {INSIGHTS.map((insight, i) => {
            const Icon = insightIcon[insight.type];
            const ic = insightColor[insight.type];
            return (
              <motion.div key={insight.id}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                className={`p-4 rounded-xl border ${ic.border} ${ic.bg} space-y-2`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <Icon className={`w-4 h-4 ${ic.color} shrink-0`} />
                    <p className="text-sm font-bold text-white">{insight.title}</p>
                  </div>
                  {insight.metric && (
                    <span className={`text-sm font-black ${ic.color} shrink-0`}>{insight.metric}</span>
                  )}
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">{insight.detail}</p>
                <div className="flex items-center gap-2 pt-1">
                  <span className={`text-[8px] font-black uppercase tracking-widest ${ic.color}`}>{insight.impact} impact</span>
                  <div className="flex-1" />
                  <button className="p-1 text-zinc-600 hover:text-emerald-400 transition-colors"><ThumbsUp className="w-3 h-3" /></button>
                  <button className="p-1 text-zinc-600 hover:text-red-400 transition-colors"><ThumbsDown className="w-3 h-3" /></button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Vendor Scorecards */}
      <div className="space-y-4">
        <button onClick={() => setShowVendors(v => !v)}
          className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-widest w-full">
          <Star className="w-4 h-4 text-amber-400" /> Vendor Performance
          <div className="flex-1 h-px bg-white/10 ml-2" />
          <ChevronDown className={`w-4 h-4 text-zinc-500 transition-transform ${showVendors ? 'rotate-180' : ''}`} />
        </button>
        <AnimatePresence>
          {showVendors && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden space-y-2">
              {VENDOR_SCORES.map((v, i) => (
                <motion.div key={v.name}
                  initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                  className="flex items-center justify-between p-4 bg-black/30 rounded-xl border border-white/5 hover:border-white/10 transition-all">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
                      v.onTime ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                    }`}>
                      {v.name[0]}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{v.name}</p>
                      <p className="text-[10px] text-zinc-500">{v.role} · {v.note}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StarDisplay rating={v.rating} />
                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                      v.onTime
                        ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                        : 'text-amber-400 bg-amber-500/10 border-amber-500/20'
                    }`}>
                      {v.onTime ? 'On Time' : 'Late'}
                    </span>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Zynn Recommendation */}
      <div className="p-5 border border-purple-500/20 rounded-2xl bg-gradient-to-br from-purple-500/5 to-indigo-500/5 space-y-3">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-purple-400" />
          <h3 className="text-sm font-bold text-white">Zynn&apos;s Recommendations for Next Event</h3>
        </div>
        <ul className="space-y-2 text-xs text-zinc-400">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
            <span>Add a <span className="text-white font-bold">10-min buffer</span> after photo sessions to prevent cascading timeline delays.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
            <span>Discuss <span className="text-white font-bold">load-in expectations</span> with Bloom Florals before confirming for future events.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
            <span>The music request feature was a hit. <span className="text-white font-bold">Promote it as a premium add-on</span> in your next client proposal.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
            <span>Consider increasing your target margin to <span className="text-white font-bold">35%</span> — your vendor relationships support premium pricing.</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
