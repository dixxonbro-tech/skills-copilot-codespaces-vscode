'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText, Upload, Shield, DollarSign, Search, Download, Eye, Trash2,
  Plus, X, Filter, CheckCircle2, Image as ImageIcon,
  Star, PenTool, LayoutTemplate, Heart, Briefcase, Music, Send,
  ChevronRight, Clock, AlertTriangle, User, Undo2, FolderOpen,
} from 'lucide-react';
import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useAppStore } from '@/lib/store';
import { useDocuments, type UIDocument } from '@/hooks/useDocuments';
import { useContracts, type UIContract } from '@/hooks/useContracts';
import { exportContractPDF } from '@/lib/pdf';
import {
  BUILT_IN_TEMPLATES, TEMPLATE_CATEGORIES, CATEGORY_META,
  type DocumentTemplate, type TemplateCategory,
} from '@/lib/documentTemplates';

// ── Types ─────────────────────────────────────────────────────────────────────

type ActiveTab = 'docs' | 'templates';
type DocType = 'Contract' | 'Invoice' | 'Proposal' | 'Report' | 'Image' | 'Other';
type DocStatus = 'Draft' | 'Sent' | 'Signed' | 'Archived';
type FolderName = 'All' | 'Contracts' | 'Invoices' | 'Event Briefs' | 'Media';
type ContractStatus = 'draft' | 'sent' | 'viewed' | 'signed' | 'expired';

interface Document {
  id: string; name: string; type: DocType; status: DocStatus;
  event: string; size: string; modifiedAt: string; starred: boolean;
}
interface ContractDoc {
  id: string; title: string; clientName: string; eventName: string;
  status: ContractStatus; sentDate?: string; signedDate?: string;
  amount: number; signerEmail: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function uiDocToDocument(d: UIDocument): Document {
  const typeMap: Record<string, DocType> = {
    contract: 'Contract', invoice: 'Invoice', proposal: 'Proposal',
    event_brief: 'Proposal', media: 'Image', other: 'Other',
  };
  const statusMap: Record<string, DocStatus> = {
    draft: 'Draft', sent: 'Sent', signed: 'Signed', expired: 'Archived', archived: 'Archived',
  };
  return {
    id: d.id, name: d.name, type: typeMap[d.type] ?? 'Other',
    status: statusMap[d.status] ?? 'Draft', event: d.eventId ?? 'All Events',
    size: '',
    modifiedAt: new Date(d.createdAt).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
    starred: d.isStarred,
  };
}

function uiToContract(ui: UIContract): ContractDoc {
  const fmtDate = (iso: string | null | undefined) =>
    iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : undefined;
  return {
    id: ui.id, title: ui.title, clientName: ui.clientName, eventName: '',
    status: ui.status as ContractStatus,
    sentDate: fmtDate(ui.createdAt),
    signedDate: fmtDate(ui.signedAt ?? undefined),
    amount: ui.totalValue, signerEmail: ui.clientEmail,
  };
}

const FOLDER_DEFS: { name: FolderName; icon: React.ElementType; color: string }[] = [
  { name: 'All', icon: FileText, color: 'text-zinc-400' },
  { name: 'Contracts', icon: Shield, color: 'text-emerald-400' },
  { name: 'Invoices', icon: DollarSign, color: 'text-indigo-400' },
  { name: 'Event Briefs', icon: FileText, color: 'text-purple-400' },
  { name: 'Media', icon: ImageIcon, color: 'text-pink-400' },
];

const CONTRACT_STATUS_CONFIG: Record<ContractStatus, { label: string; color: string; bg: string; border: string; icon: React.ElementType }> = {
  draft:   { label: 'Draft',   color: 'text-zinc-400',    bg: 'bg-zinc-500/10',    border: 'border-zinc-500/20',    icon: FileText },
  sent:    { label: 'Sent',    color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/20',   icon: Send },
  viewed:  { label: 'Viewed',  color: 'text-blue-400',    bg: 'bg-blue-500/10',    border: 'border-blue-500/20',    icon: Clock },
  signed:  { label: 'Signed',  color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', icon: CheckCircle2 },
  expired: { label: 'Expired', color: 'text-red-400',     bg: 'bg-red-500/10',     border: 'border-red-500/20',     icon: AlertTriangle },
};

const CATEGORY_ICONS: Record<TemplateCategory, React.ElementType> = {
  Wedding: Heart, Corporate: Briefcase, 'DJ & Music': Music, General: FileText,
};

// ── Signature Pad ─────────────────────────────────────────────────────────────

function SignaturePad({ onSave, onCancel }: { onSave: (dataUrl: string) => void; onCancel: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasContent, setHasContent] = useState(false);

  const getCtx = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    return { canvas, ctx };
  }, []);

  useEffect(() => {
    const result = getCtx();
    if (!result) return;
    const { canvas, ctx } = result;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * 2;
    canvas.height = rect.height * 2;
    ctx.scale(2, 2);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }, [getCtx]);

  const getPos = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    if ('touches' in e) return { x: e.touches[0].clientX - rect.left, y: e.touches[0].clientY - rect.top };
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const result = getCtx();
    if (!result) return;
    const pos = getPos(e);
    result.ctx.beginPath();
    result.ctx.moveTo(pos.x, pos.y);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    if (!isDrawing) return;
    const result = getCtx();
    if (!result) return;
    const pos = getPos(e);
    result.ctx.lineTo(pos.x, pos.y);
    result.ctx.stroke();
    setHasContent(true);
  };

