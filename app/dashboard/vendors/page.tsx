'use client';

import { LogoIcon } from '@/components/ui/LogoIcon';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, UserPlus, Search, Bot, Star, Filter, FileText, CheckCircle2, Clock, AlertTriangle, Send, Mail, Phone, MapPin, Calendar, ChevronDown, X, Plus, ExternalLink, Edit2, UserMinus, DollarSign, Link2 } from 'lucide-react';
import { useState, useMemo } from 'react';
import { useAppStore } from '@/lib/store';
import { useVendors, type UIVendor } from '@/hooks/useVendors';
import AddVendorSlideOver from '@/components/vendors/AddVendorSlideOver';
import EditVendorSlideOver from '@/components/vendors/EditVendorSlideOver';

// ── Types ────────────────────────────────────────────────────────────────────

type VendorTier = 'Preferred' | 'Verified' | 'Staff' | 'Pending' | 'Archived';
type ContractStatus = 'signed' | 'sent' | 'viewed' | 'expired' | 'none';

interface VendorReview {
  eventName: string;
  date: string;
  rating: number;
  comment: string;
}

interface Vendor {
  id: string;
  name: string;
  role: string;
  tier: VendorTier;
  color: string;
  email: string;
  phone?: string;
  location?: string;
  eventsCompleted: number;
  avgRating: number;
  reviews: VendorReview[];
  contractStatus: ContractStatus;
  lastEvent?: string;
  nextEvent?: string;
  vendorSplit?: string;
}

// ── Rich Mock Fallback (used when hook has no real data) ─────────────────────

const RICH_VENDORS: Vendor[] = [
  {
    id: 'v1', name: 'Elite Catering NY', role: 'Catering', tier: 'Preferred', color: 'bg-emerald-500',
    email: 'contact@elitecatering.com', phone: '555-0201', location: 'New York, NY',
    eventsCompleted: 14, avgRating: 4.8, vendorSplit: '$3,500',
    reviews: [
      { eventName: 'Smith-Johnson Wedding', date: 'Oct 2026', rating: 5, comment: 'Exceptional service. Handled the last-minute dietary changes flawlessly.' },
      { eventName: 'Davis Anniversary', date: 'Sep 2026', rating: 4.5, comment: 'Great food, slightly late on dessert setup.' },
    ],
    contractStatus: 'signed', lastEvent: 'Smith-Johnson Wedding', nextEvent: 'Davis Gala',
  },
  {
    id: 'v2', name: 'Grand Estate Venue', role: 'Venue', tier: 'Verified', color: 'bg-blue-500',
    email: 'events@grandestate.com', phone: '555-0202', location: 'Harrison, NY',
    eventsCompleted: 8, avgRating: 4.6,
    reviews: [
      { eventName: 'TechCorp Summit', date: 'Nov 2026', rating: 4.5, comment: 'Beautiful space. AV equipment needed upgrading.' },
    ],
    contractStatus: 'signed', lastEvent: 'TechCorp Summit',
  },
  {
    id: 'v3', name: 'DJ Marcus', role: 'Lead DJ', tier: 'Staff', color: 'bg-indigo-500',
    email: 'marcus@zyntune.com', phone: '555-0203',
    eventsCompleted: 22, avgRating: 4.9,
    reviews: [
      { eventName: 'Smith-Johnson Wedding', date: 'Oct 2026', rating: 5, comment: 'Perfect transitions. Read the room beautifully.' },
      { eventName: 'Summer Vibes Festival', date: 'Jul 2026', rating: 5, comment: 'High energy, crowd loved it.' },
      { eventName: 'Davis Anniversary', date: 'Sep 2026', rating: 4.8, comment: 'Nailed the vintage playlist.' },
    ],
    contractStatus: 'none', lastEvent: 'Davis Anniversary', nextEvent: 'Smith-Johnson Wedding',
  },
  {
    id: 'v4', name: 'Bloom Florals', role: 'Floral Design', tier: 'Pending', color: 'bg-rose-500',
    email: 'orders@bloomflorals.com', location: 'Brooklyn, NY',
    eventsCompleted: 3, avgRating: 4.2,
    reviews: [
      { eventName: 'Smith-Johnson Wedding', date: 'Oct 2026', rating: 4, comment: 'Beautiful arrangements but installation ran 20 min late.' },
    ],
    contractStatus: 'sent', nextEvent: 'Smith-Johnson Wedding',
  },
  {
    id: 'v5', name: 'Lumina Pro Audio', role: 'AV & Lighting', tier: 'Verified', color: 'bg-purple-500',
    email: 'info@luminapro.com', phone: '555-0205', location: 'Manhattan, NY',
    eventsCompleted: 6, avgRating: 4.7,
    reviews: [
      { eventName: 'TechCorp Summit', date: 'Nov 2026', rating: 4.8, comment: 'Flawless AV setup. Stage lighting was spectacular.' },
    ],
    contractStatus: 'viewed', nextEvent: 'Summer Vibes Festival',
  },
  {
    id: 'v6', name: 'Sweet Surrender Bakery', role: 'Desserts & Cake', tier: 'Preferred', color: 'bg-pink-500',
    email: 'hello@sweetsurrender.com', phone: '555-0206',
    eventsCompleted: 9, avgRating: 4.9,
    reviews: [
      { eventName: 'Davis Anniversary', date: 'Sep 2026', rating: 5, comment: 'Cake was a masterpiece. Guests were in awe.' },
    ],
    contractStatus: 'signed', lastEvent: 'Davis Anniversary',
  },
];

