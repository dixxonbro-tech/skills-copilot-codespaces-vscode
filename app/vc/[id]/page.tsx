import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import {
  getVendorById, VENDOR_TYPE_COLORS, getInitials, getAvatarGradient,
} from '@/lib/vendorCommunity';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const vendor = getVendorById(id);
  if (!vendor) return { title: 'Vendor Not Found' };
  return {
    title: `${vendor.businessName} — ${vendor.specialty}`,
    description: vendor.bio.slice(0, 160),
  };
}

function StarRating({ rating, count }: { rating: number; count: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex">
        {[1, 2, 3, 4, 5].map(star => (
          <svg key={star} viewBox="0 0 24 24" fill={star <= Math.round(rating) ? 'currentColor' : 'none'}
            stroke="currentColor" strokeWidth="1.5"
            className={`w-5 h-5 ${star <= Math.round(rating) ? 'text-amber-400' : 'text-zinc-700'}`}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.562.562 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
          </svg>
        ))}
      </div>
      <span className="text-sm font-black text-white">{rating.toFixed(1)}</span>
      <span className="text-sm text-zinc-500">({count} review{count !== 1 ? 's' : ''})</span>
    </div>
  );
}

export default async function VendorProfilePage({ params }: Props) {
  const { id } = await params;
  const vendor = getVendorById(id);

  if (!vendor || vendor.status !== 'approved') {
    notFound();
  }

  const colors = VENDOR_TYPE_COLORS[vendor.specialty];
  const gradient = getAvatarGradient(vendor.id);
  const memberYear = vendor.memberSince ? new Date(vendor.memberSince).getFullYear() : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">

      {/* ── Back ──────────────────────────────────────────────────────── */}
      <Link href="/vc" className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-300 transition-colors">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
          <path d="M19 12H5M12 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Back to Directory
      </Link>

      {/* ── Profile Header ────────────────────────────────────────────── */}
      <div className="p-8 rounded-3xl border border-white/10 bg-white/[0.03] space-y-6">
        <div className="flex flex-col sm:flex-row items-start gap-6">
          {/* Avatar */}
          <div className={`w-24 h-24 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white font-black text-3xl shadow-2xl shrink-0`}>
            {getInitials(vendor.businessName)}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex items-start flex-wrap gap-2">
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-white">{vendor.businessName}</h1>
                <p className="text-zinc-500 text-sm mt-0.5">{vendor.name}</p>
              </div>
              {vendor.verified && (
                <div className="flex items-center gap-1 px-3 py-1 bg-emerald-500/15 border border-emerald-500/25 rounded-full ml-auto sm:ml-2">
                  <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5 text-emerald-400">
                    <path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  <span className="text-xs font-bold text-emerald-400">Verified</span>
                </div>
              )}
            </div>

            <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${colors.bg} ${colors.text} ${colors.border}`}>
              {vendor.specialty}
            </div>

            {vendor.avgRating > 0 && <StarRating rating={vendor.avgRating} count={vendor.reviews.length} />}

            {/* Location + service areas */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 text-zinc-600 shrink-0">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="text-sm text-zinc-400">{vendor.location}</span>
              <span className="text-zinc-700">·</span>
              <span className="text-sm text-zinc-500">Serves: {vendor.serviceAreas.join(', ')}</span>
            </div>
          </div>
        </div>

        {/* Stats bar */}
        <div className="grid grid-cols-3 gap-4 pt-2">
          <div className="text-center p-4 rounded-2xl bg-white/5 border border-white/8">
            <p className="text-2xl font-black text-white">{vendor.eventsCompleted}</p>
            <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold mt-1">Events</p>
          </div>
          <div className="text-center p-4 rounded-2xl bg-white/5 border border-white/8">
            <p className="text-2xl font-black text-amber-400">{vendor.avgRating > 0 ? vendor.avgRating.toFixed(1) : '—'}</p>
            <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold mt-1">Avg Rating</p>
          </div>
          <div className="text-center p-4 rounded-2xl bg-white/5 border border-white/8">
            <p className="text-2xl font-black text-white">{memberYear ?? '—'}</p>
            <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold mt-1">Member Since</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* ── Left Column ───────────────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-8">

          {/* About */}
          <div className="p-6 rounded-3xl border border-white/10 bg-white/[0.03]">
            <h2 className="text-sm font-black text-zinc-400 uppercase tracking-widest mb-4">About</h2>
            <p className="text-zinc-300 leading-relaxed">{vendor.bio}</p>
          </div>

          {/* Services */}
          <div className="p-6 rounded-3xl border border-white/10 bg-white/[0.03]">
            <h2 className="text-sm font-black text-zinc-400 uppercase tracking-widest mb-4">Services Offered</h2>
            <div className="flex flex-wrap gap-2">
              {vendor.services.map(service => (
                <span key={service}
                  className="px-3 py-1.5 text-xs font-bold text-zinc-300 bg-white/6 border border-white/10 rounded-xl">
                  {service}
                </span>
              ))}
            </div>
          </div>

          {/* Service Areas */}
          <div className="p-6 rounded-3xl border border-white/10 bg-white/[0.03]">
            <h2 className="text-sm font-black text-zinc-400 uppercase tracking-widest mb-4">Service Areas</h2>
            <div className="flex flex-wrap gap-2">
              {vendor.serviceAreas.map(area => (
                <span key={area}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-zinc-300 bg-white/6 border border-white/10 rounded-xl">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3 h-3 text-zinc-600">
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {area}
                </span>
              ))}
            </div>
          </div>

          {/* Reviews */}
          <div className="p-6 rounded-3xl border border-white/10 bg-white/[0.03]">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-sm font-black text-zinc-400 uppercase tracking-widest">
                Reviews ({vendor.reviews.length})
              </h2>
              {vendor.avgRating > 0 && (
                <div className="flex items-center gap-1">
                  <span className="text-amber-400 font-black">{vendor.avgRating.toFixed(1)}</span>
                  <span className="text-amber-400">★</span>
                  <span className="text-zinc-500 text-xs">avg</span>
                </div>
              )}
            </div>

            {vendor.reviews.length === 0 ? (
              <p className="text-zinc-600 text-sm text-center py-6">No reviews yet — be the first to work with {vendor.name}!</p>
            ) : (
              <div className="space-y-4">
                {vendor.reviews.map(review => (
                  <div key={review.id} className="p-4 bg-white/[0.03] border border-white/8 rounded-2xl">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-zinc-600 to-zinc-800 flex items-center justify-center text-xs font-black text-zinc-300 shrink-0">
                          {review.plannerName[0]}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white">{review.plannerName}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[10px] text-zinc-500">{review.eventType}</span>
                            <span className="text-zinc-700">·</span>
                            <span className="text-[10px] text-zinc-600">
                              {new Date(review.date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0">
                        {[1,2,3,4,5].map(s => (
                          <span key={s} className={`text-sm ${s <= review.rating ? 'text-amber-400' : 'text-zinc-700'}`}>★</span>
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-zinc-400 leading-relaxed mt-3 italic">&ldquo;{review.comment}&rdquo;</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Right Column — Contact Card ──────────────────────────── */}
        <div className="space-y-5">

          {/* Contact */}
          <div className="p-6 rounded-3xl border border-indigo-500/20 bg-indigo-500/5 space-y-4 sticky top-24">
            <h2 className="text-sm font-black text-indigo-300 uppercase tracking-widest">Contact</h2>

            <a
              href={`mailto:${vendor.contactEmail}`}
              className="flex items-center gap-3 p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/8 transition-colors group"
            >
              <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center shrink-0">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 text-indigo-400">
                  <path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">Email</p>
                <p className="text-sm text-zinc-300 group-hover:text-white truncate transition-colors">{vendor.contactEmail}</p>
              </div>
            </a>

            {vendor.phone && (
              <a
                href={`tel:${vendor.phone}`}
                className="flex items-center gap-3 p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/8 transition-colors group"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 text-emerald-400">
                    <path d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div>
                  <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">Phone</p>
                  <p className="text-sm text-zinc-300 group-hover:text-white transition-colors">{vendor.phone}</p>
                </div>
              </a>
            )}

            {vendor.website && (
              <a
                href={vendor.website} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/8 transition-colors group"
              >
                <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 text-purple-400">
                    <path d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">Website</p>
                  <p className="text-sm text-zinc-300 group-hover:text-white truncate transition-colors">{vendor.website.replace('https://', '')}</p>
                </div>
              </a>
            )}

            {vendor.instagram && (
              <a
                href={`https://instagram.com/${vendor.instagram.replace('@', '')}`} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/8 transition-colors group"
              >
                <div className="w-8 h-8 rounded-lg bg-pink-500/20 flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 text-pink-400">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z" />
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                  </svg>
                </div>
                <div>
                  <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">Instagram</p>
                  <p className="text-sm text-zinc-300 group-hover:text-white transition-colors">{vendor.instagram}</p>
                </div>
              </a>
            )}

            {/* Book via upQue CTA */}
            <div className="pt-2">
              <a
                href={`https://upque.app/login?return=/dashboard/vendors`}
                className="w-full flex items-center justify-center gap-2 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20"
              >
                Book via upQue
              </a>
              <p className="text-[10px] text-center text-zinc-600 mt-2">Planners can add this vendor directly in upQue</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
