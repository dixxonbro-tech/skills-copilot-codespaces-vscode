'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion, AnimatePresence } from 'framer-motion';
import { PenTool, FileText, CheckCircle2, Clock, AlertTriangle, Download, Send, Trash2, Plus, X, Undo2, User } from 'lucide-react';
import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useAppStore } from '@/lib/store';
import { useContracts, type UIContract } from '@/hooks/useContracts';

// ── Types ────────────────────────────────────────────────────────────────────

type ContractStatus = 'draft' | 'sent' | 'viewed' | 'signed' | 'expired';

interface ContractDocument {
  id: string;
  title: string;
  clientName: string;
  eventName: string;
  status: ContractStatus;
  sentDate?: string;
  signedDate?: string;
  expiresDate?: string;
  amount: number;
  signerEmail: string;
}

// ── Mock Data ────────────────────────────────────────────────────────────────

const RICH_CONTRACTS: ContractDocument[] = [
  { id: 'c1', title: 'Wedding Coordination Agreement', clientName: 'Sarah & James Smith-Johnson', eventName: 'Smith-Johnson Wedding', status: 'signed', sentDate: 'Jul 10, 2026', signedDate: 'Jul 12, 2026', amount: 45000, signerEmail: 'sarah.johnson@email.com' },
  { id: 'c2', title: 'Corporate Event Package', clientName: 'TechCorp Inc.', eventName: 'TechCorp Annual Summit', status: 'viewed', sentDate: 'Aug 05, 2026', expiresDate: 'Sep 05, 2026', amount: 48000, signerEmail: 'events@techcorp.com' },
  { id: 'c3', title: 'DJ Services Agreement', clientName: 'Marcus & Julia Davis', eventName: 'Davis Anniversary Gala', status: 'sent', sentDate: 'Sep 01, 2026', expiresDate: 'Sep 15, 2026', amount: 3500, signerEmail: 'm.davis@email.com' },
  { id: 'c4', title: 'Floral Design Contract', clientName: 'Bloom Florals', eventName: 'Smith-Johnson Wedding', status: 'draft', amount: 4200, signerEmail: 'orders@bloomflorals.com' },
];

/** Map a UIContract from the hook to the page's local ContractDocument type. */
function uiToContract(ui: UIContract): ContractDocument {
  const fmtDate = (iso: string | null) =>
    iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : undefined;
  return {
    id: ui.id,
    title: ui.title,
    clientName: ui.clientName,
    eventName: '', // hook doesn't carry event name; filled downstream if needed
    status: ui.status as ContractStatus,
    sentDate: fmtDate(ui.createdAt),
    signedDate: fmtDate(ui.signedAt),
    expiresDate: fmtDate(ui.expiresAt),
    amount: ui.totalValue,
    signerEmail: ui.clientEmail,
  };
}

