import type { Metadata } from 'next';
import Link from 'next/link';
import {
  MOCK_VENDORS, VENDOR_TYPES, US_METROS, VENDOR_TYPE_COLORS,
  getApprovedVendors, getInitials, getAvatarGradient,
  type VendorType,
} from '@/lib/vendorCommunity';

export const metadata: Metadata = {
  title: 'Browse Vendors',
  description: 'Search and filter event vendors by specialty, location, and rating. Find the perfect professional for your next event.',
};

interface Props {
  searchParams: Promise<{ q?: string; type?: string; area?: string; rating?: string }>;
}

export default async function BrowsePage({ searchParams }: Props) {
  const { q = '', type = '', area = '', rating = '0' } = await searchParams;
  const minRating = parseFloat(rating) || 0;

  const approved = getApprovedVendors();
  const filtered = approved.filter(v => {
    const matchQ = !q || v.businessName.toLowerCase().includes(q.toLowerCase()) ||
      v.name.toLowerCase().includes(q.toLowerCase()) ||
      v.specialty.toLowerCase().includes(q.toLowerCase()) ||
      v.location.toLowerCase().includes(q.toLowerCase());
    const matchType = !type || v.specialty === type;
    const matchArea = !area || v.serviceAreas.some(a => a.toLowerCase().includes(area.toLowerCase())) ||
      v.location.toLowerCase().includes(area.toLowerCase());
    const matchRating = v.avgRating >= minRating;
    return matchQ && matchType && matchArea && matchRating;
  });

  const hasFilters = !!(q || type || area || minRating > 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">

      {/* Header */}
      <div className="mb-10">
        <Link href="/vc" className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-300 transition-colors mb-4">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
            <path d="M19 12H5M12 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Back to Home
        </Link>
        <h1 className="text-3xl font-black text-white">Browse Vendors</h1>
        <p className="text-zinc-500 mt-1">
          {filtered.length} vendor{filtered.length !== 1 ? 's' : ''} found
          {hasFilters ? ' matching your filters' : ' in the network'}
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">

        {/* ── Sidebar Filters ──────────────────────────────────────── */}
        <aside className="w-full lg:w-72 shrink-0">
          <form method="GET" action="/vc/browse" className="space-y-6">

            {/* Search */}
            <div>
              <label className="text-xs font-black text-zinc-500 uppercase tracking-widest">Search</label>
              <input
                type="text" name="q" defaultValue={q}
                placeholder="Name, specialty, city…"
                className="w-full mt-2 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 transition-colors"
              />
            </div>

            {/* Vendor Type */}
            <div>
              <label className="text-xs font-black text-zinc-500 uppercase tracking-widest">Vendor Type</label>
              <div className="mt-2 space-y-1 max-h-64 overflow-y-auto pr-1" style={{ scrollbarWidth: 'thin' }}>
                <label className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-white/5 cursor-pointer transition-colors">
                  <input type="radio" name="type" value="" defaultChecked={!type} className="accent-indigo-500" />
                  <span className="text-sm text-zinc-300">All Types</span>
                </label>
                {VENDOR_TYPES.filter(t => t !== 'Other').map(vType => {
                  const colors = VENDOR_TYPE_COLORS[vType as VendorType];
                  return (
                    <label key={vType} className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-white/5 cursor-pointer transition-colors">
                      <input type="radio" name="type" value={vType} defaultChecked={type === vType} className="accent-indigo-500" />
                      <span className={`text-sm font-medium ${colors.text}`}>{vType}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Service Area */}
            <div>
              <label className="text-xs font-black text-zinc-500 uppercase tracking-widest">Service Area</label>
              <select
                name="area"
                defaultValue={area}
                className="w-full mt-2 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:outline-none focus:border-indigo-500/50 cursor-pointer"
              >
                <option value="" className="bg-zinc-900">Any Location</option>
                {US_METROS.map(metro => (
                  <option key={metro} value={metro} className="bg-zinc-900">{metro}</option>
                ))}
              </select>
            </div>

            {/* Minimum Rating */}
            <div>
              <label className="text-xs font-black text-zinc-500 uppercase tracking-widest">Minimum Rating</label>
              <div className="mt-2 space-y-1">
                {[0, 4, 4.5, 4.8].map(r => (
                  <label key={r} className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-white/5 cursor-pointer transition-colors">
                    <input type="radio" name="rating" value={r} defaultChecked={minRating === r} className="accent-indigo-500" />
                    <span className="text-sm text-zinc-300 flex items-center gap-1">
                      {r === 0 ? 'Any Rating' : (
                        <>
                          <span className="text-amber-400">{'★'.repeat(Math.floor(r))}</span>
                          <span>{r}+</span>
                        </>
                      )}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all"
            >
              Apply Filters
            </button>

            {hasFilters && (
              <Link
                href="/vc/browse"
                className="block text-center text-sm text-zinc-500 hover:text-zinc-300 transition-colors"
              >
                Clear all filters
              </Link>
            )}
          </form>
        </aside>

        {/* ── Results Grid ─────────────────────────────────────────── */}
        <div className="flex-1">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 border border-white/8 rounded-3xl">
              <div className="w-14 h-14 rounded-2xl bg-zinc-800 flex items-center justify-center mb-4">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-7 h-7 text-zinc-600">
                  <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <p className="text-zinc-400 font-bold">No vendors match your filters</p>
              <p className="text-zinc-600 text-sm mt-1">Try broadening your search or clearing filters</p>
              <Link href="/vc/browse" className="mt-4 text-indigo-400 text-sm font-bold hover:text-indigo-300 transition-colors">Clear filters</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {filtered.map(vendor => {
                const colors = VENDOR_TYPE_COLORS[vendor.specialty];
                const gradient = getAvatarGradient(vendor.id);
                const topReview = vendor.reviews[0];

                return (
                  <Link
                    key={vendor.id}
                    href={`/vc/${vendor.id}`}
                    className="group flex flex-col bg-white/[0.03] border border-white/8 rounded-3xl overflow-hidden hover:border-white/15 hover:bg-white/[0.05] transition-all"
                  >
                    <div className="p-5">
                      <div className="flex items-start gap-3">
                        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white font-black text-lg shrink-0 shadow-lg`}>
                          {getInitials(vendor.businessName)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-1">
                            <h3 className="font-black text-white text-sm leading-tight truncate group-hover:text-indigo-200 transition-colors">
                              {vendor.businessName}
                            </h3>
                            {vendor.verified && (
                              <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-emerald-400 shrink-0">
                                <path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                              </svg>
                            )}
                          </div>
                          <div className={`inline-flex mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${colors.bg} ${colors.text} ${colors.border}`}>
                            {vendor.specialty}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 mt-3">
                        <div className="flex items-center gap-1">
                          <span className="text-amber-400 text-xs">{'★'.repeat(Math.round(vendor.avgRating))}</span>
                          <span className="text-xs font-bold text-white">{vendor.avgRating.toFixed(1)}</span>
                        </div>
                        <span className="text-zinc-700">·</span>
                        <span className="text-xs text-zinc-500">{vendor.eventsCompleted} events</span>
                        <span className="text-zinc-700">·</span>
                        <span className="text-xs text-zinc-500">{vendor.location}</span>
                      </div>

                      {topReview && (
                        <p className="text-[11px] text-zinc-500 mt-3 italic line-clamp-2 leading-relaxed">
                          &ldquo;{topReview.comment}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="mt-auto px-5 py-3 border-t border-white/6 flex items-center justify-between">
                      <span className="text-[10px] text-zinc-600">
                        {vendor.serviceAreas.slice(0, 2).join(' · ')}{vendor.serviceAreas.length > 2 ? ` +${vendor.serviceAreas.length - 2}` : ''}
                      </span>
                      <span className="text-xs font-bold text-indigo-400 group-hover:text-indigo-300 transition-colors">Profile →</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
