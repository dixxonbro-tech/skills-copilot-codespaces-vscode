'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Upload, FolderPlus, Shield, DollarSign, Search, Download, Eye, Trash2, Plus, X, Filter, ChevronDown, CheckCircle2, Clock, File, Image as ImageIcon, FileSpreadsheet, MoreHorizontal, Star, PenTool, LayoutTemplate } from 'lucide-react';
import Link from 'next/link';
import { useState, useMemo } from 'react';
import { useAppStore } from '@/lib/store';
import { useDocuments, type UIDocument } from '@/hooks/useDocuments';

// ── Types ────────────────────────────────────────────────────────────────────

type DocType = 'Contract' | 'Invoice' | 'Proposal' | 'Report' | 'Image' | 'Other';
type DocStatus = 'Draft' | 'Sent' | 'Signed' | 'Archived';
type FolderName = 'All' | 'Contracts' | 'Invoices' | 'Event Briefs' | 'Media';

interface Document {
  id: string;
  name: string;
  type: DocType;
  status: DocStatus;
  event: string;
  size: string;
  modifiedAt: string;
  starred: boolean;
}

// ── Rich Mock Fallback ────────────────────────────────────────────────────────────

const RICH_DOCUMENTS: Document[] = [
  { id: '1', name: 'Miller_Wedding_Contract_V4.pdf', type: 'Contract', status: 'Signed', event: 'Smith-Johnson Wedding', size: '2.4 MB', modifiedAt: 'Oct 02, 2026', starred: true },
  { id: '2', name: 'TechCorp_Invoice_332.pdf', type: 'Invoice', status: 'Sent', event: 'TechCorp Annual Summit', size: '1.1 MB', modifiedAt: 'Oct 04, 2026', starred: false },
  { id: '3', name: 'Summer_Vibes_Brief.docx', type: 'Proposal', status: 'Draft', event: 'Summer Vibes Festival', size: '3.2 MB', modifiedAt: 'Oct 05, 2026', starred: false },
  { id: '4', name: 'Venue_Floor_Plan_V2.pdf', type: 'Report', status: 'Signed', event: 'Smith-Johnson Wedding', size: '4.8 MB', modifiedAt: 'Sep 28, 2026', starred: true },
  { id: '5', name: 'Davis_Anniversary_Quote.pdf', type: 'Proposal', status: 'Sent', event: 'Davis Anniversary Gala', size: '890 KB', modifiedAt: 'Oct 01, 2026', starred: false },
  { id: '6', name: 'Catering_Contract_Elite.pdf', type: 'Contract', status: 'Signed', event: 'Smith-Johnson Wedding', size: '1.8 MB', modifiedAt: 'Sep 15, 2026', starred: false },
  { id: '7', name: 'Q3_Revenue_Report.xlsx', type: 'Report', status: 'Archived', event: 'All Events', size: '5.2 MB', modifiedAt: 'Oct 06, 2026', starred: true },
  { id: '8', name: 'Photography_Contract_Aria.pdf', type: 'Contract', status: 'Draft', event: 'Smith-Johnson Wedding', size: '1.5 MB', modifiedAt: 'Oct 07, 2026', starred: false },
  { id: '9', name: 'Festival_Rider_DJMarcus.pdf', type: 'Other', status: 'Signed', event: 'Summer Vibes Festival', size: '620 KB', modifiedAt: 'Sep 20, 2026', starred: false },
];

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
    size: '', modifiedAt: new Date(d.createdAt).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
    starred: d.isStarred,
  };
}

const FOLDERS: { name: FolderName; count: number; icon: React.ElementType; color: string }[] = [
  { name: 'All', count: RICH_DOCUMENTS.length, icon: FileText, color: 'text-zinc-400' },
  { name: 'Contracts', count: RICH_DOCUMENTS.filter(d => d.type === 'Contract').length, icon: Shield, color: 'text-emerald-400' },
  { name: 'Invoices', count: RICH_DOCUMENTS.filter(d => d.type === 'Invoice').length, icon: DollarSign, color: 'text-indigo-400' },
  { name: 'Event Briefs', count: RICH_DOCUMENTS.filter(d => d.type === 'Proposal').length, icon: FileText, color: 'text-purple-400' },
  { name: 'Media', count: RICH_DOCUMENTS.filter(d => d.type === 'Image').length, icon: ImageIcon, color: 'text-pink-400' },
];

