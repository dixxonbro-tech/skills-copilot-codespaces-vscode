'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { FileText, Save, Settings, Lock, FileSignature, Share, Plus, Sparkles, X, Loader2 } from 'lucide-react';
import { ZynnSidebar, ZynnMessage } from '@/components/shared/ZynnSidebar';

export function ContractBuilder() {
  const [eventName, setEventName] = useState('The Miller Wedding');
  const [clientName, setClientName] = useState('Sarah & Michael Miller');
  const [totalBudget, setTotalBudget] = useState('45000');
  const [depositPercent, setDepositPercent] = useState('30');
  const [isSaving, setIsSaving] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  
  const [clauses, setClauses] = useState([
    "Complete day-of coordination and timeline management",
    "Vendor communication and liaison services",
    "Guest flow management and transition coordination",
  ]);

  const [activeTab, setActiveTab] = useState<'build' | 'settings'>('build');
  const [isZynnOpen, setIsZynnOpen] = useState(false);
  
  // Zynn AI integration handler
  const handleZynnAction = (action: ZynnMessage['action']) => {
    if (action?.type === 'insert_clause') {
      setClauses(prev => [...prev, action.text]);
    }
  };

  const removeClause = (index: number) => {
    setClauses(prev => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    setIsSaving(true);
    await new Promise(r => setTimeout(r, 1000));
    setIsSaving(false);
    toast.success('Contract Draft Saved', {
      description: 'Your changes have been synchronized with the cloud.'
    });
  };

  const handleShare = async () => {
    setIsSharing(true);
    await new Promise(r => setTimeout(r, 1500));
    setIsSharing(false);
    toast.success('Client Link Generated', {
      description: 'The secure signing portal link has been copied to your clipboard.'
    });
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden bg-black text-white">
      
      {/* LEFT PANEL: Builder Workspace */}
      <div className="w-1/2 flex flex-col border-r border-white/10 bg-[#0a0a0a]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
              <FileText className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-xl font-medium">Contract Builder</h1>
              <p className="text-sm text-zinc-400">Drafting: {eventName}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Draft
            </button>
            <button 
              onClick={() => setIsZynnOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 rounded-lg text-sm font-medium transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              Ask Zynn
            </button>
            <button 
              onClick={handleShare}
              disabled={isSharing}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-indigo-500/20 disabled:opacity-50"
            >
              {isSharing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Share className="w-4 h-4" />}
              Generate Client Link
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/10 shrink-0 px-6 pt-4 gap-6">
          <button 
            onClick={() => setActiveTab('build')}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'build' ? 'border-indigo-500 text-white' : 'border-transparent text-zinc-500 hover:text-zinc-300'
            }`}
          >
            Document Details
          </button>
          <button 
            onClick={() => setActiveTab('settings')}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'settings' ? 'border-indigo-500 text-white' : 'border-transparent text-zinc-500 hover:text-zinc-300'
            }`}
          >
            Tier Settings
          </button>
        </div>

        {/* Workspace Content */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
          {activeTab === 'build' ? (
            <div className="space-y-6 max-w-xl">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm text-zinc-400 font-medium">Event Name</label>
                  <input 
                    type="text" 
                    value={eventName}
                    onChange={e => setEventName(e.target.value)}
                    className="w-full bg-[#121212] border border-white/10 rounded-lg px-4 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm text-zinc-400 font-medium">Client Name</label>
                  <input 
                    type="text" 
                    value={clientName}
                    onChange={e => setClientName(e.target.value)}
                    className="w-full bg-[#121212] border border-white/10 rounded-lg px-4 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm text-zinc-400 font-medium">Total Budget ($)</label>
                  <input 
                    type="number" 
                    value={totalBudget}
                    onChange={e => setTotalBudget(e.target.value)}
                    className="w-full bg-[#121212] border border-white/10 rounded-lg px-4 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm text-zinc-400 font-medium">Deposit Required (%)</label>
                  <input 
                    type="number" 
                    value={depositPercent}
                    onChange={e => setDepositPercent(e.target.value)}
                    className="w-full bg-[#121212] border border-white/10 rounded-lg px-4 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-white/10">
                <div className="flex items-center justify-between mb-4">
                  <label className="text-sm text-zinc-400 font-medium">Scope of Services (Clauses)</label>
                  <button 
                    onClick={() => setClauses(prev => [...prev, ''])}
                    className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add Clause
                  </button>
                </div>
                
                <div className="space-y-3">
                  {clauses.map((clause, i) => (
                    <div key={i} className="flex gap-2">
                      <div className="w-6 h-6 shrink-0 rounded-full bg-white/5 flex items-center justify-center text-xs text-zinc-500 mt-1">
                        {i + 1}
                      </div>
                      <textarea
                        value={clause}
                        onChange={(e) => {
                          const newClauses = [...clauses];
                          newClauses[i] = e.target.value;
                          setClauses(newClauses);
                        }}
                        className="flex-1 bg-[#121212] border border-white/10 rounded-lg px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 min-h-[60px] resize-y"
                      />
                      <button 
                        onClick={() => removeClause(i)}
                        className="p-2 text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors h-fit"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          ) : (
            <div className="space-y-6 max-w-xl">
              <div className="p-4 rounded-xl border border-white/10 bg-white/5 flex items-start gap-4">
                <Settings className="w-5 h-5 text-indigo-400 shrink-0" />
                <div>
                  <h3 className="font-medium mb-1">Standard Settings</h3>
                  <p className="text-xs text-zinc-400 mb-4">Available on all tiers</p>
                  <label className="flex items-center gap-3 text-sm">
                    <input type="checkbox" defaultChecked className="rounded bg-black border-white/20 text-indigo-500 focus:ring-indigo-500/20" />
                    Require Digital Signature
                  </label>
                </div>
              </div>

              {/* TIER GATED FEATURES */}
              <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 relative overflow-hidden group">
                <div className="absolute top-4 right-4 p-1.5 rounded-md bg-amber-500/20">
                  <Lock className="w-4 h-4 text-amber-500" />
                </div>
                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                  </div>
                  <div>
                    <h3 className="font-medium text-amber-500 mb-1">Custom Branding</h3>
                    <p className="text-xs text-amber-500/70 mb-4">Enterprise Tier Required</p>
                    <label className="flex items-center gap-3 text-sm opacity-50 cursor-not-allowed">
                      <input type="checkbox" disabled className="rounded bg-black border-white/20" />
                      Use Custom Company Logo on Contract
                    </label>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 relative overflow-hidden group">
                <div className="absolute top-4 right-4 p-1.5 rounded-md bg-amber-500/20">
                  <Lock className="w-4 h-4 text-amber-500" />
                </div>
                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center shrink-0">
                    <FileSignature className="w-4 h-4 text-amber-500" />
                  </div>
                  <div>
                    <h3 className="font-medium text-amber-500 mb-1">Multi-Party Routing</h3>
                    <p className="text-xs text-amber-500/70 mb-4">Professional Tier Required</p>
                    <label className="flex items-center gap-3 text-sm opacity-50 cursor-not-allowed">
                      <input type="checkbox" disabled className="rounded bg-black border-white/20" />
                      Require Multiple Client Signatures
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT PANEL: Live Preview */}
      <div className="w-1/2 bg-[#121212] p-8 flex flex-col relative">
        <div className="absolute top-4 right-8 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs text-zinc-400 font-medium tracking-widest uppercase">Live Preview</span>
        </div>
        
        <div className="flex-1 bg-white rounded-xl overflow-hidden shadow-2xl relative">
          {/* Document Preview Header Mock */}
          <div className="h-12 border-b border-black/10 bg-zinc-50 flex items-center px-4">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-red-400" />
              <div className="w-3 h-3 rounded-full bg-amber-400" />
              <div className="w-3 h-3 rounded-full bg-green-400" />
            </div>
            <div className="mx-auto px-4 py-1 bg-white rounded-md text-xs text-zinc-500 font-medium shadow-sm border border-black/5">
              client-portal.zyntune.com/sign
            </div>
          </div>

          {/* Real Preview Content */}
          <div className="p-10 text-black overflow-y-auto h-[calc(100%-3rem)] custom-scrollbar">
            <h1 className="text-3xl font-serif font-bold mb-6 text-zinc-900 border-b-2 border-indigo-600 pb-2 inline-block">Service Agreement</h1>
            
            <div className="grid grid-cols-2 gap-8 mb-8 text-sm">
              <div>
                <p className="text-zinc-500 mb-1 uppercase tracking-wider text-xs font-bold">Client</p>
                <p className="font-medium text-base">{clientName || '...'}</p>
              </div>
              <div>
                <p className="text-zinc-500 mb-1 uppercase tracking-wider text-xs font-bold">Event</p>
                <p className="font-medium text-base">{eventName || '...'}</p>
              </div>
            </div>

            <div className="space-y-6">
              <section>
                <h2 className="text-lg font-bold text-zinc-900 mb-3 flex items-center gap-2">
                  <span className="w-6 h-6 rounded bg-indigo-100 text-indigo-700 flex items-center justify-center text-sm">1</span> 
                  Scope of Services
                </h2>
                <ul className="list-disc ml-6 space-y-2 text-zinc-700">
                  {clauses.filter(c => c.trim() !== '').map((clause, i) => (
                    <li key={i} className="leading-relaxed">{clause}</li>
                  ))}
                  {clauses.filter(c => c.trim() !== '').length === 0 && (
                    <li className="text-zinc-400 italic">No clauses added yet...</li>
                  )}
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-bold text-zinc-900 mb-3 flex items-center gap-2">
                  <span className="w-6 h-6 rounded bg-indigo-100 text-indigo-700 flex items-center justify-center text-sm">2</span> 
                  Investment & Terms
                </h2>
                <div className="bg-zinc-50 p-6 rounded-lg border border-zinc-200">
                  <div className="flex justify-between items-center mb-4 pb-4 border-b border-zinc-200">
                    <span className="text-zinc-600 font-medium">Total Investment</span>
                    <span className="text-xl font-bold text-zinc-900">${Number(totalBudget || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-zinc-600">Deposit Due Today ({depositPercent}%)</span>
                    <span className="font-bold text-indigo-600">${(Number(totalBudget || 0) * (Number(depositPercent || 0) / 100)).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-zinc-600">Remaining Balance</span>
                    <span className="font-medium text-zinc-900">${(Number(totalBudget || 0) * (1 - Number(depositPercent || 0) / 100)).toLocaleString()}</span>
                  </div>
                </div>
              </section>
            </div>
            
            {/* Mock Signature Block */}
            <div className="mt-12 pt-8 border-t border-dashed border-zinc-300">
              <p className="text-sm text-zinc-500 mb-4 uppercase tracking-widest font-bold">Signatures Required</p>
              <div className="w-full h-32 bg-zinc-50 rounded-xl border-2 border-dashed border-zinc-200 flex flex-col items-center justify-center text-zinc-400">
                <FileSignature className="w-8 h-8 mb-2 opacity-50" />
                <span className="text-sm font-medium">Client Signature Pad</span>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Floating Zynn Agent Sidebar */}
      <ZynnSidebar 
        isOpen={isZynnOpen} 
        onClose={() => setIsZynnOpen(false)} 
        context="documents"
        contextData={{ name: eventName }}
        onActionApply={handleZynnAction}
      />
    </div>
  );
}