  const stopDraw = () => setIsDrawing(false);

  const clear = () => {
    const result = getCtx();
    if (!result) return;
    result.ctx.clearRect(0, 0, result.canvas.width, result.canvas.height);
    setHasContent(false);
  };

  const save = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasContent) return;
    onSave(canvas.toDataURL('image/png'));
  };

  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
      className="p-6 border border-indigo-500/30 rounded-2xl bg-[#111] space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-indigo-300 uppercase tracking-widest flex items-center gap-2">
          <PenTool className="w-4 h-4" /> Sign Document
        </h3>
        <button onClick={onCancel} className="p-1 hover:bg-white/10 rounded-lg transition-colors text-zinc-500">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="flex items-center gap-2 p-3 bg-black/40 rounded-xl border border-white/5">
        <User className="w-4 h-4 text-zinc-500" />
        <span className="text-xs text-zinc-400">Signing as: <span className="text-white font-bold">Account Owner</span></span>
      </div>
      <div className="relative">
        <canvas
          ref={canvasRef}
          onMouseDown={startDraw} onMouseMove={draw} onMouseUp={stopDraw} onMouseLeave={stopDraw}
          onTouchStart={startDraw} onTouchMove={draw} onTouchEnd={stopDraw}
          className="w-full h-40 bg-black/60 border border-white/10 rounded-xl cursor-crosshair touch-none"
          style={{ touchAction: 'none' }}
        />
        {!hasContent && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <p className="text-zinc-700 text-sm">Draw your signature here</p>
          </div>
        )}
        <div className="absolute bottom-6 left-8 right-8 border-b border-dashed border-zinc-700" />
      </div>
      <p className="text-[10px] text-zinc-600 leading-relaxed">
        By signing above, I agree that this electronic signature is the legal equivalent of my handwritten signature.
      </p>
      <div className="flex justify-between">
        <button onClick={clear} disabled={!hasContent}
          className="flex items-center gap-2 px-4 py-2 text-sm text-zinc-400 border border-white/10 rounded-xl font-medium hover:bg-white/5 disabled:opacity-30 transition-all">
          <Undo2 className="w-3.5 h-3.5" /> Clear
        </button>
        <div className="flex gap-2">
          <button onClick={onCancel}
            className="px-4 py-2 text-sm text-zinc-400 border border-white/10 rounded-xl font-medium hover:bg-white/5 transition-all">
            Cancel
          </button>
          <button onClick={save} disabled={!hasContent}
            className="flex items-center gap-2 px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-emerald-500/20">
            <CheckCircle2 className="w-4 h-4" /> Apply Signature
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// ── New Document Modal ────────────────────────────────────────────────────────

