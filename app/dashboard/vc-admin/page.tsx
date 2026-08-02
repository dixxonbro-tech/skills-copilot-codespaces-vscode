'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MOCK_VENDORS, VENDOR_TYPE_COLORS, getInitials, getAvatarGradient,
  type VendorProfile, type VendorStatus,
} from '@/lib/vendorCommunity';
import {
  CheckCircle2, XCircle, ExternalLink, Clock, Users,
  Shield, AlertTriangle, Eye, Search, Filter,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';

type QueueFilter = 'all' | VendorStatus;

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const hours = Math.floor(diff / 3_600_000);
  if (hours < 1) return 'just now';
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function StatusBadge({ status }: { status: VendorStatus }) {
  const config: Record<VendorStatus, { label: string; color: string; bg: string; border: string; icon: React.ElementType }> = {
    pending:  { label: 'Pending Review', color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/20',   icon: Clock },
    approved: { label: 'Approved',       color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', icon: CheckCircle2 },
    rejected: { label: 'Rejected',       color: 'text-red-400',     bg: 'bg-red-500/10',     border: 'border-red-500/20',     icon: XCircle },
  };
  const c = config[status];
  const Icon = c.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border ${c.color} ${c.bg} ${c.border}`}>
      <Icon className="w-3 h-3" /> {c.label}
    </span>
  );
}

export default function VCAdminPage() {
  const { addToast, role } = useAppStore();
  const [vendors, setVendors] = useState<VendorProfile[]>(MOCK_VENDORS);
  const [filter, setFilter] = useState<QueueFilter>('pending');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<VendorProfile | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);

  const updateStatus = (id: string, status: VendorStatus) => {
    setVendors(prev => prev.map(v => v.id === id ? { ...v, status, memberSince: status === 'approved' ? new Date().toISOString() : v.memberSince } : v));
    const vendor = vendors.find(v => v.id === id);
    if (status === 'approved') {
      addToast(`✅ ${vendor?.businessName} approved and live on vc.upque.app`, 'success');
    } else {
      addToast(`❌ ${vendor?.businessName} rejected.`, 'info');
    }
    setSelected(null);
    setShowRejectModal(false);
    setRejectNote('');
  };

  const filtered = useMemo(() => vendors.filter(v => {
    const matchFilter = filter === 'all' || v.status === filter;
    const matchSearch = !search || v.businessName.toLowerCase().includes(search.toLowerCase()) ||
      v.contactEmail.toLowerCase().includes(search.toLowerCase()) ||
      v.specialty.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  }).sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()), [vendors, filter, search]);

  const counts = {
    all: vendors.length,
    pending: vendors.filter(v => v.status === 'pending').length,
    approved: vendors.filter(v => v.status === 'approved').length,
    rejected: vendors.filter(v => v.status === 'rejected').length,
  };

  if (role !== 'Mastermind') {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <Shield className="w-12 h-12 text-zinc-600" />
        <p className="text-zinc-500">This page is restricted to Masterminds only.</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
            <Shield className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">VC Admin</h1>
            <p className="text-zinc-500 text-sm">Vendor Community approval queue</p>
          </div>
        </div>
        <a
          href="https://vc.upque.app"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-zinc-300 rounded-xl text-sm font-medium border border-white/10 transition-colors"
        >
          <ExternalLink className="w-4 h-4" /> View Live Site
        </a>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Pending',  value: counts.pending,  color: 'text-amber-400',   urgent: counts.pending > 0 },
          { label: 'Approved', value: counts.approved, color: 'text-emerald-400', urgent: false },
          { label: 'Rejected', value: counts.rejected, color: 'text-red-400',     urgent: false },
          { label: 'Total',    value: counts.all,      color: 'text-white',       urgent: false },
        ].map(kpi => (
          <div key={kpi.label} className={`p-5 rounded-2xl border text-center ${kpi.urgent ? 'border-amber-500/30 bg-amber-500/5' : 'border-white/10 bg-white/5'}`}>
            <p className={`text-3xl font-black ${kpi.color}`}>{kpi.value}</p>
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">{kpi.label}</p>
          </div>
        ))}
      </div>

      {/* Filter + Search */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex gap-2">
          {(['pending', 'approved', 'rejected', 'all'] as QueueFilter[]).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest border transition-all capitalize ${
                filter === f
                  ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300'
                  : 'bg-transparent border-white/10 text-zinc-500 hover:text-zinc-300'
              }`}>
              {f} {f !== 'all' ? `(${counts[f]})` : ''}
            </button>
          ))}
        </div>
        <div className="flex-1 relative sm:max-w-xs ml-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search vendors…"
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50" />
        </div>
      </div>

      {/* Queue Table */}
      <div className="space-y-3">
        {filtered.length === 0 && (
          <div className="py-16 text-center border border-white/5 rounded-2xl">
            <Users className="w-8 h-8 text-zinc-600 mx-auto mb-3" />
            <p className="text-zinc-500 text-sm">No vendors match this filter.</p>
          </div>
        )}

        {filtered.map((vendor, i) => {
          const colors = VENDOR_TYPE_COLORS[vendor.specialty];
          const gradient = getAvatarGradient(vendor.id);
          return (
            <motion.div key={vendor.id}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
              className={`p-5 rounded-2xl border transition-all ${
                vendor.status === 'pending' ? 'border-amber-500/15 bg-amber-500/[0.03]' : 'border-white/10 bg-white/[0.03]'
              }`}>

              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-4 min-w-0">
                  {/* Avatar */}
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white font-black text-base shrink-0`}>
                    {getInitials(vendor.businessName)}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-black text-white truncate">{vendor.businessName}</p>
                      <StatusBadge status={vendor.status} />
                    </div>
                    <p className="text-xs text-zinc-500 mt-0.5">{vendor.name} · {vendor.contactEmail}</p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${colors.bg} ${colors.text} ${colors.border}`}>
                        {vendor.specialty}
                      </span>
                      <span className="text-[10px] text-zinc-600">{vendor.location}</span>
                      <span className="text-[10px] text-zinc-600">·</span>
                      <span className="text-[10px] text-zinc-600">Submitted {timeAgo(vendor.submittedAt)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => setSelected(selected?.id === vendor.id ? null : vendor)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-lg text-xs font-bold border border-white/10 transition-colors">
                    <Eye className="w-3.5 h-3.5" /> Review
                  </button>
                  {vendor.status === 'pending' && (
                    <>
                      <button
                        onClick={() => updateStatus(vendor.id, 'approved')}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => { setSelected(vendor); setShowRejectModal(true); }}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/15 hover:bg-red-500/25 text-red-400 rounded-lg text-xs font-bold border border-red-500/20 transition-colors">
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </>
                  )}
                  {vendor.status === 'approved' && (
                    <a href={`https://vc.upque.app/${vendor.id}`} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500/15 text-indigo-400 rounded-lg text-xs font-bold border border-indigo-500/20 hover:bg-indigo-500/25 transition-colors">
                      <ExternalLink className="w-3.5 h-3.5" /> View Live
                    </a>
                  )}
                  {vendor.status === 'rejected' && (
                    <button onClick={() => updateStatus(vendor.id, 'approved')}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 text-zinc-400 rounded-lg text-xs font-bold border border-white/10 hover:bg-white/10 transition-colors">
                      Re-approve
                    </button>
                  )}
                </div>
              </div>

              {/* Expanded Review Pane */}
              <AnimatePresence>
                {selected?.id === vendor.id && !showRejectModal && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}
                    className="overflow-hidden">
                    <div className="mt-5 pt-5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                      <div className="space-y-3">
                        <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Bio</p>
                        <p className="text-zinc-400 leading-relaxed">{vendor.bio}</p>
                      </div>
                      <div className="space-y-3">
                        <div>
                          <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5">Service Areas</p>
                          <div className="flex flex-wrap gap-1">
                            {vendor.serviceAreas.map(a => (
                              <span key={a} className="text-[10px] text-zinc-400 px-2 py-0.5 bg-white/5 rounded">{a}</span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5">Services</p>
                          <div className="flex flex-wrap gap-1">
                            {vendor.services.map(s => (
                              <span key={s} className="text-[10px] text-zinc-400 px-2 py-0.5 bg-white/5 rounded">{s}</span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1">Contact</p>
                          <p className="text-zinc-400">{vendor.contactEmail}</p>
                          {vendor.website && <p className="text-indigo-400 text-xs">{vendor.website}</p>}
                          {vendor.instagram && <p className="text-pink-400 text-xs">{vendor.instagram}</p>}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>

      {/* Reject Modal */}
      <AnimatePresence>
        {showRejectModal && selected && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => { setShowRejectModal(false); setRejectNote(''); }}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-md bg-[#111] border border-red-500/20 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-red-400" />
                <h3 className="text-base font-bold text-white">Reject Profile</h3>
              </div>
              <p className="text-sm text-zinc-400">
                Rejecting <span className="text-white font-bold">{selected.businessName}</span>.
                Optionally include feedback for the vendor.
              </p>
              <textarea
                value={rejectNote}
                onChange={e => setRejectNote(e.target.value)}
                rows={3}
                placeholder="Optional: reason for rejection or improvement suggestions…"
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-zinc-300 placeholder:text-zinc-600 focus:outline-none focus:border-red-500/40 resize-none"
              />
              <div className="flex gap-3">
                <button onClick={() => { setShowRejectModal(false); setRejectNote(''); }}
                  className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-xl text-sm font-bold border border-white/10 transition-colors">
                  Cancel
                </button>
                <button onClick={() => updateStatus(selected.id, 'rejected')}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-sm font-bold transition-all">
                  Confirm Reject
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
