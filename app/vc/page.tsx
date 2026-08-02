import type { Metadata } from 'next';
import Link from 'next/link';
import {
  MOCK_VENDORS, VENDOR_TYPES, US_METROS, VENDOR_TYPE_COLORS,
  getApprovedVendors, getInitials, getAvatarGradient, renderStars,
  type VendorType,
} from '@/lib/vendorCommunity';

export const metadata: Metadata = {
  title: 'Vendor Community — Find Event Professionals',
  description: 'Discover vetted photographers, DJs, caterers, florists, venues, and more. The upQue Vendor Community connects event planners with the best professionals in the industry.',
};

const approved = getApprovedVendors();

// Quick-stat numbers
const STATS = [
  { value: `${approved.length}+`, label: 'Verified Vendors' },
  { value: `${VENDOR_TYPES.length}`, label: 'Specialties' },
  { value: `${US_METROS.length - 2}+`, label: 'Markets' },
  { value: '4.8★', label: 'Avg Rating' },
];

export default function VCHomePage() {
  return (
    <>
      {/* ── Hero ──────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden px-4 sm:px-6 pt-20 pb-24">
        {/* Background glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] rounded-full bg-indigo-600/10 blur-[120px]" />
        </div>

        <div className="relative max-w-4xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-indigo-300 text-xs font-bold uppercase tracking-widest">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
            Professional Event Vendor Network
          </div>

          <h1 className="text-5xl sm:text-6xl font-black tracking-tight leading-[1.05]">
            Find the perfect vendor
            <br />
            <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              for every event
            </span>
          </h1>

          <p className="text-xl text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            The upQue Vendor Community is where event planners discover vetted professionals —
            from photographers and DJs to caterers, florists, and venues.
          </p>

          {/* Search bar */}
          <div className="max-w-2xl mx-auto">
            <form action="/vc/browse" method="GET" className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                name="q"
                placeholder="Search by name, specialty, or city…"
                className="flex-1 bg-white/6 border border-white/15 rounded-2xl px-5 py-4 text-base text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 focus:bg-white/8 transition-all"
              />
              <button
                type="submit"
                className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-base font-bold transition-all shadow-lg shadow-indigo-500/25 whitespace-nowrap"
              >
                Search Vendors
              </button>
            </form>
          </div>

          {/* Quick category chips */}
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {(['Photography & Videography', 'DJ & Music', 'Catering & Bar', 'Florals & Décor', 'Venue', 'AV & Lighting'] as VendorType[]).map(type => {
              const colors = VENDOR_TYPE_COLORS[type];
              return (
                <Link
                  key={type}
                  href={`/vc/browse?type=${encodeURIComponent(type)}`}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all hover:opacity-80 ${colors.bg} ${colors.text} ${colors.border}`}
                >
                  {type}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Stats strip */}
        <div className="max-w-3xl mx-auto mt-16 grid grid-cols-2 sm:grid-cols-4 gap-4">
          {STATS.map(stat => (
            <div key={stat.label} className="text-center p-4 rounded-2xl border border-white/8 bg-white/[0.03]">
              <p className="text-2xl font-black text-white">{stat.value}</p>
              <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest mt-1">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Vendor Grid ───────────────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-24">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-black text-white">Featured Vendors</h2>
            <p className="text-zinc-500 text-sm mt-1">Verified event professionals ready to make your event unforgettable</p>
          </div>
          <Link
            href="/vc/browse"
            className="text-sm font-bold text-indigo-400 hover:text-indigo-300 transition-colors flex items-center gap-1"
          >
            View all →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {approved.map(vendor => {
            const colors = VENDOR_TYPE_COLORS[vendor.specialty];
            const gradient = getAvatarGradient(vendor.id);
            const topReview = vendor.reviews[0];

            return (
              <Link
                key={vendor.id}
                href={`/vc/${vendor.id}`}
                className="group flex flex-col bg-white/[0.03] border border-white/8 rounded-3xl overflow-hidden hover:border-white/15 hover:bg-white/[0.05] transition-all duration-200"
              >
                {/* Card Header */}
                <div className="relative p-6 pb-4">
                  {vendor.verified && (
                    <div className="absolute top-4 right-4 flex items-center gap-1 px-2 py-1 bg-emerald-500/15 border border-emerald-500/25 rounded-full">
                      <svg viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3 text-emerald-400">
                        <path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                      <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Verified</span>
                    </div>
                  )}

                  <div className="flex items-start gap-4">
                    {/* Avatar */}
                    <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white font-black text-lg shrink-0 shadow-lg`}>
                      {getInitials(vendor.businessName)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-black text-white text-base leading-tight truncate group-hover:text-indigo-200 transition-colors">
                        {vendor.businessName}
                      </h3>
                      <p className="text-xs text-zinc-500 mt-0.5">{vendor.name}</p>
                      <div className={`inline-flex items-center mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold border ${colors.bg} ${colors.text} ${colors.border}`}>
                        {vendor.specialty}
                      </div>
                    </div>
                  </div>

                  {/* Location */}
                  <div className="flex items-center gap-1.5 mt-3">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5 text-zinc-600 shrink-0">
                      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="text-xs text-zinc-500">{vendor.location}</span>
                  </div>
                </div>

                {/* Stats */}
                <div className="px-6 pb-4 flex items-center gap-4">
                  <div className="flex items-center gap-1">
                    <span className="text-amber-400 text-sm">{'★'.repeat(Math.round(vendor.avgRating))}</span>
                    <span className="text-sm font-bold text-white">{vendor.avgRating.toFixed(1)}</span>
                    <span className="text-xs text-zinc-600">({vendor.reviews.length})</span>
                  </div>
                  <div className="w-px h-4 bg-white/10" />
                  <span className="text-xs text-zinc-500">{vendor.eventsCompleted} events</span>
                </div>

                {/* Top review quote */}
                {topReview && (
                  <div className="mx-6 mb-5 p-3 bg-white/[0.03] border border-white/8 rounded-xl">
                    <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2 italic">
                      &ldquo;{topReview.comment}&rdquo;
                    </p>
                    <p className="text-[10px] text-zinc-600 mt-1.5 font-bold">— {topReview.plannerName} · {topReview.eventType}</p>
                  </div>
                )}

                {/* Footer */}
                <div className="mt-auto px-6 py-4 border-t border-white/6 flex items-center justify-between">
                  <div className="flex gap-1 flex-wrap">
                    {vendor.serviceAreas.slice(0, 2).map(area => (
                      <span key={area} className="text-[10px] text-zinc-600 px-2 py-0.5 bg-white/5 rounded-md">{area}</span>
                    ))}
                    {vendor.serviceAreas.length > 2 && (
                      <span className="text-[10px] text-zinc-600 px-2 py-0.5 bg-white/5 rounded-md">+{vendor.serviceAreas.length - 2}</span>
                    )}
                  </div>
                  <span className="text-xs font-bold text-indigo-400 group-hover:text-indigo-300 transition-colors">View Profile →</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ── Vendor Types Grid ─────────────────────────────────────────── */}
      <section className="border-t border-white/8 bg-white/[0.015] py-24 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black text-white">Browse by Specialty</h2>
            <p className="text-zinc-500 mt-2">Find exactly the kind of professional you need</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {(VENDOR_TYPES.filter(t => t !== 'Other') as VendorType[]).map(type => {
              const colors = VENDOR_TYPE_COLORS[type];
              const count = approved.filter(v => v.specialty === type).length;
              return (
                <Link
                  key={type}
                  href={`/vc/browse?type=${encodeURIComponent(type)}`}
                  className={`group p-4 rounded-2xl border text-center hover:opacity-90 transition-all ${colors.bg} ${colors.border}`}
                >
                  <p className={`text-xs font-bold leading-tight ${colors.text}`}>{type}</p>
                  {count > 0 && (
                    <p className="text-[10px] text-zinc-600 mt-1 font-bold">{count} listed</p>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Join CTA ──────────────────────────────────────────────────── */}
      <section className="py-24 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto text-center">
          <div className="p-10 rounded-3xl border border-indigo-500/20 bg-gradient-to-b from-indigo-500/10 to-purple-500/5 relative overflow-hidden">
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[400px] h-[200px] rounded-full bg-indigo-600/10 blur-[80px]" />
            </div>
            <div className="relative space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/20 border border-indigo-500/30 rounded-full text-indigo-300 text-xs font-bold uppercase tracking-widest">
                Are you a vendor?
              </div>
              <h2 className="text-3xl font-black text-white">Build your professional profile</h2>
              <p className="text-zinc-400 leading-relaxed max-w-lg mx-auto">
                Get discovered by hundreds of event planners. Create your free vendor profile in minutes — 
                showcase your work, collect reviews from real events, and grow your business.
              </p>
              <Link
                href="/vc/join"
                className="inline-flex items-center gap-2 px-8 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-base font-bold transition-all shadow-lg shadow-indigo-500/25"
              >
                Create Your Profile — It&apos;s Free
              </Link>
              <p className="text-xs text-zinc-600">No upQue subscription required. Your profile is reviewed within 48 hours.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
