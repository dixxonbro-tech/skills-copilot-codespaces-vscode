'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LayoutTemplate, Plus, Search, Shield, FileText, FolderPlus, 
  DollarSign, CheckCircle2, Crown, Sparkles, X, Star, CreditCard, PenTool, Mail, FileSpreadsheet
} from 'lucide-react';
import { useState, useRef, useMemo } from 'react';
import { useAppStore } from '@/lib/store';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useTemplates, type UITemplate } from '@/hooks/useTemplates';

// ── Types ────────────────────────────────────────────────────────────────────

type TemplateCategory = 'Contracts' | 'Invoices' | 'Email Drafts' | 'HR & Staff' | 'All';
type TemplateSource = 'Doc Drafter' | 'Google Docs' | 'Premium';

interface Template {
  id: string;
  name: string;
  category: TemplateCategory;
  source: TemplateSource;
  preview?: string;
  price?: number;
  description?: string;
}

// ── Mock Data ────────────────────────────────────────────────────────────────

const RICH_TEMPLATES: Template[] = [
  { id: '1', name: 'Standard Wedding Contract', category: 'Contracts', source: 'Doc Drafter', preview: 'A comprehensive standard contract with {{Client_Name}} and {{Event_Date}} placeholders.' },
  { id: '2', name: 'Corporate Event Invoice', category: 'Invoices', source: 'Doc Drafter', preview: 'Clean invoice layout auto-filled from budget module.' },
  { id: '3', name: 'Client Onboarding Email', category: 'Email Drafts', source: 'Google Docs', preview: 'Welcome email imported directly from Google Drive.' },
  { id: '4', name: 'Staff Performance Review', category: 'HR & Staff', source: 'Doc Drafter', preview: 'Quarterly review sheet for event staff and coordinators.' },
  
  // Premium Templates
  { id: 'p1', name: 'Elite Mastermind Service Agreement', category: 'Contracts', source: 'Premium', price: 99.00, description: 'Iron-clad legal agreement drafted by industry professionals. Includes custom clauses and full liability coverage tailored to your agency.' },
  { id: 'p2', name: 'High-Ticket Corporate Proposal', category: 'Contracts', source: 'Premium', price: 149.00, description: 'Beautifully designed proposal document meant to close $10k+ corporate events. Fully customized with your branding.' },
  { id: 'p3', name: 'VIP Welcome Guide & Policies', category: 'HR & Staff', source: 'Premium', price: 79.00, description: 'An immersive brand guide for your clients outlining communication policies and expectations.' },
];

// ── Page ─────────────────────────────────────────────────────────────────────