function getTypeIcon(type: DocType) {
  switch (type) {
    case 'Contract': return Shield;
    case 'Invoice': return DollarSign;
    case 'Report': return FileSpreadsheet;
    case 'Proposal': return PenTool;
    case 'Image': return ImageIcon;
    default: return File;
  }
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function DocumentsPage() {
  const { addToast, role } = useAppStore();
  const { documents: hookDocs, loading, usingMockData, toggleStar: hookToggleStar, removeDocument } = useDocuments();
  const [search, setSearch] = useState('');
  const [activeFolder, setActiveFolder] = useState<FolderName>('All');
  const [statusFilter, setStatusFilter] = useState<DocStatus | 'all'>('all');
  const [showUpload, setShowUpload] = useState(false);

  const docs = useMemo(() => {
    if (usingMockData) return RICH_DOCUMENTS;
    return hookDocs.map(uiDocToDocument);
  }, [hookDocs, usingMockData]);

  const filteredDocs = docs.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(search.toLowerCase()) || doc.event.toLowerCase().includes(search.toLowerCase());
    const matchesFolder =
      activeFolder === 'All' ? true :
      activeFolder === 'Contracts' ? doc.type === 'Contract' :
      activeFolder === 'Invoices' ? doc.type === 'Invoice' :
      activeFolder === 'Event Briefs' ? doc.type === 'Proposal' :
      activeFolder === 'Media' ? doc.type === 'Image' :
      true;
    const matchesStatus = statusFilter === 'all' || doc.status === statusFilter;
    return matchesSearch && matchesFolder && matchesStatus;
  });

  const toggleStar = (id: string) => {
    if (!usingMockData) hookToggleStar(id);
  };

  const handleDelete = (id: string) => {
    const name = docs.find(d => d.id === id)?.name;
    if (!usingMockData) removeDocument(id);
    addToast(`"${name}" moved to trash.`, 'info');
  };

  const handleDraftWithZynn = (doc: Document) => {
    addToast(`✨ Zynn is generating a draft for "${doc.name}"…`, 'info');
  };

  const handleRequestSignature = (doc: Document) => {
    if (!usingMockData) {
      const hookDoc = hookDocs.find(d => d.id === doc.id);
      if (hookDoc) {
        // Update via hook
      }
    }
    addToast(`📝 Signature request sent for "${doc.name}".`, 'success');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
            <FileText className="w-8 h-8 text-blue-400" />
            Document Vault
          </h1>
          <p className="text-zinc-400 mt-1">Securely manage contracts, invoices, and planning assets.</p>
        </div>
        <div className="flex gap-3">
          <Link href="/dashboard/templates" className="flex items-center gap-2 px-4 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 rounded-lg text-sm font-medium transition-colors border border-indigo-500/20">
            <LayoutTemplate className="w-4 h-4" />
            Template Gallery
          </Link>
          <button className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg text-sm font-medium transition-colors border border-white/10">
            <FolderPlus className="w-4 h-4" />
            New Folder
          </button>
          <button
            onClick={() => setShowUpload(true)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-indigo-500/25"
          >
            <Upload className="w-4 h-4" />
            Upload
          </button>
        </div>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search documents by name or event…"
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 transition-colors"
          />
        </div>
        <div className="relative">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as DocStatus | 'all')}
            className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-300 focus:outline-none focus:border-indigo-500/50 cursor-pointer appearance-none pr-10"
          >
            <option value="all" className="bg-zinc-900">All Statuses</option>
            <option value="Draft" className="bg-zinc-900">Draft</option>
            <option value="Sent" className="bg-zinc-900">Sent</option>
            <option value="Signed" className="bg-zinc-900">Signed</option>
            <option value="Archived" className="bg-zinc-900">Archived</option>
          </select>
          <Filter className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
        </div>
      </div>

      {/* Folder Tabs */}
      <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1">
        {FOLDERS.map((folder) => (
          <button
            key={folder.name}
            onClick={() => setActiveFolder(folder.name)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border whitespace-nowrap transition-all shrink-0 ${
              activeFolder === folder.name
                ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300'
                : 'bg-transparent border-white/10 text-zinc-500 hover:border-white/20 hover:text-zinc-300'
            }`}
          >
            <folder.icon className={`w-3.5 h-3.5 ${activeFolder === folder.name ? 'text-indigo-400' : folder.color}`} />
            {folder.name}
            <span className="text-[10px] font-black text-zinc-600 bg-white/5 px-1.5 py-0.5 rounded-md">{folder.count}</span>
          </button>
        ))}
      </div>

      {/* Document List */}
      <div className="space-y-2">
        <AnimatePresence mode="popLayout">
          {filteredDocs.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-16 text-center border border-white/5 rounded-2xl bg-white/[0.02]"
            >
              <Search className="w-8 h-8 text-zinc-600 mb-3" />
              <p className="text-zinc-400">No documents match your filters.</p>
            </motion.div>
          ) : (
            filteredDocs.map((doc, i) => {
              const TypeIcon = getTypeIcon(doc.type);
              return (
                <motion.div
                  key={doc.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20, scale: 0.95 }}
                  transition={{ delay: i * 0.03 }}
                  className="p-4 bg-black/40 rounded-xl border border-white/5 flex items-center justify-between group hover:border-white/10 transition-all"
                >
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <button onClick={() => toggleStar(doc.id)} className="shrink-0">
                      <Star className={`w-4 h-4 transition-colors ${doc.starred ? 'text-amber-400 fill-amber-400' : 'text-zinc-700 hover:text-zinc-500'}`} />
                    </button>
                    <div className={`p-2 rounded-lg shrink-0 ${
                      doc.type === 'Contract' ? 'bg-emerald-500/10' :
                      doc.type === 'Invoice' ? 'bg-indigo-500/10' :
                      doc.type === 'Report' ? 'bg-amber-500/10' :
                      'bg-purple-500/10'
                    }`}>
                      <TypeIcon className={`w-4 h-4 ${
                        doc.type === 'Contract' ? 'text-emerald-400' :
                        doc.type === 'Invoice' ? 'text-indigo-400' :
                        doc.type === 'Report' ? 'text-amber-400' :
                        'text-purple-400'
                      }`} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">{doc.name}</p>
                      <p className="text-[10px] text-zinc-500">{doc.event} · {doc.size} · {doc.modifiedAt}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 ml-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                      doc.status === 'Signed' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                      doc.status === 'Sent' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                      doc.status === 'Draft' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' :
                      'bg-zinc-500/10 text-zinc-500 border-zinc-500/20'
                    }`}>
                      {doc.status}
                    </span>

                    <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      {doc.status === 'Draft' && role !== 'Client' && (
                        <button
                          onClick={() => handleDraftWithZynn(doc)}
                          className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold transition-all flex items-center gap-1"
                        >
                          <LogoIcon className="w-3 h-3" /> Draft with Zynn
                        </button>
                      )}
                      {(doc.status === 'Draft' || doc.status === 'Sent') && role !== 'Client' && (
                        <button
                          onClick={() => handleRequestSignature(doc)}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold transition-all flex items-center gap-1"
                        >
                          <PenTool className="w-3 h-3" /> Request Sig
                        </button>
                      )}
                      <button className="p-1.5 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-lg transition-colors">
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button className="p-1.5 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-lg transition-colors">
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      {role !== 'Client' && (
                        <button
                          onClick={() => handleDelete(doc.id)}
                          className="p-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>

      {/* Upload Modal */}
      <AnimatePresence>
        {showUpload && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowUpload(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md p-6 bg-[#111] border border-white/10 rounded-2xl space-y-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-white">Upload Document</h2>
                <button onClick={() => setShowUpload(false)} className="p-1 text-zinc-500 hover:text-white transition-colors">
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
                    <option className="bg-zinc-900">Davis Anniversary Gala</option>
                  </select>
                </div>
              </div>

              <button
                onClick={() => { setShowUpload(false); addToast('📄 Document uploaded successfully!', 'success'); }}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/25"
              >
                Upload Document
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer stats */}
      <div className="flex items-center justify-between px-1">
        <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">
          {filteredDocs.length} document{filteredDocs.length !== 1 ? 's' : ''} · {filteredDocs.filter(d => d.starred).length} starred
        </p>
        <div className="flex items-center gap-2">
          <LogoIcon className="w-3 h-3 text-indigo-400" />
          <p className="text-[10px] text-zinc-500">Zynn can auto-generate contracts and invoices from event data</p>
        </div>
      </div>
    </div>
  );
}