const VENDOR_COLORS = ['bg-emerald-500', 'bg-blue-500', 'bg-indigo-500', 'bg-rose-500', 'bg-purple-500', 'bg-pink-500', 'bg-amber-500', 'bg-sky-500'];

function uiVendorToVendor(v: UIVendor, idx: number): Vendor {
  return {
    id: v.id, name: v.name, role: v.category, tier: 'Pending', color: VENDOR_COLORS[idx % VENDOR_COLORS.length],
    email: v.email, phone: v.phone || undefined, location: undefined,
    eventsCompleted: 0, avgRating: v.rating ?? 0, reviews: [], contractStatus: 'none',
  };
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const tierConfig: Record<VendorTier, { color: string; bg: string; border: string }> = {
  Preferred: { color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
  Verified:  { color: 'text-blue-400',    bg: 'bg-blue-500/10',    border: 'border-blue-500/20' },
  Staff:     { color: 'text-indigo-400',   bg: 'bg-indigo-500/10',  border: 'border-indigo-500/20' },
  Pending:   { color: 'text-amber-400',    bg: 'bg-amber-500/10',   border: 'border-amber-500/20' },
  Archived:  { color: 'text-zinc-400',     bg: 'bg-zinc-500/10',    border: 'border-zinc-500/20' },
};

const contractConfig: Record<ContractStatus, { label: string; color: string; bg: string; border: string }> = {
  signed:  { label: 'Signed',  color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
  sent:    { label: 'Sent',    color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/20' },
  viewed:  { label: 'Viewed',  color: 'text-blue-400',    bg: 'bg-blue-500/10',    border: 'border-blue-500/20' },
  expired: { label: 'Expired', color: 'text-red-400',     bg: 'bg-red-500/10',     border: 'border-red-500/20' },
  none:    { label: 'N/A',     color: 'text-zinc-500',    bg: 'bg-zinc-500/10',    border: 'border-zinc-500/20' },
};

function StarRating({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'lg' }) {
  const sizeClass = size === 'lg' ? 'w-4 h-4' : 'w-3 h-3';
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i}
          className={`${sizeClass} ${i <= Math.round(rating) ? 'text-amber-400 fill-amber-400' : 'text-zinc-700'}`}
        />
      ))}
      <span className={`ml-1 font-black tabular-nums ${size === 'lg' ? 'text-sm text-white' : 'text-[10px] text-zinc-400'}`}>
        {rating.toFixed(1)}
      </span>
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────

export default function VendorsPage() {
  const { addToast } = useAppStore();
  const { vendors: hookVendors, loading, usingMockData, addVendor, updateVendor, removeVendor } = useVendors();
  const [search, setSearch]         = useState('');
  const [tierFilter, setTierFilter]  = useState<VendorTier | 'All'>('All');
  const [expanded, setExpanded]      = useState<string | null>(null);
  const [addOpen, setAddOpen]        = useState(false);
  const [editVendor, setEditVendor]  = useState<Vendor | null>(null);
  const [unassignId, setUnassignId]  = useState<string | null>(null);
  const [unassignNote, setUnassignNote] = useState('');

  // Map hook data → rich Vendor type; use rich mock when usingMockData
  const vendors = useMemo(() => {
    if (usingMockData) return RICH_VENDORS;
    return hookVendors.map((v, i) => uiVendorToVendor(v, i));
  }, [hookVendors, usingMockData]);

  const handleVendorSaved = (updated: Pick<Vendor, 'id' | 'name' | 'role' | 'email' | 'phone' | 'location' | 'vendorSplit'>) => {
    updateVendor(updated.id, { name: updated.name, category: updated.role, email: updated.email, phone: updated.phone ?? '' });
  };

  const handleUnassign = (vendorId: string) => {
    const v = vendors.find(v => v.id === vendorId);
    if (!v) return;
    addToast(`${v.name} unassigned from this event. Notification sent.`, 'success');
    setUnassignId(null);
    setUnassignNote('');
    // In production: remove from event-vendor join table
  };

  const handleSendLink = (vendor: Vendor) => {
    const link = `https://zyntune.site/v/${vendor.id}/portal`;
    navigator.clipboard?.writeText(link).catch(() => {});
    addToast(`🔗 Vendor link for ${vendor.name} copied to clipboard.`, 'success');
  };

  const handleVendorAdded = (v: { id: string; name: string; category: string; email: string; phone?: string; location?: string; tier: string; notes?: string }) => {
    addVendor({ name: v.name, category: v.category, email: v.email, phone: v.phone ?? '', notes: v.notes ?? '', status: 'pending' });
  };

  const filtered = vendors.filter(v => {
    const matchSearch = v.name.toLowerCase().includes(search.toLowerCase()) ||
                        v.role.toLowerCase().includes(search.toLowerCase());
    const matchTier   = tierFilter === 'All' || v.tier === tierFilter;
    return matchSearch && matchTier;
  });

  const avgOverall = vendors.length > 0 ? vendors.reduce((s, v) => s + v.avgRating, 0) / vendors.length : 0;

  return (
    <>
      <AddVendorSlideOver open={addOpen} onClose={() => setAddOpen(false)} onAdded={handleVendorAdded} />
      <EditVendorSlideOver open={!!editVendor} vendor={editVendor} onClose={() => setEditVendor(null)} onSaved={handleVendorSaved} />

      {/* Unassign Confirm Modal */}
      <AnimatePresence>
        {unassignId && (() => {
          const v = vendors.find(v => v.id === unassignId);
          return (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={() => setUnassignId(null)}>
              <motion.div initial={{ scale: 0.95, y: 8 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 8 }}
                className="bg-[#111] border border-white/10 rounded-2xl p-6 max-w-sm w-full mx-4 shadow-2xl" onClick={e => e.stopPropagation()}>
                <h3 className="text-base font-black text-white mb-1">Unassign Vendor?</h3>
                <p className="text-xs text-zinc-500 mb-4">Remove <span className="text-white font-bold">{v?.name}</span> from this event. They will be notified.</p>
                <textarea value={unassignNote} onChange={e => setUnassignNote(e.target.value)}
                  placeholder="Optional reason / note to vendor…"
                  rows={3}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/50 resize-none mb-4" />
                <div className="flex gap-2">
                  <button onClick={() => handleUnassign(unassignId)}
                    className="flex-1 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-400 rounded-xl text-sm font-bold transition-all">
                    Unassign
                  </button>
                  <button onClick={() => setUnassignId(null)}
                    className="flex-1 py-2 bg-white/5 hover:bg-white/10 text-zinc-300 rounded-xl text-sm font-medium transition-all border border-white/10">
                    Cancel
                  </button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
      <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-3">
            <Users className="w-8 h-8 text-purple-400" />
            Vendors & Staff
          </h1>
          <p className="text-zinc-400 mt-1">Manage your professional network and agency team.</p>
        </div>
        <button onClick={() => setAddOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-indigo-500/25">
          <UserPlus className="w-4 h-4" />
          Add New
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Vendors', value: vendors.length, color: 'text-indigo-400' },
          { label: 'Preferred',     value: vendors.filter(v => v.tier === 'Preferred').length, color: 'text-emerald-400' },
          { label: 'Avg. Rating',   value: avgOverall.toFixed(1), color: 'text-amber-400' },
          { label: 'Pending Contracts', value: vendors.filter(v => v.contractStatus === 'sent' || v.contractStatus === 'viewed').length, color: 'text-blue-400' },
        ].map((kpi, i) => (
          <motion.div key={kpi.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="p-4 rounded-2xl border border-white/10 bg-white/5 text-center">
            <p className={`text-2xl font-black ${kpi.color}`}>{kpi.value}</p>
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">{kpi.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search vendors, staff, or specialties..."
            className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-zinc-500 shrink-0" />
          {(['All', 'Preferred', 'Verified', 'Staff', 'Pending'] as const).map(t => (
            <button key={t} onClick={() => setTierFilter(t)}
              className={`px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all border ${
                tierFilter === t
                  ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300'
                  : 'bg-transparent border-white/10 text-zinc-500 hover:border-white/20'
              }`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Zynn AI Scout */}
      <div className="p-6 border border-indigo-500/20 rounded-2xl bg-indigo-500/5 backdrop-blur-sm relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-4">
          <LogoIcon className="w-6 h-6 text-indigo-400 opacity-20 group-hover:opacity-100 transition-opacity" />
        </div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Bot className="w-5 h-5 text-indigo-400" />
              Zynn AI Scout
            </h3>
            <p className="text-sm text-zinc-400 max-w-xl">
              I&apos;ve identified a gap in your &quot;Lighting & AV&quot; coverage for the October season.
              Based on your budget and preferred brand style, I recommend reaching out to <span className="text-indigo-400 font-bold">Lumina Pro Audio</span>.
            </p>
          </div>
          <button className="px-6 py-2 bg-indigo-500 hover:bg-indigo-400 text-white rounded-lg text-sm font-bold transition-all shadow-lg shadow-indigo-500/20 whitespace-nowrap">
            Scout Details
          </button>
        </div>
      </div>

      {/* Vendor Cards */}
      <div className="space-y-3">
        {filtered.map((vendor, vi) => {
          const tc = tierConfig[vendor.tier];
          const cc = contractConfig[vendor.contractStatus];
          const isExpanded = expanded === vendor.id;

          return (
            <motion.div key={vendor.id}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: vi * 0.04 }}
              className="border border-white/10 rounded-2xl bg-white/5 overflow-hidden hover:border-white/15 transition-all">

              {/* Vendor Row */}
              <button onClick={() => setExpanded(isExpanded ? null : vendor.id)}
                className="w-full flex items-center justify-between p-5 text-left group">
                <div className="flex items-center gap-4 min-w-0">
                  <div className={`w-12 h-12 rounded-full ${vendor.color}/20 flex items-center justify-center text-xl font-bold ${vendor.color.replace('bg-', 'text-')} shrink-0`}>
                    {vendor.name[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white group-hover:text-indigo-400 transition-colors truncate">{vendor.name}</p>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <span className="text-[10px] text-zinc-500">{vendor.role}</span>
                      <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md border ${tc.color} ${tc.bg} ${tc.border}`}>
                        {vendor.tier}
                      </span>
                      <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md border ${cc.color} ${cc.bg} ${cc.border}`}>
                        <FileText className="w-2 h-2 inline mr-0.5" />{cc.label}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <div className="hidden sm:block">
                    <StarRating rating={vendor.avgRating} />
                    <p className="text-[9px] text-zinc-600 mt-0.5 text-right">{vendor.eventsCompleted} events</p>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-zinc-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                </div>
              </button>

              {/* Expanded Detail */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden">
                    <div className="px-5 pb-5 space-y-4">
                      {/* Contact Info */}
                      <div className="flex flex-wrap gap-4 text-xs text-zinc-400">
                        <span className="flex items-center gap-1.5"><Mail className="w-3 h-3" />{vendor.email}</span>
                        {vendor.phone && <span className="flex items-center gap-1.5"><Phone className="w-3 h-3" />{vendor.phone}</span>}
                        {vendor.location && <span className="flex items-center gap-1.5"><MapPin className="w-3 h-3" />{vendor.location}</span>}
                        {vendor.nextEvent && <span className="flex items-center gap-1.5 text-indigo-400"><Calendar className="w-3 h-3" />Next: {vendor.nextEvent}</span>}
                      </div>

                      {/* Rating & Reviews */}
                      <div className="p-4 bg-black/30 rounded-xl border border-white/5 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <StarRating rating={vendor.avgRating} size="lg" />
                            <span className="text-[10px] text-zinc-500">({vendor.reviews.length} review{vendor.reviews.length !== 1 ? 's' : ''})</span>
                          </div>
                          <button onClick={() => addToast(`Add review for ${vendor.name}`, 'info')}
                            className="flex items-center gap-1 px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 text-amber-400 rounded-lg text-[10px] font-bold transition-all">
                            <Plus className="w-3 h-3" /> Add Review
                          </button>
                        </div>
                        {vendor.reviews.map((review, ri) => (
                          <div key={ri} className="p-3 bg-black/40 rounded-lg border border-white/5 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold text-zinc-400">{review.eventName} · {review.date}</span>
                              <StarRating rating={review.rating} />
                            </div>
                            <p className="text-xs text-zinc-300 italic">&ldquo;{review.comment}&rdquo;</p>
                          </div>
                        ))}
                      </div>

                      {/* Vendor Split */}
                      {vendor.vendorSplit && (
                        <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-black/30 border border-white/5">
                          <span className="text-xs text-zinc-400 flex items-center gap-1.5"><DollarSign className="w-3 h-3 text-emerald-400" /> Vendor Split</span>
                          <span className="text-sm font-black text-emerald-400">{vendor.vendorSplit}</span>
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex gap-2 flex-wrap">
                        <a href={`mailto:${vendor.email}?subject=Re: ${vendor.name} — Event Inquiry`}
                          className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all">
                          <Mail className="w-3 h-3" /> Email
                        </a>
                        {vendor.phone && (
                          <a href={`tel:${vendor.phone}`}
                            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-xl text-xs font-bold transition-all">
                            <Phone className="w-3 h-3" />
                          </a>
                        )}
                        <button onClick={() => setEditVendor(vendor)}
                          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-xl text-xs font-bold transition-all">
                          <Edit2 className="w-3 h-3" /> Edit
                        </button>
                        <button onClick={() => handleSendLink(vendor)}
                          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/20 rounded-xl text-xs font-bold transition-all">
                          <Link2 className="w-3 h-3" /> Vendor Link
                        </button>
                        <a href={`/dashboard/contracts?vendor=${encodeURIComponent(vendor.name)}`}
                          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-xl text-xs font-bold transition-all">
                          <FileText className="w-3 h-3" /> Contracts
                        </a>
                        <button onClick={() => setUnassignId(vendor.id)}
                          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl text-xs font-bold transition-all">
                          <UserMinus className="w-3 h-3" /> Unassign
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
      </div>
    </>
  );
}