export default function TemplatesGalleryPage() {
  const { addToast } = useAppStore();
  const router = useRouter();
  const importRef = useRef<HTMLInputElement>(null);
  const googleDocRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<TemplateCategory>('All');
  const [activeSource, setActiveSource] = useState<TemplateSource | 'All'>('All');
  const [premiumModalOpen, setPremiumModalOpen] = useState(false);
  const [selectedPremium, setSelectedPremium] = useState<Template | null>(null);
  const [questionnaireStep, setQuestionnaireStep] = useState(1);

  // ── Hook ──────────────────────────────────────────────────────────────────
  const {
    templates: hookTemplates,
    loading,
    usingMockData,
    addTemplate,
    updateTemplate,
    removeTemplate,
    refresh,
  } = useTemplates();

  // Derive local Template[] from hook data, falling back to rich mock data
  const templates = useMemo<Template[]>(() => {
    if (usingMockData) return RICH_TEMPLATES;
    return hookTemplates.map((t): Template => ({
      id: t.id,
      name: t.name,
      category: (t.category as TemplateCategory) || 'Contracts',
      source: (t.isPremium ? 'Premium' : t.source as TemplateSource) || 'Doc Drafter',
      preview: t.description,
      price: t.isPremium ? undefined : undefined,
      description: t.description,
    }));
  }, [hookTemplates, usingMockData]);

  const filteredTemplates = templates.filter(t => {
    const matchesSearch = t.name.toLowerCase().includes(search.toLowerCase());
    const matchesCat = activeCategory === 'All' || t.category === activeCategory;
    const matchesSource = activeSource === 'All' || t.source === activeSource;
    return matchesSearch && matchesCat && matchesSource;
  });

  const handlePurchasePremium = (template: Template) => {
    setSelectedPremium(template);
    setQuestionnaireStep(1);
    setPremiumModalOpen(true);
  };

  const handleEditTemplate = (tpl: Template) => {
    router.push(`/dashboard/templates/editor?template=${tpl.id}`);
  };

  const handleImportGoogleDoc = () => {
    const url = window.prompt('Paste your Google Doc or Google Drive URL:');
    if (!url) return;
    if (!url.includes('docs.google.com') && !url.includes('drive.google.com')) {
      addToast('Invalid Google Docs/Drive URL.', 'error');
      return;
    }
    addToast('📥 Importing from Google Docs… This may take a moment.', 'info');
    setTimeout(() => addToast('✅ Document imported and added to your gallery.', 'success'), 1800);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    addToast(`📂 Importing "${file.name}"…`, 'info');
    setTimeout(() => addToast('✅ File imported and added to your gallery.', 'success'), 1200);
    e.target.value = '';
  };

  const handleQuestionnaireSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPremiumModalOpen(false);
    addToast('🎉 Questionnaire sent! Our drafting staff will email your custom template to you soon.', 'success');
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <LayoutTemplate className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-white">Template Gallery</h1>
          </div>
          <p className="text-zinc-400 mt-2">Manage custom document templates, import from Google Docs, or shop Premium templates.</p>
        </div>
      <input ref={importRef} type="file" accept=".docx,.pdf,.txt" className="hidden" onChange={handleImportFile} />
      <div className="flex items-center gap-3">
          <button onClick={handleImportGoogleDoc} className="flex items-center gap-2 px-4 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-xl text-sm font-medium transition-all border border-white/10 hover:border-white/20">
            <FolderPlus className="w-4 h-4 text-blue-400" />
            Import Google Doc
          </button>
          <button onClick={() => importRef.current?.click()} className="flex items-center gap-2 px-4 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-xl text-sm font-medium transition-all border border-white/10 hover:border-white/20">
            <Plus className="w-4 h-4 text-zinc-400" />
            Upload File
          </button>
          <button onClick={() => router.push('/dashboard/templates/editor?template=blank')} className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/25">
            <Plus className="w-4 h-4" />
            New Blank Template
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-4 justify-between bg-white/[0.02] border border-white/5 p-4 rounded-2xl">
        <div className="flex-1 relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates..."
            className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/50 transition-colors"
          />
        </div>
        
        <div className="flex gap-2 overflow-x-auto hide-scrollbar">
          {(['All', 'Contracts', 'Invoices', 'Email Drafts', 'HR & Staff'] as TemplateCategory[]).map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all border ${
                activeCategory === cat 
                ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300' 
                : 'bg-transparent border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-white/5'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        <AnimatePresence mode="popLayout">
          {filteredTemplates.map((tpl, i) => (
            <motion.div
              key={tpl.id}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: i * 0.05 }}
              className={`relative overflow-hidden rounded-2xl border transition-all group ${
                tpl.source === 'Premium' 
                ? 'bg-gradient-to-br from-[#1a1500] to-[#0a0a0a] border-amber-500/20 hover:border-amber-500/50' 
                : 'bg-white/[0.02] border-white/5 hover:border-white/20'
              }`}
            >
              {tpl.source === 'Premium' && (
                <div className="absolute top-0 right-0 bg-gradient-to-r from-amber-500 to-yellow-400 text-black text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-bl-lg flex items-center gap-1 shadow-lg shadow-amber-500/20">
                  <Crown className="w-3 h-3" /> Premium
                </div>
              )}
              {tpl.source === 'Google Docs' && (
                <div className="absolute top-0 right-0 bg-blue-500/10 border-l border-b border-blue-500/20 text-blue-400 text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-bl-lg flex items-center gap-1">
                  Synced
                </div>
              )}

              <div className="p-6 h-full flex flex-col">
                <div className="flex items-center gap-3 mb-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                    tpl.category === 'Contracts' ? 'bg-emerald-500/10 text-emerald-400' :
                    tpl.category === 'Invoices' ? 'bg-indigo-500/10 text-indigo-400' :
                    tpl.category === 'Email Drafts' ? 'bg-blue-500/10 text-blue-400' :
                    'bg-purple-500/10 text-purple-400'
                  }`}>
                    {tpl.category === 'Contracts' ? <Shield className="w-5 h-5" /> :
                     tpl.category === 'Invoices' ? <DollarSign className="w-5 h-5" /> :
                     tpl.category === 'Email Drafts' ? <Mail className="w-5 h-5" /> :
                     <FileText className="w-5 h-5" />}
                  </div>
                  <div>
                    <h3 className="text-white font-bold tracking-tight line-clamp-1">{tpl.name}</h3>
                    <p className="text-xs text-zinc-500 font-medium">{tpl.category} · {tpl.source}</p>
                  </div>
                </div>

                <div className="flex-1">
                  <p className="text-sm text-zinc-400 leading-relaxed mb-6">
                    {tpl.description || tpl.preview}
                  </p>
                </div>

                <div className="pt-4 border-t border-white/5 flex items-center justify-between mt-auto">
                  {tpl.source === 'Premium' ? (
                    <>
                      <div className="text-xl font-black text-amber-400">${tpl.price}</div>
                      <button 
                        onClick={() => handlePurchasePremium(tpl)}
                        className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black rounded-lg text-sm font-bold transition-colors shadow-lg shadow-amber-500/20"
                      >
                        Purchase
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => handleEditTemplate(tpl)}
                      className="w-full py-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 rounded-lg text-sm font-bold transition-colors border border-indigo-500/20 hover:border-indigo-500/40"
                    >
                      ✏️ Edit Template
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Premium Purchase Modal & Questionnaire */}
      <AnimatePresence>
        {premiumModalOpen && selectedPremium && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto"
            onClick={() => setPremiumModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-[#0a0a0a] border border-white/10 rounded-2xl shadow-2xl overflow-hidden"
            >
              {/* Modal Header */}
              <div className="relative h-32 bg-gradient-to-br from-amber-500/20 to-indigo-900/40 p-6 flex items-end border-b border-white/5">
                <button 
                  onClick={() => setPremiumModalOpen(false)}
                  className="absolute top-4 right-4 p-2 bg-black/40 hover:bg-black/60 text-white rounded-full transition-colors backdrop-blur-sm"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-lg shadow-amber-500/20">
                    <Crown className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-2xl font-bold text-white">{selectedPremium.name}</h2>
                      <span className="bg-amber-500 text-black text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded">Premium</span>
                    </div>
                    <p className="text-amber-200/60 font-medium mt-1">Custom drafting & brand alignment service</p>
                  </div>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-8">
                {questionnaireStep === 1 ? (
                  <div className="space-y-6">
                    <div className="bg-white/5 border border-white/10 rounded-xl p-5 flex gap-4">
                      <Sparkles className="w-6 h-6 text-indigo-400 shrink-0" />
                      <div>
                        <h4 className="text-white font-bold mb-1">How Premium Templates Work</h4>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                          For a one-time fee of <strong className="text-amber-400">${selectedPremium.price}</strong>, our expert drafting staff will create a high-quality, legally sound document customized specifically to your brand. Once purchased, you'll complete a brief questionnaire, and our team will deliver the final template directly to your Doc Drafter.
                        </p>
                      </div>
                    </div>

                    <div className="border-t border-white/10 pt-6 flex items-center justify-between">
                      <div className="text-3xl font-black text-white">${selectedPremium.price}<span className="text-sm text-zinc-500 font-medium">.00</span></div>
                      <button 
                        onClick={() => setQuestionnaireStep(2)}
                        className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-sm font-bold transition-all shadow-lg shadow-amber-500/20 flex items-center gap-2"
                      >
                        <CreditCard className="w-4 h-4" /> Begin Purchase
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleQuestionnaireSubmit} className="space-y-6">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-lg font-bold text-white">Customization Questionnaire</h3>
                      <span className="text-xs font-bold text-zinc-500 bg-white/5 px-3 py-1 rounded-full">Step 1 of 1</span>
                    </div>

                    <div className="space-y-5">
                      <div>
                        <label className="block text-sm font-medium text-zinc-300 mb-1.5">Business Name (As it appears on legal docs)</label>
                        <input required type="text" placeholder="e.g. Zyntune Productions LLC" className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-amber-500/50" />
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-zinc-300 mb-1.5">Primary Brand Color (Hex)</label>
                          <input required type="text" placeholder="#000000" className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-amber-500/50" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-zinc-300 mb-1.5">Company Logo</label>
                          <div className="w-full bg-black/40 border border-white/10 border-dashed rounded-xl px-4 py-2.5 text-zinc-500 flex items-center justify-center text-sm cursor-pointer hover:border-amber-500/50 hover:text-amber-400 transition-colors">
                            Upload Logo (PNG/JPG)
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-zinc-300 mb-1.5">Specific Clauses or Requirements</label>
                        <textarea 
                          rows={4} 
                          placeholder="Please mention any specific cancellation policies, retainer amounts, or custom requirements for your business..." 
                          className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-amber-500/50 resize-none" 
                        />
                      </div>
                    </div>

                    <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 flex gap-3 mt-6">
                      <Mail className="w-5 h-5 text-amber-400 shrink-0" />
                      <div className="text-sm text-amber-200/80">
                        Upon submission, your responses will be securely emailed to <strong>prem.doc.create@zyntune.site</strong>. Your card will be charged <strong>${selectedPremium.price}</strong>.
                      </div>
                    </div>

                    <div className="border-t border-white/10 pt-6 flex items-center justify-end gap-3">
                      <button 
                        type="button"
                        onClick={() => setQuestionnaireStep(1)}
                        className="px-5 py-2.5 bg-transparent hover:bg-white/5 text-zinc-300 rounded-xl text-sm font-medium transition-colors"
                      >
                        Back
                      </button>
                      <button 
                        type="submit"
                        className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/25 flex items-center gap-2"
                      >
                        Submit & Pay ${selectedPremium.price}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
