'use client';

import { useState } from 'react';
import { CreditCard, DollarSign, FileText, SplitSquareHorizontal, Plus, ArrowRight, Lock, Loader2, X, Send, Download, Sparkles, Edit3, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { generateStripeInvoice, finalizeAndSendInvoice } from '@/app/actions/stripe';
import { ZynnSidebar, ZynnMessage } from '@/components/shared/ZynnSidebar';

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
        <button className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-indigo-500/20">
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
              <button className="w-full mt-8 bg-white text-indigo-600 py-3 rounded-xl text-sm font-bold shadow-lg hover:bg-zinc-100 transition-colors flex items-center justify-center gap-2">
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
              <button className="px-4 py-2 bg-amber-500/20 text-amber-500 text-sm font-medium rounded-lg hover:bg-amber-500/30 transition-colors">
                Upgrade to Enterprise
              </button>
            </div>
          </div>
        </div>
      )}
      
      {(activeTab === 'overview' || activeTab === 'events') && (
        <div className="flex flex-col items-center justify-center h-64 text-zinc-500">
          <SplitSquareHorizontal className="w-12 h-12 mb-4 opacity-20" />
          <p>This view is under construction. Please use Vendor Splits or Invoices.</p>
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