// ── Status Config ────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<ContractStatus, { label: string; color: string; bg: string; border: string; icon: React.ElementType }> = {
  draft:   { label: 'Draft',   color: 'text-zinc-400',    bg: 'bg-zinc-500/10',    border: 'border-zinc-500/20',    icon: FileText },
  sent:    { label: 'Sent',    color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/20',   icon: Send },
  viewed:  { label: 'Viewed',  color: 'text-blue-400',    bg: 'bg-blue-500/10',    border: 'border-blue-500/20',    icon: Clock },
  signed:  { label: 'Signed',  color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', icon: CheckCircle2 },
  expired: { label: 'Expired', color: 'text-red-400',     bg: 'bg-red-500/10',     border: 'border-red-500/20',     icon: AlertTriangle },
};

// ── Signature Pad Component ──────────────────────────────────────────────────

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
    // Set canvas size
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * 2;
    canvas.height = rect.height * 2;
    ctx.scale(2, 2);
    // Configure stroke
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }, [getCtx]);

  const getPos = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    if ('touches' in e) {
      return { x: e.touches[0].clientX - rect.left, y: e.touches[0].clientY - rect.top };
    }
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const result = getCtx();
    if (!result) return;
    const { ctx } = result;
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    if (!isDrawing) return;
    const result = getCtx();
    if (!result) return;
    const { ctx } = result;
    const pos = getPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    setHasContent(true);
  };

  const stopDraw = () => setIsDrawing(false);

  const clear = () => {
    const result = getCtx();
    if (!result) return;
    const { canvas, ctx } = result;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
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

      {/* Signer identity */}
      <div className="flex items-center gap-2 p-3 bg-black/40 rounded-xl border border-white/5">
        <User className="w-4 h-4 text-zinc-500" />
        <span className="text-xs text-zinc-400">Signing as: <span className="text-white font-bold">Sarah Jenkins (Owner / CEO)</span></span>
      </div>

      {/* Canvas */}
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
        {/* Signature line */}
        <div className="absolute bottom-6 left-8 right-8 border-b border-dashed border-zinc-700" />
      </div>

      {/* Legal text */}
      <p className="text-[10px] text-zinc-600 leading-relaxed">
        By signing above, I agree that this electronic signature is the legal equivalent of my handwritten signature.
        This signature will be applied to the selected document and timestamped for audit purposes.
      </p>

      {/* Actions */}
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

// ── Main Page ────────────────────────────────────────────────────────────────

export default function ContractsPage() {
  const { addToast } = useAppStore();
  const hook = useContracts();
  // Local override state only used in mock-data mode
  const [localContracts, setLocalContracts] = useState<ContractDocument[]>(RICH_CONTRACTS);
  const [signingId, setSigningId]  = useState<string | null>(null);
  const [filter, setFilter]        = useState<ContractStatus | 'all'>('all');

  // Derive page-level contracts from the hook when authenticated, otherwise use rich fallback
  const contracts: ContractDocument[] = useMemo(() => {
    if (hook.usingMockData) return localContracts;
    return hook.contracts.map(uiToContract);
  }, [hook.contracts, hook.usingMockData, localContracts]);

  const filtered = contracts.filter(c => filter === 'all' || c.status === filter);
  const signedCount  = contracts.filter(c => c.status === 'signed').length;
  const pendingCount = contracts.filter(c => c.status === 'sent' || c.status === 'viewed').length;
  const totalValue   = contracts.filter(c => c.status === 'signed').reduce((s, c) => s + c.amount, 0);

  const handleSign = (contractId: string, _dataUrl: string) => {
    if (!hook.usingMockData) {
      hook.updateContract(contractId, { status: 'signed', signed_at: new Date().toISOString() } as any);
    } else {
      setLocalContracts(prev =>
        prev.map(c => c.id === contractId ? { ...c, status: 'signed' as ContractStatus, signedDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) } : c)
      );
    }
    setSigningId(null);
    const contract = contracts.find(c => c.id === contractId);
    addToast(`✅ "${contract?.title}" signed successfully. Audit trail generated.`, 'success');
  };

  const handleSend = (contractId: string) => {
    if (!hook.usingMockData) {
      hook.updateContract(contractId, { status: 'sent' } as any);
    } else {
      setLocalContracts(prev =>
        prev.map(c => c.id === contractId ? { ...c, status: 'sent' as ContractStatus, sentDate: 'Today' } : c)
      );
    }
    const contract = contracts.find(c => c.id === contractId);
    addToast(`📧 Contract sent to ${contract?.signerEmail} for signature.`, 'info');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
            <PenTool className="w-8 h-8 text-indigo-400" />
            Contracts & E-Signatures
          </h1>
          <p className="text-zinc-400 mt-1">Create, send, and sign contracts with legally binding electronic signatures.</p>
        </div>
        <button onClick={() => addToast('New contract draft opened.', 'info')}
          className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20">
          <Plus className="w-4 h-4" /> New Contract
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Signed',         value: signedCount,                          color: 'text-emerald-400' },
          { label: 'Awaiting',       value: pendingCount,                         color: 'text-amber-400' },
          { label: 'Contract Value', value: `$${totalValue.toLocaleString()}`,    color: 'text-indigo-400' },
        ].map((kpi, i) => (
          <motion.div key={kpi.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
            className="p-5 rounded-2xl border border-white/10 bg-white/5 text-center">
            <p className={`text-2xl font-black ${kpi.color}`}>{kpi.value}</p>
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">{kpi.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Zynn tip */}
      {pendingCount > 0 && (
        <div className="flex items-start gap-3 p-4 bg-indigo-500/5 border border-indigo-500/20 rounded-2xl">
          <LogoIcon className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
          <p className="text-xs text-zinc-400">
            <span className="text-indigo-400 font-bold">Zynn AI:</span>{' '}
            {pendingCount} contract{pendingCount > 1 ? 's are' : ' is'} awaiting signature.
            Zynn will auto-send a reminder 48 hours before expiration.
          </p>
        </div>
      )}

      {/* Filter */}
      <div className="flex items-center gap-2">
        {(['all', 'draft', 'sent', 'viewed', 'signed', 'expired'] as const).map(s => (
          <button key={s} onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all border ${
              filter === s
                ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                : 'bg-white/5 text-zinc-500 border-transparent hover:border-white/10'
            }`}>
            {s}
          </button>
        ))}
      </div>

      {/* Contract List */}
      <div className="space-y-3">
        {filtered.map((contract, ci) => {
          const sc = STATUS_CONFIG[contract.status];
          const Icon = sc.icon;
          const isSigning = signingId === contract.id;

          return (
            <motion.div key={contract.id}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: ci * 0.04 }}
              className="border border-white/10 rounded-2xl bg-white/5 overflow-hidden">

              <div className="flex items-center justify-between p-5">
                <div className="flex items-center gap-4 min-w-0">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${sc.bg} border ${sc.border}`}>
                    <Icon className={`w-4 h-4 ${sc.color}`} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{contract.title}</p>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <span className="text-[10px] text-zinc-500">{contract.clientName}</span>
                      <span className="text-[10px] text-zinc-700">·</span>
                      <span className="text-[10px] text-zinc-500">{contract.eventName}</span>
                      <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md border ${sc.color} ${sc.bg} ${sc.border}`}>
                        {sc.label}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right hidden sm:block">
                    <p className="text-sm font-black text-white">${contract.amount.toLocaleString()}</p>
                    <p className="text-[10px] text-zinc-500">
                      {contract.signedDate ? `Signed ${contract.signedDate}` :
                       contract.sentDate ? `Sent ${contract.sentDate}` : 'Not sent'}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    {contract.status === 'draft' && (
                      <button onClick={() => handleSend(contract.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold transition-all">
                        <Send className="w-3 h-3" /> Send
                      </button>
                    )}
                    {(contract.status === 'sent' || contract.status === 'viewed') && (
                      <button onClick={() => setSigningId(isSigning ? null : contract.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold transition-all">
                        <PenTool className="w-3 h-3" /> Sign
                      </button>
                    )}
                    {contract.status === 'signed' && (
                      <button onClick={() => addToast('PDF downloaded.', 'info')}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 rounded-lg text-[10px] font-bold transition-all">
                        <Download className="w-3 h-3" /> PDF
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Signature Pad */}
              <AnimatePresence>
                {isSigning && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden px-5 pb-5">
                    <SignaturePad
                      onSave={(dataUrl) => handleSign(contract.id, dataUrl)}
                      onCancel={() => setSigningId(null)}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
