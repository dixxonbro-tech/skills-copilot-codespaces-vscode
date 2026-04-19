'use client';

import { useState } from 'react';
import { CreditCard, DollarSign, FileText, SplitSquareHorizontal, Plus, ArrowRight, Lock, Loader2, X, Send, Download, Sparkles, Edit3, Check, TrendingUp, AlertCircle, Filter } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { generateStripeInvoice, finalizeAndSendInvoice } from '@/app/actions/stripe';
import { ZynnSidebar, ZynnMessage } from '@/components/shared/ZynnSidebar';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, AreaChart, Area
} from 'recharts';
import { CustomReportsModal } from '@/components/finance/CustomReportsModal';
import { TaxManagementModal } from '@/components/finance/TaxManagementModal';
import { PaymentPlanManagerModal } from '@/components/finance/PaymentPlanManagerModal';

const REVENUE_DATA = [
  { name: 'Jan', revenue: 45000, profit: 12000 },
  { name: 'Feb', revenue: 52000, profit: 15000 },
  { name: 'Mar', revenue: 48000, profit: 11000 },
  { name: 'Apr', revenue: 61000, profit: 19000 },
  { name: 'May', revenue: 55000, profit: 16000 },
  { name: 'Jun', revenue: 67000, profit: 21000 },
];

const MARGIN_DATA = [
  { name: 'Direct Costs', value: 65 },
  { name: 'Overhead', value: 15 },
  { name: 'Net Profit', value: 20 },
];

const COLORS = ['#ef4444', '#f59e0b', '#10b981'];