function NewDocumentModal({ onClose }: { onClose: () => void }) {
  const [selectedCategory, setSelectedCategory] = useState<TemplateCategory | null>(null);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const pool = selectedCategory
      ? BUILT_IN_TEMPLATES.filter(t => t.category === selectedCategory)
      : BUILT_IN_TEMPLATES;
    if (!search) return pool;
    return pool.filter(t =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.tags.some(tag => tag.includes(search.toLowerCase()))
    );
  }, [selectedCategory, search]);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[85vh] flex flex-col bg-[#0e0e10] border border-white/10 rounded-3xl overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between p-6 border-b border-white/10 shrink-0">
          <div>
            <h2 className="text-xl font-bold text-white">New Document</h2>
            <p className="text-sm text-zinc-500 mt-0.5">Choose a template or start from scratch</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 text-zinc-500 hover:text-white rounded-xl transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-4 shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search templates…"
              className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50"
            />
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Category sidebar */}
          <div className="w-52 shrink-0 border-r border-white/10 p-4 space-y-1 overflow-y-auto">
            <button
              onClick={() => { window.location.href = '/dashboard/templates/editor?template=blank'; onClose(); }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm font-medium text-zinc-400 hover:bg-white/5 hover:text-white transition-colors"
            >
              <div className="w-7 h-7 rounded-lg bg-zinc-500/10 flex items-center justify-center">
                <Plus className="w-3.5 h-3.5 text-zinc-500" />
              </div>
              Blank Document
            </button>

            <div className="pt-2 pb-1">
              <p className="text-[9px] font-black text-zinc-600 uppercase tracking-widest px-2">Categories</p>
            </div>

            {TEMPLATE_CATEGORIES.map(cat => {
              const meta = CATEGORY_META[cat];
              const Icon = CATEGORY_ICONS[cat];
              const count = BUILT_IN_TEMPLATES.filter(t => t.category === cat).length;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(selectedCategory === cat ? null : cat)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm font-medium transition-all ${
                    selectedCategory === cat
                      ? `${meta.bg} ${meta.border} border ${meta.color}`
                      : 'text-zinc-400 hover:bg-white/5 hover:text-white border border-transparent'
                  }`}
                >
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${meta.bg}`}>
                    <Icon className={`w-3.5 h-3.5 ${meta.color}`} />
                  </div>
                  <span className="flex-1 text-xs">{cat}</span>
                  <span className="text-[10px] font-black text-zinc-600">{count}</span>
                </button>
              );
            })}
          </div>

          {/* Template grid */}
          <div className="flex-1 overflow-y-auto p-6">
            {selectedCategory && !search && (
              <div className="mb-4">
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                  {selectedCategory} — {filtered.length} templates
                </p>
              </div>
            )}
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Search className="w-8 h-8 text-zinc-600 mb-3" />
                <p className="text-zinc-500 text-sm">No templates match your search.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filtered.map((template, i) => (
                  <motion.button
                    key={template.id}
                    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.02 }}
                    onClick={() => { window.location.href = `/dashboard/templates/editor?template=${template.id}`; onClose(); }}
                    className={`group text-left p-4 rounded-2xl border ${template.accentBorder} ${template.accentBg} hover:opacity-90 transition-all`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${template.accentBg} border ${template.accentBorder}`}>
                        <FileText className={`w-4 h-4 ${template.color}`} />
                      </div>
                      <span className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">~{template.estimatedMinutes} min</span>
                    </div>
                    <p className="text-sm font-bold text-white leading-tight mb-1">{template.name}</p>
                    <p className="text-[11px] text-zinc-500 leading-relaxed line-clamp-2">{template.description}</p>
                    <div className="flex items-center gap-1 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className={`text-[10px] font-bold ${template.color}`}>Use Template</span>
                      <ChevronRight className={`w-3 h-3 ${template.color}`} />
                    </div>
                  </motion.button>
                ))}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Upload Modal ──────────────────────────────────────────────────────────────

function UploadModal({ onClose, onUpload }: { onClose: () => void; onUpload: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-md p-6 bg-[#111] border border-white/10 rounded-2xl space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Upload Document</h2>
          <button onClick={onClose} className="p-1 text-zinc-500 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="border-2 border-dashed border-white/15 hover:border-indigo-500/40 rounded-2xl p-8 text-center transition-colors cursor-pointer group">
          <Upload className="w-10 h-10 text-zinc-600 group-hover:text-indigo-400 transition-colors mx-auto mb-3" />
          <p className="text-sm font-bold text-zinc-300">Drag & drop or click to upload</p>
          <p className="text-[10px] text-zinc-600 mt-1">PDF, DOCX, XLSX, PNG, JPG — up to 25 MB</p>
        </div>
        <div className="space-y-3">
          <div>
            <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Document Type</label>
            <select className="w-full mt-1 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/50">
              <option className="bg-zinc-900">Contract</option>
              <option className="bg-zinc-900">Invoice</option>
              <option className="bg-zinc-900">Proposal</option>
              <option className="bg-zinc-900">Report</option>
              <option className="bg-zinc-900">Other</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Assign to Event</label>
            <select className="w-full mt-1 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/50">
              <option className="bg-zinc-900">Smith-Johnson Wedding</option>
              <option className="bg-zinc-900">TechCorp Annual Summit</option>
              <option className="bg-zinc-900">Summer Vibes Festival</option>
            </select>
          </div>
        </div>
        <button
          onClick={onUpload}
          className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/25"
        >
          Upload Document
        </button>
      </motion.div>
    </motion.div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function DocumentsPage() {
  const { addToast, role } = useAppStore();
  const { documents: hookDocs, toggleStar: hookToggleStar, removeDocument } = useDocuments();
  const contractHook = useContracts();

  const [activeTab, setActiveTab] = useState<ActiveTab>('docs');

  // Documents state
  const [search, setSearch] = useState('');
  const [activeFolder, setActiveFolder] = useState<FolderName>('All');
  const [statusFilter, setStatusFilter] = useState<DocStatus | 'all'>('all');
  const [showUpload, setShowUpload] = useState(false);
  const [showNewDoc, setShowNewDoc] = useState(false);

  // Contracts sub-tab
  const [showContracts, setShowContracts] = useState(false);
  const [signingId, setSigningId] = useState<string | null>(null);
  const [contractFilter, setContractFilter] = useState<ContractStatus | 'all'>('all');

  // Templates state
  const [templateCategory, setTemplateCategory] = useState<TemplateCategory | 'All'>('All');
  const [templateSearch, setTemplateSearch] = useState('');
  const [uploadTemplateModal, setUploadTemplateModal] = useState(false);

  // ── Derived ─────────────────────────────────────────────────────────────

  const docs = useMemo(() => hookDocs.map(uiDocToDocument), [hookDocs]);

  const foldersWithCount = useMemo(() => FOLDER_DEFS.map(f => ({
    ...f,
    count: f.name === 'All' ? docs.length
      : f.name === 'Contracts' ? docs.filter(d => d.type === 'Contract').length
      : f.name === 'Invoices' ? docs.filter(d => d.type === 'Invoice').length
      : f.name === 'Event Briefs' ? docs.filter(d => d.type === 'Proposal').length
      : docs.filter(d => d.type === 'Image').length,
  })), [docs]);

  const filteredDocs = docs.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(search.toLowerCase()) || doc.event.toLowerCase().includes(search.toLowerCase());
    const matchesFolder = activeFolder === 'All' || (
      activeFolder === 'Contracts' ? doc.type === 'Contract'
      : activeFolder === 'Invoices' ? doc.type === 'Invoice'
      : activeFolder === 'Event Briefs' ? doc.type === 'Proposal'
      : activeFolder === 'Media' ? doc.type === 'Image'
      : true
    );
    const matchesStatus = statusFilter === 'all' || doc.status === statusFilter;
    return matchesSearch && matchesFolder && matchesStatus;
  });

  const contracts = useMemo(() => contractHook.contracts.map(uiToContract), [contractHook.contracts]);
  const filteredContracts = contracts.filter(c => contractFilter === 'all' || c.status === contractFilter);
  const signedCount = contracts.filter(c => c.status === 'signed').length;
  const pendingCount = contracts.filter(c => c.status === 'sent' || c.status === 'viewed').length;
  const totalValue = contracts.filter(c => c.status === 'signed').reduce((s, c) => s + c.amount, 0);

  const filteredTemplates = useMemo(() => {
    const pool = templateCategory === 'All' ? BUILT_IN_TEMPLATES : BUILT_IN_TEMPLATES.filter(t => t.category === templateCategory);
    if (!templateSearch) return pool;
    return pool.filter(t =>
      t.name.toLowerCase().includes(templateSearch.toLowerCase()) ||
      t.description.toLowerCase().includes(templateSearch.toLowerCase()) ||
      t.tags.some(tag => tag.includes(templateSearch.toLowerCase()))
    );
  }, [templateCategory, templateSearch]);

  const templatesByCategory = useMemo(() => {
    if (templateCategory !== 'All' || templateSearch) return null;
    return TEMPLATE_CATEGORIES.reduce((acc, cat) => {
      acc[cat] = BUILT_IN_TEMPLATES.filter(t => t.category === cat);
      return acc;
    }, {} as Record<TemplateCategory, DocumentTemplate[]>);
  }, [templateCategory, templateSearch]);

  const handleSign = (contractId: string, _dataUrl: string) => {
    contractHook.updateContract(contractId, { status: 'signed' as const, signed_at: new Date().toISOString() });
    setSigningId(null);
    addToast('✅ Contract signed. Audit trail generated.', 'success');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
            <FolderOpen className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Documents</h1>
            <p className="text-zinc-500 text-sm">Contracts, templates & planning docs — all in one place.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === 'docs' && (
            <>
              <button onClick={() => setShowUpload(true)}
                className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-zinc-300 rounded-xl text-sm font-medium border border-white/10 transition-colors">
                <Upload className="w-4 h-4" /> Upload
              </button>
              <button onClick={() => setShowNewDoc(true)}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20">
                <Plus className="w-4 h-4" /> New Document
              </button>
            </>
          )}
          {activeTab === 'templates' && (
            <button onClick={() => setUploadTemplateModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-zinc-300 rounded-xl text-sm font-medium border border-white/10 transition-colors">
              <Upload className="w-4 h-4" /> Upload Template
            </button>
          )}
        </div>
      </div>

      {/* ── Tab Bar ────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-1 p-1 bg-white/[0.04] border border-white/10 rounded-2xl w-fit">
        {([
          { id: 'docs' as ActiveTab, label: 'My Documents', icon: FileText },
          { id: 'templates' as ActiveTab, label: 'Templates', icon: LayoutTemplate },
        ] as const).map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-bold transition-all ${
              activeTab === tab.id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'text-zinc-500 hover:text-zinc-300'
            }`}>
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* MY DOCUMENTS TAB                                               */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <AnimatePresence mode="wait">
        {activeTab === 'docs' && (
          <motion.div key="docs" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">

            {/* Sub-nav: Files vs Contracts */}
            <div className="flex gap-2">
              <button onClick={() => setShowContracts(false)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                  !showContracts ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300' : 'bg-transparent border-white/10 text-zinc-500 hover:text-zinc-300'
                }`}>
                Documents & Files
              </button>
              <button onClick={() => setShowContracts(true)}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                  showContracts ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300' : 'bg-transparent border-white/10 text-zinc-500 hover:text-zinc-300'
                }`}>
                <PenTool className="w-3 h-3" /> Contracts & Signatures
                {pendingCount > 0 && (
                  <span className="w-4 h-4 rounded-full bg-amber-500 text-black text-[9px] font-black flex items-center justify-center">{pendingCount}</span>
                )}
              </button>
            </div>

            {/* ── Documents & Files ──────────────────────────────────── */}
            {!showContracts && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input type="text" value={search} onChange={e => setSearch(e.target.value)}
                      placeholder="Search by name or event…"
                      className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 transition-colors" />
                  </div>
                  <div className="relative">
                    <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as DocStatus | 'all')}
                      className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-300 focus:outline-none focus:border-indigo-500/50 cursor-pointer appearance-none pr-10">
                      <option value="all" className="bg-zinc-900">All Statuses</option>
                      <option value="Draft" className="bg-zinc-900">Draft</option>
                      <option value="Sent" className="bg-zinc-900">Sent</option>
                      <option value="Signed" className="bg-zinc-900">Signed</option>
                      <option value="Archived" className="bg-zinc-900">Archived</option>
                    </select>
                    <Filter className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
                  </div>
                </div>

                {/* Folder tabs */}
                <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
                  {foldersWithCount.map(folder => (
                    <button key={folder.name} onClick={() => setActiveFolder(folder.name)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border whitespace-nowrap transition-all shrink-0 ${
                        activeFolder === folder.name
                          ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300'
                          : 'bg-transparent border-white/10 text-zinc-500 hover:border-white/20 hover:text-zinc-300'
                      }`}>
                      <folder.icon className={`w-3.5 h-3.5 ${activeFolder === folder.name ? 'text-indigo-400' : folder.color}`} />
                      {folder.name}
                      <span className="text-[10px] font-black text-zinc-600 bg-white/5 px-1.5 py-0.5 rounded-md">{folder.count}</span>
                    </button>
                  ))}
                </div>

                {/* Document list */}
                <div className="space-y-2">
                  <AnimatePresence mode="popLayout">
                    {filteredDocs.length === 0 ? (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        className="flex flex-col items-center justify-center py-16 border border-white/5 rounded-2xl bg-white/[0.02]">
                        <FileText className="w-8 h-8 text-zinc-600 mb-3" />
                        <p className="text-zinc-500 text-sm">No documents match your filters.</p>
                        <button onClick={() => setShowNewDoc(true)} className="mt-4 text-indigo-400 text-xs font-bold hover:text-indigo-300 flex items-center gap-1">
                          <Plus className="w-3 h-3" /> Create your first document
                        </button>
                      </motion.div>
                    ) : filteredDocs.map((doc, i) => {
                      const typeColorMap: Record<DocType, string> = {
                        Contract: 'bg-emerald-500/10', Invoice: 'bg-indigo-500/10', Report: 'bg-amber-500/10',
                        Proposal: 'bg-purple-500/10', Image: 'bg-pink-500/10', Other: 'bg-zinc-500/10',
                      };
                      const typeIconColorMap: Record<DocType, string> = {
                        Contract: 'text-emerald-400', Invoice: 'text-indigo-400', Report: 'text-amber-400',
                        Proposal: 'text-purple-400', Image: 'text-pink-400', Other: 'text-zinc-400',
                      };
                      return (
                        <motion.div key={doc.id} layout
                          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20, scale: 0.95 }}
                          transition={{ delay: i * 0.03 }}
                          className="p-4 bg-black/40 rounded-xl border border-white/5 flex items-center justify-between group hover:border-white/10 transition-all">
                          <div className="flex items-center gap-4 min-w-0 flex-1">
                            <button onClick={() => hookToggleStar(doc.id)} className="shrink-0">
                              <Star className={`w-4 h-4 transition-colors ${doc.starred ? 'text-amber-400 fill-amber-400' : 'text-zinc-700 hover:text-zinc-500'}`} />
                            </button>
                            <div className={`p-2 rounded-lg shrink-0 ${typeColorMap[doc.type]}`}>
                              <FileText className={`w-4 h-4 ${typeIconColorMap[doc.type]}`} />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-white truncate">{doc.name}</p>
                              <p className="text-[10px] text-zinc-500">{doc.event} · {doc.modifiedAt}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0 ml-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                              doc.status === 'Signed' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                              : doc.status === 'Sent' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                              : doc.status === 'Draft' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                              : 'bg-zinc-500/10 text-zinc-500 border-zinc-500/20'
                            }`}>{doc.status}</span>
                            <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              {doc.status === 'Draft' && role !== 'Client' && (
                                <button onClick={() => addToast(`✨ iQue is drafting "${doc.name}"…`, 'info')}
                                  className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold flex items-center gap-1">
                                  <LogoIcon className="w-3 h-3" /> Draft with iQue
                                </button>
                              )}
                              {(doc.status === 'Draft' || doc.status === 'Sent') && role !== 'Client' && (
                                <button onClick={() => addToast(`📝 Signature request sent for "${doc.name}".`, 'success')}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold flex items-center gap-1">
                                  <PenTool className="w-3 h-3" /> Request Sig
                                </button>
                              )}
                              <button className="p-1.5 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-lg transition-colors"><Eye className="w-3.5 h-3.5" /></button>
                              <button className="p-1.5 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-lg transition-colors"><Download className="w-3.5 h-3.5" /></button>
                              {role !== 'Client' && (
                                <button onClick={() => { removeDocument(doc.id); addToast(`"${doc.name}" deleted.`, 'info'); }}
                                  className="p-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>

                <div className="flex items-center justify-between px-1">
                  <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">
                    {filteredDocs.length} doc{filteredDocs.length !== 1 ? 's' : ''} · {filteredDocs.filter(d => d.starred).length} starred
                  </p>
                  <div className="flex items-center gap-2">
                    <LogoIcon className="w-3 h-3 text-indigo-400" />
                    <p className="text-[10px] text-zinc-500">iQue can auto-generate contracts from event data</p>
                  </div>
                </div>
              </div>
            )}

            {/* ── Contracts & Signatures ─────────────────────────────── */}
            {showContracts && (
              <div className="space-y-5">
                {/* KPI strip */}
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: 'Signed', value: signedCount, color: 'text-emerald-400' },
                    { label: 'Awaiting', value: pendingCount, color: 'text-amber-400' },
                    { label: 'Contract Value', value: `$${totalValue.toLocaleString()}`, color: 'text-indigo-400' },
                  ].map((kpi, i) => (
                    <motion.div key={kpi.label}
                      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                      className="p-5 rounded-2xl border border-white/10 bg-white/5 text-center">
                      <p className={`text-2xl font-black ${kpi.color}`}>{kpi.value}</p>
                      <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">{kpi.label}</p>
                    </motion.div>
                  ))}
                </div>

                {pendingCount > 0 && (
                  <div className="flex items-start gap-3 p-4 bg-indigo-500/5 border border-indigo-500/20 rounded-2xl">
                    <LogoIcon className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
                    <p className="text-xs text-zinc-400">
                      <span className="text-indigo-400 font-bold">iQue:</span>{' '}
                      {pendingCount} contract{pendingCount > 1 ? 's are' : ' is'} awaiting signature.
                      iQue will auto-send a reminder 48 hours before expiration.
                    </p>
                  </div>
                )}

                <div className="flex items-center gap-2 flex-wrap">
                  {(['all', 'draft', 'sent', 'viewed', 'signed', 'expired'] as const).map(s => (
                    <button key={s} onClick={() => setContractFilter(s)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all border ${
                        contractFilter === s ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30' : 'bg-white/5 text-zinc-500 border-transparent hover:border-white/10'
                      }`}>{s}</button>
                  ))}
                  <button onClick={() => addToast('New contract draft opened.', 'info')}
                    className="ml-auto flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all">
                    <Plus className="w-3 h-3" /> New Contract
                  </button>
                </div>

                <div className="space-y-3">
                  {filteredContracts.map((contract, ci) => {
                    const sc = CONTRACT_STATUS_CONFIG[contract.status];
                    const StatusIcon = sc.icon;
                    const isSigning = signingId === contract.id;
                    return (
                      <motion.div key={contract.id}
                        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: ci * 0.04 }}
                        className="border border-white/10 rounded-2xl bg-white/5 overflow-hidden">
                        <div className="flex items-center justify-between p-5">
                          <div className="flex items-center gap-4 min-w-0">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${sc.bg} border ${sc.border}`}>
                              <StatusIcon className={`w-4 h-4 ${sc.color}`} />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-white truncate">{contract.title}</p>
                              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                <span className="text-[10px] text-zinc-500">{contract.clientName}</span>
                                <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md border ${sc.color} ${sc.bg} ${sc.border}`}>{sc.label}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <div className="text-right hidden sm:block">
                              <p className="text-sm font-black text-white">${contract.amount.toLocaleString()}</p>
                              <p className="text-[10px] text-zinc-500">
                                {contract.signedDate ? `Signed ${contract.signedDate}` : contract.sentDate ? `Sent ${contract.sentDate}` : 'Not sent'}
                              </p>
                            </div>
                            <div className="flex gap-1">
                              {contract.status === 'draft' && (
                                <button
                                  onClick={() => { contractHook.updateContract(contract.id, { status: 'sent' as const }); addToast('📧 Contract sent for signature.', 'info'); }}
                                  className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold">
                                  <Send className="w-3 h-3" /> Send
                                </button>
                              )}
                              {(contract.status === 'sent' || contract.status === 'viewed') && (
                                <button
                                  onClick={() => setSigningId(isSigning ? null : contract.id)}
                                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold">
                                  <PenTool className="w-3 h-3" /> Sign
                                </button>
                              )}
                              {contract.status === 'signed' && (
                                <button
                                  onClick={() => { exportContractPDF({ title: contract.title, clientName: contract.clientName, eventName: contract.eventName, status: contract.status, amount: contract.amount, signedDate: contract.signedDate, sentDate: contract.sentDate }); addToast('Generating PDF…', 'info'); }}
                                  className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 rounded-lg text-[10px] font-bold">
                                  <Download className="w-3 h-3" /> PDF
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                        <AnimatePresence>
                          {isSigning && (
                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                              className="overflow-hidden px-5 pb-5">
                              <SignaturePad onSave={(dataUrl) => handleSign(contract.id, dataUrl)} onCancel={() => setSigningId(null)} />
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                  {filteredContracts.length === 0 && (
                    <div className="py-12 text-center border border-white/5 rounded-2xl">
                      <PenTool className="w-6 h-6 text-zinc-600 mx-auto mb-2" />
                      <p className="text-zinc-500 text-sm">No contracts match this filter.</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* ═══════════════════════════════════════════════════════════════ */}
        {/* TEMPLATES TAB                                                  */}
        {/* ═══════════════════════════════════════════════════════════════ */}
        {activeTab === 'templates' && (
          <motion.div key="templates" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">

            {/* Search + Category filter */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input type="text" value={templateSearch} onChange={e => setTemplateSearch(e.target.value)}
                  placeholder="Search templates…"
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50" />
              </div>
              <div className="flex gap-2 overflow-x-auto pb-0.5" style={{ scrollbarWidth: 'none' }}>
                {(['All', ...TEMPLATE_CATEGORIES] as const).map(cat => {
                  const meta = cat === 'All' ? null : CATEGORY_META[cat];
                  const Icon = cat === 'All' ? LayoutTemplate : CATEGORY_ICONS[cat];
                  return (
                    <button key={cat} onClick={() => setTemplateCategory(cat)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border whitespace-nowrap transition-all shrink-0 ${
                        templateCategory === cat
                          ? (meta ? `${meta.bg} ${meta.border} ${meta.color}` : 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300')
                          : 'bg-transparent border-white/10 text-zinc-500 hover:text-zinc-300'
                      }`}>
                      <Icon className="w-3.5 h-3.5" />
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grouped by category (default view) */}
            {templatesByCategory && !templateSearch ? (
              <div className="space-y-10">
                {TEMPLATE_CATEGORIES.map(cat => {
                  const meta = CATEGORY_META[cat];
                  const Icon = CATEGORY_ICONS[cat];
                  const catTemplates = templatesByCategory[cat];
                  return (
                    <div key={cat}>
                      <div className={`flex items-center gap-3 mb-4 p-4 rounded-2xl ${meta.bg} border ${meta.border}`}>
                        <div className={`w-9 h-9 rounded-xl ${meta.bg} border ${meta.border} flex items-center justify-center`}>
                          <Icon className={`w-5 h-5 ${meta.color}`} />
                        </div>
                        <div>
                          <p className={`font-black text-sm ${meta.color}`}>{cat}</p>
                          <p className="text-[11px] text-zinc-500">{meta.description}</p>
                        </div>
                        <span className="ml-auto text-[10px] font-black text-zinc-600">{catTemplates.length} templates</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {catTemplates.map((template, i) => (
                          <motion.div key={template.id}
                            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                            className={`group p-4 rounded-2xl border ${template.accentBorder} bg-white/[0.03] hover:bg-white/[0.06] transition-all cursor-pointer`}
                            onClick={() => setShowNewDoc(true)}>
                            <div className="flex items-start justify-between mb-3">
                              <div className={`w-9 h-9 rounded-xl ${template.accentBg} border ${template.accentBorder} flex items-center justify-center`}>
                                <FileText className={`w-4 h-4 ${template.color}`} />
                              </div>
                              <span className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">~{template.estimatedMinutes} min</span>
                            </div>
                            <p className="text-sm font-bold text-white mb-1">{template.name}</p>
                            <p className="text-[11px] text-zinc-500 leading-relaxed line-clamp-2 mb-3">{template.description}</p>
                            <div className="flex items-center justify-between pt-2 border-t border-white/5">
                              <span className={`flex items-center gap-1.5 text-[10px] font-bold ${template.color} opacity-0 group-hover:opacity-100 transition-opacity`}>
                                Use Template <ChevronRight className="w-3 h-3" />
                              </span>
                              <div className="flex gap-1">
                                {template.tags.slice(0, 2).map(tag => (
                                  <span key={tag} className="text-[9px] font-bold text-zinc-600 px-1.5 py-0.5 bg-white/5 rounded">{tag}</span>
                                ))}
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Filtered flat grid */
              <div className="space-y-4">
                {templateSearch && (
                  <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
                    {filteredTemplates.length} result{filteredTemplates.length !== 1 ? 's' : ''} for &quot;{templateSearch}&quot;
                  </p>
                )}
                {filteredTemplates.length === 0 ? (
                  <div className="py-16 text-center border border-white/5 rounded-2xl">
                    <Search className="w-8 h-8 text-zinc-600 mx-auto mb-3" />
                    <p className="text-zinc-500 text-sm">No templates match your search.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filteredTemplates.map((template, i) => (
                      <motion.div key={template.id}
                        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                        className={`group p-4 rounded-2xl border ${template.accentBorder} bg-white/[0.03] hover:bg-white/[0.06] transition-all cursor-pointer`}
                        onClick={() => setShowNewDoc(true)}>
                        <div className="flex items-start justify-between mb-3">
                          <div className={`w-9 h-9 rounded-xl ${template.accentBg} border ${template.accentBorder} flex items-center justify-center`}>
                            <FileText className={`w-4 h-4 ${template.color}`} />
                          </div>
                          <span className={`text-[9px] font-black ${CATEGORY_META[template.category].color} uppercase tracking-widest`}>{template.category}</span>
                        </div>
                        <p className="text-sm font-bold text-white mb-1">{template.name}</p>
                        <p className="text-[11px] text-zinc-500 leading-relaxed line-clamp-2 mb-3">{template.description}</p>
                        <span className={`flex items-center gap-1.5 text-[10px] font-bold ${template.color} opacity-0 group-hover:opacity-100 transition-opacity`}>
                          Use Template <ChevronRight className="w-3 h-3" />
                        </span>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Upload custom template CTA */}
            <div className="p-5 border border-dashed border-white/15 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-white">Upload Your Own Template</p>
                <p className="text-[11px] text-zinc-500 mt-0.5">Add your own DOCX or PDF template to reuse across events</p>
              </div>
              <button onClick={() => setUploadTemplateModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-zinc-300 rounded-xl text-xs font-bold border border-white/10 transition-colors">
                <Upload className="w-3.5 h-3.5" /> Upload
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Modals ──────────────────────────────────────────────────── */}
      <AnimatePresence>
        {showNewDoc && <NewDocumentModal onClose={() => setShowNewDoc(false)} />}
        {showUpload && (
          <UploadModal
            onClose={() => setShowUpload(false)}
            onUpload={() => { setShowUpload(false); addToast('📄 Document uploaded successfully!', 'success'); }}
          />
        )}
        {uploadTemplateModal && (
          <UploadModal
            onClose={() => setUploadTemplateModal(false)}
            onUpload={() => { setUploadTemplateModal(false); addToast('📋 Template uploaded and ready to use!', 'success'); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
