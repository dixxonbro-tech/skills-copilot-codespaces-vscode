'use client';

import { useState, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MOCK_VENDORS, VENDOR_TYPE_COLORS, getInitials, getAvatarGradient,
  type VendorProfile, type VendorStatus,
} from '@/lib/vendorCommunity';
import {
  CheckCircle2, XCircle, ExternalLink, Clock, Users, Shield,
  AlertTriangle, Eye, Search, LogOut, Globe, RefreshCw,
  ChevronDown, Mail, Link2,
} from 'lucide-react';

type QueueFilter = 'all' | VendorStatus;

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const hours = Math.floor(diff / 3_600_000);
  if (hours < 1) return 'just now';
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function StatusBadge({ status }: { status: VendorStatus }) {
  const cfg: Record<VendorStatus, { label: string; color: string; bg: string; border: string; icon: React.ElementType }> = {
    pending:  { label: 'Pending',  color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/20',   icon: Clock },
    approved: { label: 'Approved', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', icon: CheckCircle2 },
    rejected: { label: 'Rejected', color: 'text-red-400',     bg: 'bg-red-500/10',     border: 'border-red-500/20',     icon: XCircle },
  };
  const c = cfg[status];
  const Icon = c.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border ${c.color} ${c.bg} ${c.border}`}>
      <Icon className="w-3 h-3" />
      {c.label}
    </span>
  );
}

export default function AdminVCPage() {
  const router = useRouter();
  const [vendors,    setVendors]    = useState<VendorProfile[]>(MOCK_VENDORS);
  const [filter,     setFilter]     = useState<QueueFilter>('pending');
  const [search,     setSearch]     = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<VendorProfile | null>(null);
  const [rejectNote,   setRejectNote]   = useState('');
  const [toasts, setToasts] = useState<{ id: string; msg: string; type: 'success' | 'info' }[]>([]);
  const [loggingOut, setLoggingOut] = useState(false);

  const addToast = useCallback((msg: string, type: 'success' | 'info' = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts(prev => [...prev, { id, msg, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  }, []);

  const updateStatus = useCallback((id: string, status: VendorStatus) => {
    setVendors(prev => prev.map(v =>
      v.id === id
        ? { ...v, status, memberSince: status === 'approved' ? new Date().toISOString() : v.memberSince }
        : v
    ));
    const name = vendors.find(v => v.id === id)?.businessName ?? 'Vendor';
    if (status === 'approved') addToast(`✅ ${name} approved — now live on vc.upque.app`, 'success');
    else addToast(`${name} rejected.`, 'info');
    setRejectTarget(null);
    setRejectNote('');
    setExpandedId(null);
  }, [vendors, addToast]);

  const handleLogout = async () => {
    setLoggingOut(true);
    await fetch('/api/admin-vc/logout', { method: 'POST' });
    router.push('/admin-vc/login');
  };

  const counts = useMemo(() => ({
    all:      vendors.length,
    pending:  vendors.filter(v => v.status === 'pending').length,
    approved: vendors.filter(v => v.status === 'approved').length,
    rejected: vendors.filter(v => v.status === 'rejected').length,
  }), [vendors]);

  const filtered = useMemo(() => vendors
    .filter(v => {
      const matchFilter = filter === 'all' || v.status === filter;
      const matchSearch = !search || [v.businessName, v.name, v.contactEmail, v.specialty, v.location]
        .some(f => f.toLowerCase().includes(search.toLowerCase()));
      return matchFilter && matchSearch;
    })
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()),
    [vendors, filter, search]
  );

  return (
    <div className="min-h-screen flex flex-col">

      {/* ── Topbar ─────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-white/8 bg-[#06060a]/90 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Shield className="w-3.5 h-3.5 text-white" />
            </div>
            <div className="leading-none">
              <span className="text-sm font-black text-white">VC Admin</span>
              <span className="text-[10px] text-zinc-600 block">admin-dev.upque.app</span>
            </div>
            {counts.pending > 0 && (
              <span className="flex items-center gap-1 px-2 py-0.5 bg-amber-500/15 border border-amber-500/25 rounded-full text-[10px] font-black text-amber-400">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                {counts.pending} pending
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <a
              href="https://vc.upque.app"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 hover:text-white rounded-xl text-xs font-bold transition-colors"
            >
              <Globe className="w-3.5 h-3.5" />
              View Live Site
            </a>
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-red-500/10 hover:border-red-500/20 border border-white/10 text-zinc-500 hover:text-red-400 rounded-xl text-xs font-bold transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              {loggingOut ? 'Signing out…' : 'Sign Out'}
            </button>
          </div>
        </div>
      </header>

      {/* ── Body ───────────────────────────────────────────────────────── */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">

        {/* Page title */}
        <div>
          <h1 className="text-2xl font-black text-white">Vendor Approvals</h1>
          <p className="text-zinc-500 text-sm mt-0.5">Review and publish vendor profiles to vc.upque.app</p>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Pending',  value: counts.pending,  color: 'text-amber-400',   urgent: counts.pending > 0 },
            { label: 'Approved', value: counts.approved, color: 'text-emerald-400', urgent: false },
            { label: 'Rejected', value: counts.rejected, color: 'text-red-400',     urgent: false },
            { label: 'Total',    value: counts.all,      color: 'text-white',       urgent: false },
          ].map(kpi => (
            <div key={kpi.label}
              className={`p-5 rounded-2xl border text-center ${kpi.urgent ? 'border-amber-500/30 bg-amber-500/5 animate-pulse-slow' : 'border-white/10 bg-white/5'}`}>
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
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest border transition-all capitalize whitespace-nowrap ${
                  filter === f
                    ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300'
                    : 'bg-transparent border-white/10 text-zinc-500 hover:text-zinc-300'
                }`}>
                {f}{f !== 'all' && counts[f as VendorStatus] > 0 ? ` (${counts[f as VendorStatus]})` : ''}
              </button>
            ))}
          </div>
          <div className="flex-1 relative sm:max-w-xs ml-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, email, type…"
              className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50" />
          </div>
        </div>

        {/* Queue */}
        <div className="space-y-3">
          {filtered.length === 0 && (
            <div className="py-20 text-center border border-white/5 rounded-2xl">
              <Users className="w-8 h-8 text-zinc-700 mx-auto mb-3" />
              <p className="text-zinc-500 text-sm">No vendors match this filter.</p>
            </div>
          )}

          {filtered.map((vendor, i) => {
            const colors    = VENDOR_TYPE_COLORS[vendor.specialty];
            const gradient  = getAvatarGradient(vendor.id);
            const isExpanded = expandedId === vendor.id;

            return (
              <motion.div key={vendor.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.025 }}
                className={`rounded-2xl border transition-all overflow-hidden ${
                  vendor.status === 'pending'
                    ? 'border-amber-500/15 bg-amber-500/[0.03]'
                    : 'border-white/10 bg-white/[0.03]'
                }`}>

                {/* Row */}
                <div className="flex items-center justify-between gap-4 p-5 flex-wrap">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white font-black text-base shrink-0`}>
                      {getInitials(vendor.businessName)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-0.5">
                        <p className="text-sm font-black text-white">{vendor.businessName}</p>
                        <StatusBadge status={vendor.status} />
                      </div>
                      <p className="text-xs text-zinc-500">{vendor.name} · {vendor.contactEmail}</p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${colors.bg} ${colors.text} ${colors.border}`}>
                          {vendor.specialty}
                        </span>
                        <span className="text-[10px] text-zinc-600">{vendor.location}</span>
                        <span className="text-zinc-700">·</span>
                        <span className="text-[10px] text-zinc-600">{timeAgo(vendor.submittedAt)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : vendor.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-lg text-xs font-bold border border-white/10 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Review</span>
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                    </button>

                    {vendor.status === 'pending' && (
                      <>
                        <button onClick={() => updateStatus(vendor.id, 'approved')}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all shadow-sm shadow-emerald-500/20">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Approve</span>
                        </button>
                        <button onClick={() => { setRejectTarget(vendor); setRejectNote(''); }}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/15 hover:bg-red-500/25 text-red-400 rounded-lg text-xs font-bold border border-red-500/20 transition-colors">
                          <XCircle className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Reject</span>
                        </button>
                      </>
                    )}

                    {vendor.status === 'approved' && (
                      <>
                        <a href={`https://vc.upque.app/${vendor.id}`} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-400 rounded-lg text-xs font-bold border border-indigo-500/20 transition-colors">
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Live</span>
                        </a>
                        <button onClick={() => updateStatus(vendor.id, 'rejected')}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 text-zinc-500 rounded-lg text-xs font-bold border border-white/10 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20 transition-colors">
                          Unpublish
                        </button>
                      </>
                    )}

                    {vendor.status === 'rejected' && (
                      <button onClick={() => updateStatus(vendor.id, 'approved')}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 text-zinc-400 rounded-lg text-xs font-bold border border-white/10 hover:bg-white/10 transition-colors">
                        <RefreshCw className="w-3.5 h-3.5" />
                        Re-approve
                      </button>
                    )}
                  </div>
                </div>

                {/* Expanded Review Panel */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden border-t border-white/8"
                    >
                      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Bio */}
                        <div className="space-y-2">
                          <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Bio</p>
                          <p className="text-sm text-zinc-300 leading-relaxed">{vendor.bio}</p>
                        </div>

                        <div className="space-y-4">
                          {/* Contact */}
                          <div>
                            <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2">Contact</p>
                            <div className="space-y-1.5">
                              <a href={`mailto:${vendor.contactEmail}`} className="flex items-center gap-2 text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
                                <Mail className="w-3.5 h-3.5 shrink-0" /> {vendor.contactEmail}
                              </a>
                              {vendor.website && (
                                <a href={vendor.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs text-zinc-400 hover:text-white transition-colors">
                                  <Link2 className="w-3.5 h-3.5 shrink-0" /> {vendor.website}
                                </a>
                              )}
                            </div>
                          </div>

                          {/* Service Areas */}
                          <div>
                            <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2">Service Areas</p>
                            <div className="flex flex-wrap gap-1">
                              {vendor.serviceAreas.map(a => (
                                <span key={a} className="text-[10px] text-zinc-400 px-2 py-0.5 bg-white/5 rounded-md">{a}</span>
                              ))}
                            </div>
                          </div>

                          {/* Services */}
                          <div>
                            <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2">Services</p>
                            <div className="flex flex-wrap gap-1">
                              {vendor.services.map(s => (
                                <span key={s} className="text-[10px] text-zinc-400 px-2 py-0.5 bg-white/5 rounded-md">{s}</span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Actions inside expanded */}
                      {vendor.status === 'pending' && (
                        <div className="px-6 pb-5 flex gap-3">
                          <button onClick={() => updateStatus(vendor.id, 'approved')}
                            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-bold transition-all">
                            <CheckCircle2 className="w-4 h-4" /> Approve & Publish
                          </button>
                          <button onClick={() => { setRejectTarget(vendor); setRejectNote(''); }}
                            className="flex items-center gap-2 px-5 py-2.5 bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/20 rounded-xl text-sm font-bold transition-colors">
                            <XCircle className="w-4 h-4" /> Reject
                          </button>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>

        {/* Admin Management hint */}
        <div className="flex items-center justify-center pt-4">
          <p className="text-xs text-zinc-700">
            Signed in as <span className="text-zinc-500 font-bold">admin</span> ·{' '}
            <span className="text-zinc-600">Session expires in 8 hours</span>
          </p>
        </div>
      </main>

      {/* ── Reject Modal ───────────────────────────────────────────────── */}
      <AnimatePresence>
        {rejectTarget && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setRejectTarget(null)}>
            <motion.div initial={{ scale: 0.95, y: 8 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-md bg-[#0e0e10] border border-red-500/20 rounded-2xl p-6 space-y-4 shadow-2xl">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
                <div>
                  <h3 className="font-bold text-white">Reject Profile</h3>
                  <p className="text-xs text-zinc-500 mt-0.5">{rejectTarget.businessName} · {rejectTarget.contactEmail}</p>
                </div>
              </div>
              <p className="text-sm text-zinc-400">
                This profile will be hidden from the public directory. You can optionally include feedback for the vendor.
              </p>
              <textarea
                value={rejectNote}
                onChange={e => setRejectNote(e.target.value)}
                rows={3}
                placeholder="Optional: feedback or reason (for internal notes only)…"
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-zinc-300 placeholder:text-zinc-600 focus:outline-none focus:border-red-500/40 resize-none"
              />
              <div className="flex gap-3">
                <button onClick={() => setRejectTarget(null)}
                  className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-xl text-sm font-bold border border-white/10 transition-colors">
                  Cancel
                </button>
                <button onClick={() => updateStatus(rejectTarget.id, 'rejected')}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-sm font-bold transition-all">
                  Confirm Reject
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Toast Stack ────────────────────────────────────────────────── */}
      <div className="fixed bottom-6 right-6 z-50 space-y-2 pointer-events-none">
        <AnimatePresence>
          {toasts.map(t => (
            <motion.div key={t.id}
              initial={{ opacity: 0, y: 12, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.95 }}
              className={`px-4 py-3 rounded-xl text-sm font-bold shadow-2xl border ${
                t.type === 'success'
                  ? 'bg-emerald-600 border-emerald-500/50 text-white'
                  : 'bg-zinc-800 border-white/10 text-zinc-300'
              }`}>
              {t.msg}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