export default function FinancialsDashboardPage() {
  const [activeTab, setActiveTab] = useState<'overview' | 'events' | 'splits' | 'invoices'>('splits');

  // Mock State for Vendor Split Calculator
  const [totalBudget, setTotalBudget] = useState(45000);
  const [vendors, setVendors] = useState([
    { id: 1, name: 'DJ Services', cost: 2500, locked: false },
    { id: 2, name: 'Catering', cost: 15000, locked: false },
    { id: 3, name: 'Photography', cost: 4500, locked: false },
  ]);

  const totalVendorCost = vendors.reduce((acc, v) => acc + v.cost, 0);
  const companyMargin = totalBudget - totalVendorCost;
  const marginPercentage = ((companyMargin / totalBudget) * 100).toFixed(1);

  // Invoice Generation State
  const [isGeneratingInvoice, setIsGeneratingInvoice] = useState(false);
  const [generatedInvoiceUrl, setGeneratedInvoiceUrl] = useState<string | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [currentInvoiceId, setCurrentInvoiceId] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isZynnOpen, setIsZynnOpen] = useState(false);
  const [zynnInitialMessage, setZynnInitialMessage] = useState<string | undefined>(undefined);

  // New Modal States
  const [showReportsModal, setShowReportsModal] = useState(false);
  const [showTaxModal, setShowTaxModal] = useState(false);
  const [showPaymentPlansModal, setShowPaymentPlansModal] = useState(false);

  const handleGenerateInvoice = async () => {
    setIsGeneratingInvoice(true);
    // Use the vendors as line items, plus company margin
    const items = [
      ...vendors.map(v => ({ description: v.name, amount: v.cost * 100 })), // cents
      { description: 'Event Coordination & Margin', amount: companyMargin * 100 }
    ];

    const res = await generateStripeInvoice({
      clientEmail: 'client@example.com', // mock for now
      clientName: 'Sarah Miller',
      items: items,
    });

    if (res.success) {
      setGeneratedInvoiceUrl(res.hosted_invoice_url || null);
      setCurrentInvoiceId(res.invoiceId || null);
      setShowInvoiceModal(true);
      toast.success('Invoice Draft Created', {
        description: 'You can now review or send the invoice to Sarah Miller.'
      });
    } else {
      console.error(res.error);
    }
    setIsGeneratingInvoice(false);
  };

  const handleZynnAction = (action: ZynnMessage['action']) => {
    if (!action) return;
    
    if (action.type === 'suggest_split' && action.data) {
      const { vendorId, reduction } = action.data;
      setVendors(prev => prev.map(v => 
        v.id === vendorId ? { ...v, cost: v.cost * (1 - reduction) } : v
      ));
    }
  };

  const triggerZynnForInvoice = () => {
    setZynnInitialMessage("I see you're looking at the generated invoice for Sarah Miller. What specific changes would you like to make to the line items or pricing?");
    setIsZynnOpen(true);
    setShowInvoiceModal(false);
  };

  const handleSendInvoice = async () => {
    if (!currentInvoiceId) return;
    setIsSending(true);
    const res = await finalizeAndSendInvoice(currentInvoiceId);
    setIsSending(false);
    
    if (res.success) {
      setShowInvoiceModal(false);
      toast.success('Invoice Sent!', {
        description: 'The invoice has been finalized and emailed to the client.'
      });
    } else {
      toast.error('Failed to send invoice', {
        description: res.error
      });
    }
  };

  const handleDownloadPDF = () => {
    toast.info('Downloading PDF...', {
      description: 'The invoice document is being generated.'
    });
    // In a real app, we would use the invoice_pdf URL from the generated invoice
    if (generatedInvoiceUrl) window.open(generatedInvoiceUrl, '_blank');
  };

  return (
    <div className="flex-1 p-8 h-[calc(100vh-4rem)] overflow-y-auto bg-[#0a0a0a] text-white custom-scrollbar">
      
      {/* Header */}
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-light tracking-tight">Financial Command</h1>
          <p className="text-zinc-400 mt-2">Manage budgets, margins, and invoice processing.</p>
        </div>
        <button 
          onClick={() => { setActiveTab('overview'); toast.info('Add a new transaction from the Company Overview tab'); }}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-indigo-500/20"
        >
          <Plus className="w-4 h-4" /> New Transaction
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-white/10 mb-8 gap-6">
        {[
          { id: 'overview', label: 'Company Overview', icon: DollarSign },
          { id: 'events', label: 'Per-Event Breakdown', icon: SplitSquareHorizontal },
          { id: 'splits', label: 'Vendor Splits Calculator', icon: SplitSquareHorizontal },
          { id: 'invoices', label: 'Invoices & Billing', icon: FileText },
        ].map(tab => (
          <button 
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === tab.id ? 'border-indigo-500 text-white' : 'border-transparent text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <tab.icon className="w-4 h-4" /> {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'splits' && (
        <div className="grid grid-cols-3 gap-8">
          
          {/* Editor Panel */}
          <div className="col-span-2 space-y-6">
            <div className="bg-[#121212] p-6 rounded-2xl border border-white/10">
              <h3 className="text-lg font-medium mb-4">The Miller Wedding - Splits</h3>
              
              <div className="mb-6 pb-6 border-b border-white/10">
                <label className="text-sm text-zinc-400 font-medium block mb-2">Total Event Budget (Charged to Client)</label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                  <input 
                    type="number" 
                    value={totalBudget}
                    onChange={(e) => setTotalBudget(Number(e.target.value))}
                    className="w-full bg-black/40 border border-white/10 rounded-lg pl-10 pr-4 py-3 text-lg font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-zinc-300">Internal Vendor Allocations</h4>
                  <span className="text-xs text-zinc-500 uppercase tracking-wider font-bold">Hidden from Client</span>
                </div>

                {vendors.map((vendor, idx) => (
                  <div key={vendor.id} className="flex items-center gap-4 p-3 bg-white/5 rounded-xl border border-white/5">
                    <div className="w-8 h-8 rounded bg-white/10 flex items-center justify-center shrink-0 text-xs font-medium text-zinc-400">
                      {idx + 1}
                    </div>
                    <input 
                      type="text" 
                      value={vendor.name}
                      onChange={(e) => {
                        const newV = [...vendors];
                        newV[idx].name = e.target.value;
                        setVendors(newV);
                      }}
                      className="flex-1 bg-transparent border-none text-sm focus:outline-none focus:ring-0 px-2"
                    />
                    <div className="relative w-48">
                      <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input 
                        type="number" 
                        value={vendor.cost}
                        onChange={(e) => {
                          const newV = [...vendors];
                          newV[idx].cost = Number(e.target.value);
                          setVendors(newV);
                        }}
                        className="w-full bg-black border border-white/10 rounded-lg pl-9 pr-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                ))}
                <button 
                  onClick={() => setVendors([...vendors, { id: Date.now(), name: 'New Vendor', cost: 0, locked: false }])}
                  className="w-full py-3 border-2 border-dashed border-white/10 rounded-xl text-sm font-medium text-zinc-400 hover:text-white hover:border-white/20 transition-colors flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" /> Add Vendor Allocation
                </button>
              </div>
            </div>
          </div>

          {/* Results Panel */}
          <div className="col-span-1">
            <div className="bg-indigo-600 rounded-2xl p-6 shadow-2xl shadow-indigo-600/20 sticky top-8 text-white relative overflow-hidden">
              {/* Background styling element */}
              <div className="absolute -top-24 -right-24 w-48 h-48 bg-white/10 rounded-full blur-3xl" />
              
              <h3 className="text-indigo-100 font-medium mb-8">Profit Margin Analysis</h3>
              
              <div className="space-y-6 relative z-10">
                <div>
                  <p className="text-indigo-200 text-sm mb-1">Total Client Budget</p>
                  <p className="text-3xl font-mono">${totalBudget.toLocaleString()}</p>
                </div>
                
                <div className="pt-6 border-t border-indigo-500/50">
                  <p className="text-indigo-200 text-sm mb-1">Total Vendor Cost</p>
                  <p className="text-2xl font-mono text-indigo-100">${totalVendorCost.toLocaleString()}</p>
                </div>

                <div className="pt-6 border-t border-indigo-400">
                  <p className="text-white text-sm font-medium mb-1 flex items-center justify-between">
                    Company Profit Margin
                    <span className="text-xs bg-white/20 px-2 py-1 rounded-full">{marginPercentage}%</span>
                  </p>
                  <p className="text-4xl font-bold font-mono tracking-tight">${companyMargin.toLocaleString()}</p>
                </div>
              </div>

              {/* Action */}
              <button 
                onClick={() => { setActiveTab('invoices'); toast.success('Splits locked — navigate to Invoices tab to generate'); }}
                className="w-full mt-8 bg-white text-indigo-600 py-3 rounded-xl text-sm font-bold shadow-lg hover:bg-zinc-100 transition-colors flex items-center justify-center gap-2"
              >
                Lock Splits & Generate Invoice <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>
      )}

      {activeTab === 'invoices' && (
        <div className="max-w-4xl">
          <div className="bg-[#121212] border border-white/10 rounded-2xl overflow-hidden">
            <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5">
              <div>
                <h3 className="font-medium text-lg">Automated Invoicing</h3>
                <p className="text-sm text-zinc-400">Generate real Stripe invoices directly from Event parameters.</p>
              </div>
              <button 
                onClick={handleGenerateInvoice}
                disabled={isGeneratingInvoice}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-70 rounded-lg text-sm font-medium flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all"
              >
                {isGeneratingInvoice ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
                {isGeneratingInvoice ? 'Drafting...' : 'Generate Stripe Invoice'}
              </button>
            </div>
            
            <div className="p-6">
              <div className="space-y-4">
                {[
                  { id: 'INV-2026-001', client: 'Sarah Miller', amount: '$13,500.00', status: 'Paid', date: 'Oct 12, 2026' },
                  { id: 'INV-2026-002', client: 'Vanguard Tech', amount: '$45,000.00', status: 'Pending', date: 'Oct 15, 2026' },
                  { id: 'INV-2026-003', client: 'Horizon Healthcare', amount: '$8,200.00', status: 'Draft', date: 'Oct 18, 2026' },
                ].map(inv => (
                  <div key={inv.id} className="flex items-center justify-between p-4 bg-black/40 border border-white/5 rounded-xl hover:bg-white/5 transition-colors cursor-pointer group">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 text-indigo-400">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-medium text-zinc-200 group-hover:text-indigo-300 transition-colors">{inv.client}</h4>
                        <p className="text-xs text-zinc-500 font-mono">{inv.id} • {inv.date}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-8">
                      <span className="font-mono text-zinc-300">{inv.amount}</span>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium border ${
                        inv.status === 'Paid' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 
                        inv.status === 'Pending' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 
                        'bg-zinc-500/10 text-zinc-400 border-zinc-500/20'
                      }`}>
                        {inv.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          <div className="mt-8 p-6 bg-amber-500/5 border border-amber-500/20 rounded-2xl flex items-start gap-4">
            <Lock className="w-6 h-6 text-amber-500 shrink-0 mt-1" />
            <div>
              <h4 className="text-amber-500 font-medium mb-1">Automated Vendor Payouts</h4>
              <p className="text-sm text-amber-500/70 mb-4">Enterprise Tier Feature. Automatically route funds from client payments directly to vendors upon invoice completion via Stripe Connect.</p>
              <button 
                onClick={() => toast.info('Enterprise tier upgrade available in Settings → Integrations')}
                className="px-4 py-2 bg-amber-500/20 text-amber-500 text-sm font-medium rounded-lg hover:bg-amber-500/30 transition-colors"
              >
                Upgrade to Enterprise
              </button>
            </div>
          </div>
        </div>
      )}
      
      {activeTab === 'overview' && (
        <div className="space-y-8 pb-20">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* YTD Revenue */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#121212] rounded-2xl p-6 border border-white/10 shadow-xl relative overflow-hidden group"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-emerald-500/10 transition-colors" />
              <div className="flex items-start justify-between mb-4 relative z-10">
                <div className="w-12 h-12 bg-emerald-500/20 rounded-xl flex items-center justify-center border border-emerald-500/30">
                  <DollarSign className="w-6 h-6 text-emerald-400" />
                </div>
                <div className="px-3 py-1 bg-emerald-500/20 rounded-full text-xs text-emerald-400 flex items-center gap-1 border border-emerald-500/30">
                  <TrendingUp className="w-3 h-3" />
                  +24.8%
                </div>
              </div>
              <div className="mb-4 relative z-10">
                <p className="text-sm text-zinc-400 mb-1">YTD Gross Revenue</p>
                <p className="text-4xl text-white font-bold tracking-tight">$287,500.00</p>
              </div>
              <div className="flex items-center gap-2 relative z-10">
                <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 w-3/4 rounded-full" />
                </div>
                <span className="text-[10px] text-zinc-500 font-bold uppercase">75% of Goal</span>
              </div>
            </motion.div>

            {/* Projected Pipeline */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-[#121212] rounded-2xl p-6 border border-white/10 shadow-xl relative overflow-hidden group"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-indigo-500/10 transition-colors" />
              <div className="flex items-start justify-between mb-4 relative z-10">
                <div className="w-12 h-12 bg-indigo-500/20 rounded-xl flex items-center justify-center border border-indigo-500/30">
                  <TrendingUp className="w-6 h-6 text-indigo-400" />
                </div>
                <div className="px-3 py-1 bg-indigo-500/20 rounded-full text-xs text-indigo-400 border border-indigo-500/30">
                  Q2 2026
                </div>
              </div>
              <div className="mb-4 relative z-10">
                <p className="text-sm text-zinc-400 mb-1">Projected Pipeline</p>
                <p className="text-4xl text-white font-bold tracking-tight">$425,000.00</p>
              </div>
              <div className="flex items-center gap-2 relative z-10">
                <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-500 w-2/3 rounded-full" />
                </div>
                <span className="text-[10px] text-zinc-500 font-bold uppercase">In Negotiation</span>
              </div>
            </motion.div>

            {/* Outstanding Invoices */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-[#121212] rounded-2xl p-6 border border-white/10 shadow-xl relative overflow-hidden group"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/5 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-red-500/10 transition-colors" />
              <div className="flex items-start justify-between mb-4 relative z-10">
                <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center border border-red-500/30">
                  <AlertCircle className="w-6 h-6 text-red-400" />
                </div>
                <div className="px-3 py-1 bg-red-500/20 rounded-full text-xs text-red-400 border border-red-500/30">
                  3 Overdue
                </div>
              </div>
              <div className="mb-4 relative z-10">
                <p className="text-sm text-zinc-400 mb-1">Outstanding Receivables</p>
                <p className="text-4xl text-white font-bold tracking-tight">$38,200.00</p>
              </div>
              <div className="flex items-center gap-2 relative z-10">
                <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-red-500 w-1/4 rounded-full" />
                </div>
                <span className="text-[10px] text-zinc-500 font-bold uppercase">Critical Follow-up</span>
              </div>
            </motion.div>
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-[#121212] p-6 rounded-2xl border border-white/10 shadow-xl">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-medium text-white">Revenue vs Profit</h3>
                  <p className="text-sm text-zinc-500">Monthly performance analytics for the current fiscal year.</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-indigo-500 rounded-full" />
                    <span className="text-xs text-zinc-400">Revenue</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-emerald-500 rounded-full" />
                    <span className="text-xs text-zinc-400">Profit</span>
                  </div>
                </div>
              </div>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={REVENUE_DATA}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                    <XAxis 
                      dataKey="name" 
                      stroke="#71717a" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false}
                    />
                    <YAxis 
                      stroke="#71717a" 
                      fontSize={12} 
                      tickLine={false} 
                      axisLine={false}
                      tickFormatter={(value) => `$${value/1000}k`}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px' }}
                      itemStyle={{ fontSize: '12px' }}
                    />
                    <Area type="monotone" dataKey="revenue" stroke="#6366f1" fillOpacity={1} fill="url(#colorRevenue)" strokeWidth={2} />
                    <Area type="monotone" dataKey="profit" stroke="#10b981" fillOpacity={1} fill="url(#colorProfit)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-[#121212] p-6 rounded-2xl border border-white/10 shadow-xl">
              <h3 className="text-lg font-medium text-white mb-6">Expense Distribution</h3>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={MARGIN_DATA}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {MARGIN_DATA.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-3 mt-4">
                {MARGIN_DATA.map((item, index) => (
                  <div key={item.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index] }} />
                      <span className="text-sm text-zinc-400">{item.name}</span>
                    </div>
                    <span className="text-sm font-medium text-white">{item.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Actions & Modals Section */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <button 
              onClick={() => setShowReportsModal(true)}
              className="flex flex-col items-center justify-center gap-3 p-6 bg-[#121212] hover:bg-white/5 border border-white/10 rounded-2xl transition-all group"
            >
              <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform">
                <FileText className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium">Financial Reports</span>
            </button>
            <button 
              onClick={() => toast.info("Bank Reconciliation feature coming soon.")}
              className="flex flex-col items-center justify-center gap-3 p-6 bg-[#121212] hover:bg-white/5 border border-white/10 rounded-2xl transition-all group"
            >
              <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
                <Check className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium">Bank Reconciliation</span>
            </button>
            <button 
              onClick={() => setShowTaxModal(true)}
              className="flex flex-col items-center justify-center gap-3 p-6 bg-[#121212] hover:bg-white/5 border border-white/10 rounded-2xl transition-all group"
            >
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400 group-hover:scale-110 transition-transform">
                <DollarSign className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium">Tax Management</span>
            </button>
            <button 
              onClick={() => setShowPaymentPlansModal(true)}
              className="flex flex-col items-center justify-center gap-3 p-6 bg-[#121212] hover:bg-white/5 border border-white/10 rounded-2xl transition-all group"
            >
              <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-400 group-hover:scale-110 transition-transform">
                <CreditCard className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium">Payment Plans</span>
            </button>
          </div>

          {/* Detailed Ledger Section */}
          <div className="bg-[#121212] rounded-2xl border border-white/10 overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-white/5">
              <div>
                <h2 className="text-xl text-white font-medium">Global Transaction Ledger</h2>
                <p className="text-sm text-zinc-500">Real-time stream of all financial activity across your agency.</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <select className="pl-9 pr-4 py-2 bg-black/40 border border-white/10 rounded-lg text-sm text-zinc-300 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all appearance-none cursor-pointer">
                    <option>All Transactions</option>
                    <option>Inbound (Revenue)</option>
                    <option>Outbound (Expenses)</option>
                  </select>
                </div>
                <button 
                  onClick={() => toast.success('Ledger exported as CSV')}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-white text-sm flex items-center gap-2 border border-white/10 transition-colors"
                >
                  <Download className="w-4 h-4" /> Export Ledger
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-white/5">
                  <tr>
                    <th className="px-6 py-4 text-left text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Entity / Event</th>
                    <th className="px-6 py-4 text-left text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Vendor / Recipient</th>
                    <th className="px-6 py-4 text-left text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Category</th>
                    <th className="px-6 py-4 text-left text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Amount</th>
                    <th className="px-6 py-4 text-left text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Status</th>
                    <th className="px-6 py-4 text-right text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {[
                    { event: 'Miller Wedding', vendor: 'Mike Torres DJ', amount: 1800, status: 'paid', category: 'Entertainment', date: '2026-05-12' },
                    { event: 'Johnson Gala', vendor: 'Premier Catering', amount: 8500, status: 'overdue', category: 'Catering', date: '2026-05-15' },
                    { event: 'Chen Anniversary', vendor: 'Elegant Florals', amount: 2400, status: 'pending', category: 'Decor', date: '2026-05-18' },
                    { event: 'Vanguard Conf', vendor: 'Convention Center', amount: 12500, status: 'paid', category: 'Venue', date: '2026-05-20' },
                    { event: 'Sarah Birthday', vendor: 'Bake My Day', amount: 450, status: 'paid', category: 'Food', date: '2026-05-22' },
                  ].map((p, i) => (
                    <tr key={i} className="hover:bg-white/5 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="text-sm text-white font-medium">{p.event}</span>
                          <span className="text-[10px] text-zinc-500 font-mono uppercase">{p.date}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-zinc-300">{p.vendor}</td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-1 bg-white/5 rounded text-[10px] text-zinc-400 font-medium">{p.category}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-sm font-mono font-bold ${p.status === 'overdue' ? 'text-red-400' : 'text-emerald-400'}`}>
                          ${p.amount.toLocaleString()}.00
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border ${
                          p.status === 'paid' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 
                          p.status === 'pending' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 
                          'bg-red-500/10 text-red-400 border-red-500/20'
                        }`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button 
                          onClick={() => toast.info(`Edit transaction for ${p.vendor}`)}
                          className="text-zinc-500 hover:text-white transition-colors"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-6 py-4 bg-white/5 border-t border-white/5 flex items-center justify-between">
              <p className="text-xs text-zinc-500">Showing 5 of 142 transactions</p>
              <div className="flex gap-2">
                <button onClick={() => toast.info('Showing previous page')} className="px-3 py-1 bg-black/40 border border-white/10 rounded text-xs text-zinc-400 hover:text-white transition-colors">Previous</button>
                <button onClick={() => toast.info('Showing next page')} className="px-3 py-1 bg-black/40 border border-white/10 rounded text-xs text-zinc-400 hover:text-white transition-colors">Next</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'events' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            { name: 'The Miller Wedding', budget: 45000, profit: 12500, status: 'Active' },
            { name: 'Johnson Corporate Gala', budget: 120000, profit: 32000, status: 'Lead' },
            { name: 'Chen Anniversary Party', budget: 15000, profit: 4500, status: 'Completed' },
          ].map((event, i) => (
            <div key={i} className="bg-[#121212] p-6 rounded-2xl border border-white/10 hover:border-emerald/30 transition-all cursor-pointer group">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="text-xl font-medium text-white group-hover:text-emerald transition-colors">{event.name}</h3>
                  <span className={`inline-block mt-2 px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-widest ${
                    event.status === 'Active' ? 'bg-emerald/10 text-emerald' : 
                    event.status === 'Lead' ? 'bg-purple/10 text-purple' : 
                    'bg-zinc-800 text-zinc-400'
                  }`}>
                    {event.status}
                  </span>
                </div>
                <ArrowRight className="w-5 h-5 text-zinc-600 group-hover:text-emerald transition-all transform group-hover:translate-x-1" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-white/5 rounded-xl">
                  <p className="text-[10px] text-zinc-500 uppercase font-bold mb-1">Total Budget</p>
                  <p className="text-lg font-mono text-white">${event.budget.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-emerald/5 rounded-xl border border-emerald/10">
                  <p className="text-[10px] text-emerald/50 uppercase font-bold mb-1">Net Margin</p>
                  <p className="text-lg font-mono text-emerald">${event.profit.toLocaleString()}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Invoice Actions Modal */}
      <AnimatePresence>
        {showInvoiceModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#121212] border border-white/10 p-8 rounded-2xl w-full max-w-2xl relative shadow-2xl"
            >
              <button 
                onClick={() => setShowInvoiceModal(false)}
                className="absolute top-4 right-4 text-zinc-500 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="text-center mb-8">
                <div className="w-12 h-12 bg-indigo-500/20 text-indigo-400 rounded-full flex items-center justify-center mx-auto mb-4 border border-indigo-500/30">
                  <Check className="w-6 h-6" />
                </div>
                <h3 className="text-2xl font-bold text-white tracking-tight">Invoice Generated</h3>
                <p className="text-zinc-400 text-sm mt-2">Draft invoice created successfully in Stripe. What would you like to do next?</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={handleSendInvoice}
                  disabled={isSending}
                  className="p-4 border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 rounded-xl text-left transition-colors flex flex-col gap-2 group disabled:opacity-50"
                >
                  <span className="flex items-center gap-2 font-medium text-indigo-400 group-hover:text-indigo-300">
                    {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    Looks Great! Send via Stripe
                  </span>
                  <span className="text-xs text-zinc-400">Finalize and email directly to client</span>
                </button>
                <button 
                  onClick={handleDownloadPDF}
                  className="p-4 border border-white/10 bg-white/5 hover:bg-white/10 rounded-xl text-left transition-colors flex flex-col gap-2 group"
                >
                  <span className="flex items-center gap-2 font-medium text-white">
                    <Download className="w-4 h-4" /> Looks Great! Download PDF
                  </span>
                  <span className="text-xs text-zinc-400">Save PDF to print or email manually</span>
                </button>
                <button 
                  onClick={triggerZynnForInvoice}
                  className="p-4 border border-white/10 bg-white/5 hover:bg-white/10 rounded-xl text-left transition-colors flex flex-col gap-2 group"
                >
                  <span className="flex items-center gap-2 font-medium text-white">
                    <Sparkles className="w-4 h-4 text-amber-400" /> Almost! Describe Changes
                  </span>
                  <span className="text-xs text-zinc-400">Use Zynn AI to adjust items or pricing</span>
                </button>
                <button className="p-4 border border-white/10 bg-white/5 hover:bg-white/10 rounded-xl text-left transition-colors flex flex-col gap-2 group">
                  <span className="flex items-center gap-2 font-medium text-white">
                    <Edit3 className="w-4 h-4" /> Manually Edit
                  </span>
                  <span className="text-xs text-zinc-400">Open in Stripe Dashboard</span>
                </button>
              </div>

              {generatedInvoiceUrl && (
                <div className="mt-8 p-4 bg-black/50 border border-white/5 rounded-xl">
                  <p className="text-sm text-zinc-400 mb-2">Preview Link (Internal Only):</p>
                  <a href={generatedInvoiceUrl} target="_blank" rel="noreferrer" className="text-indigo-400 text-sm hover:underline break-all">
                    {generatedInvoiceUrl}
                  </a>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Financial Modals */}
      {showReportsModal && (
        <CustomReportsModal 
          onClose={() => setShowReportsModal(false)}
          transactions={[]}
          invoices={[]}
        />
      )}
      {showTaxModal && (
        <TaxManagementModal 
          onClose={() => setShowTaxModal(false)}
          transactions={[]}
        />
      )}
      {showPaymentPlansModal && (
        <PaymentPlanManagerModal 
          onClose={() => setShowPaymentPlansModal(false)}
          invoices={[]}
          paymentPlans={[]}
          setPaymentPlans={() => {}}
        />
      )}

      <ZynnSidebar 
        isOpen={isZynnOpen}
        onClose={() => setIsZynnOpen(false)}
        context="financials"
        contextData={{ name: 'The Miller Wedding' }}
        onActionApply={handleZynnAction}
        initialMessage={zynnInitialMessage}
      />

    </div>
  );
}
