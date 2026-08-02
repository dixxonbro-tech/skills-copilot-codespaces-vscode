// lib/vendorCommunity.ts — Type definitions, constants & mock data for vc.upque.app

// ── Types ─────────────────────────────────────────────────────────────────────

export type VendorStatus = 'pending' | 'approved' | 'rejected';

export type VendorType =
  | 'Photography & Videography'
  | 'DJ & Music'
  | 'Live Band'
  | 'Catering & Bar'
  | 'Florals & Décor'
  | 'Venue'
  | 'Wedding Planning'
  | 'Event Coordination'
  | 'AV & Lighting'
  | 'Transportation'
  | 'Hair & Makeup'
  | 'Wedding Cake & Desserts'
  | 'Officiant'
  | 'Photo Booth'
  | 'Invitations & Stationery'
  | 'Security'
  | 'Tent & Rentals'
  | 'Other';

export interface VendorReview {
  id: string;
  plannerName: string;
  plannerAvatar?: string;
  eventType: string;
  rating: number;       // 1–5
  comment: string;
  date: string;         // ISO date string
}

export interface VendorProfile {
  id: string;
  status: VendorStatus;
  name: string;
  businessName: string;
  specialty: VendorType;
  bio: string;
  location: string;     // e.g. "Los Angeles, CA"
  serviceAreas: string[]; // e.g. ["Los Angeles", "Orange County", "San Diego"]
  services: string[];   // e.g. ["Wedding Photography", "Engagement Shoots", "RAW Files"]
  avatarUrl?: string;
  coverUrl?: string;
  gallery: string[];    // up to 6 image URLs
  eventsCompleted: number;
  avgRating: number;
  reviews: VendorReview[];
  contactEmail: string;
  website?: string;
  instagram?: string;
  phone?: string;
  memberSince: string;  // ISO date string
  verified: boolean;
  submittedAt: string;  // for admin queue sorting
}

// ── Constants ─────────────────────────────────────────────────────────────────

export const VENDOR_TYPES: VendorType[] = [
  'Photography & Videography',
  'DJ & Music',
  'Live Band',
  'Catering & Bar',
  'Florals & Décor',
  'Venue',
  'Wedding Planning',
  'Event Coordination',
  'AV & Lighting',
  'Transportation',
  'Hair & Makeup',
  'Wedding Cake & Desserts',
  'Officiant',
  'Photo Booth',
  'Invitations & Stationery',
  'Security',
  'Tent & Rentals',
  'Other',
];

export const US_METROS: string[] = [
  // California
  'Los Angeles', 'San Diego', 'Orange County', 'San Francisco Bay Area',
  'Sacramento', 'Inland Empire', 'Palm Springs',
  // New York
  'New York City', 'Long Island', 'Westchester', 'Hudson Valley',
  // Texas
  'Dallas / Fort Worth', 'Houston', 'Austin', 'San Antonio',
  // Florida
  'Miami', 'Orlando', 'Tampa Bay', 'Fort Lauderdale',
  // Illinois
  'Chicago', 'Naperville',
  // Nevada
  'Las Vegas', 'Reno',
  // Georgia
  'Atlanta',
  // Arizona
  'Phoenix', 'Scottsdale',
  // Washington
  'Seattle',
  // Colorado
  'Denver',
  // North Carolina
  'Charlotte', 'Raleigh',
  // Massachusetts
  'Boston',
  // Virginia
  'Washington DC Metro',
  // Pennsylvania
  'Philadelphia',
  // Ohio
  'Columbus', 'Cleveland',
  // Michigan
  'Detroit',
  // Minnesota
  'Minneapolis',
  // Oregon
  'Portland',
  // Hawaii
  'Honolulu',
  // National
  'Available Nationwide',
  'Available for Destination Events',
];

export const VENDOR_TYPE_COLORS: Record<VendorType, { bg: string; text: string; border: string }> = {
  'Photography & Videography': { bg: 'bg-violet-500/15', text: 'text-violet-300', border: 'border-violet-500/25' },
  'DJ & Music':               { bg: 'bg-purple-500/15',  text: 'text-purple-300',  border: 'border-purple-500/25'  },
  'Live Band':                 { bg: 'bg-fuchsia-500/15', text: 'text-fuchsia-300', border: 'border-fuchsia-500/25' },
  'Catering & Bar':            { bg: 'bg-amber-500/15',   text: 'text-amber-300',   border: 'border-amber-500/25'   },
  'Florals & Décor':           { bg: 'bg-rose-500/15',    text: 'text-rose-300',    border: 'border-rose-500/25'    },
  'Venue':                     { bg: 'bg-blue-500/15',    text: 'text-blue-300',    border: 'border-blue-500/25'    },
  'Wedding Planning':          { bg: 'bg-pink-500/15',    text: 'text-pink-300',    border: 'border-pink-500/25'    },
  'Event Coordination':        { bg: 'bg-indigo-500/15',  text: 'text-indigo-300',  border: 'border-indigo-500/25'  },
  'AV & Lighting':             { bg: 'bg-cyan-500/15',    text: 'text-cyan-300',    border: 'border-cyan-500/25'    },
  'Transportation':            { bg: 'bg-sky-500/15',     text: 'text-sky-300',     border: 'border-sky-500/25'     },
  'Hair & Makeup':             { bg: 'bg-orange-500/15',  text: 'text-orange-300',  border: 'border-orange-500/25'  },
  'Wedding Cake & Desserts':   { bg: 'bg-red-500/15',     text: 'text-red-300',     border: 'border-red-500/25'     },
  'Officiant':                 { bg: 'bg-teal-500/15',    text: 'text-teal-300',    border: 'border-teal-500/25'    },
  'Photo Booth':               { bg: 'bg-lime-500/15',    text: 'text-lime-300',    border: 'border-lime-500/25'    },
  'Invitations & Stationery':  { bg: 'bg-emerald-500/15', text: 'text-emerald-300', border: 'border-emerald-500/25' },
  'Security':                  { bg: 'bg-zinc-500/15',    text: 'text-zinc-300',    border: 'border-zinc-500/25'    },
  'Tent & Rentals':            { bg: 'bg-yellow-500/15',  text: 'text-yellow-300',  border: 'border-yellow-500/25'  },
  'Other':                     { bg: 'bg-zinc-500/15',    text: 'text-zinc-400',    border: 'border-zinc-500/25'    },
};

// ── Mock Data ─────────────────────────────────────────────────────────────────

export const MOCK_VENDORS: VendorProfile[] = [
  {
    id: 'v001',
    status: 'approved',
    name: 'Marcus Johnson',
    businessName: 'MJ Photography',
    specialty: 'Photography & Videography',
    bio: 'Capturing the moments that matter most for over 12 years. I specialize in cinematic wedding photography and documentary-style storytelling that lets you relive your day for decades to come. Every couple deserves images as unique as their love story.',
    location: 'Los Angeles, CA',
    serviceAreas: ['Los Angeles', 'Orange County', 'San Diego', 'Palm Springs'],
    services: ['Wedding Photography', 'Engagement Sessions', 'Bridal Portraits', 'Same-Day Edits', 'Videography', 'RAW Files', 'Online Gallery'],
    avatarUrl: '',
    coverUrl: '',
    gallery: [],
    eventsCompleted: 187,
    avgRating: 4.9,
    reviews: [
      { id: 'r1', plannerName: 'Sarah T.', eventType: 'Wedding', rating: 5, comment: 'Marcus captured our day perfectly. Every photo was stunning and delivered ahead of schedule. Absolutely recommend!', date: '2026-05-14' },
      { id: 'r2', plannerName: 'Jordan K.', eventType: 'Wedding', rating: 5, comment: 'Cinematic, emotional, and breathtaking. Our guests still comment on the photos months later.', date: '2026-03-28' },
      { id: 'r3', plannerName: 'Priya M.', eventType: 'Corporate Event', rating: 4, comment: 'Very professional and delivered great results. Would hire again for our next event.', date: '2025-11-02' },
    ],
    contactEmail: 'marcus@mjphotography.com',
    website: 'https://mjphotography.com',
    instagram: '@mjphoto',
    memberSince: '2025-01-15',
    verified: true,
    submittedAt: '2025-01-14T10:00:00Z',
  },
  {
    id: 'v002',
    status: 'approved',
    name: 'DJ Reece Williams',
    businessName: 'Reece Audio',
    specialty: 'DJ & Music',
    bio: 'High-energy DJ with 9 years of experience across weddings, corporate galas, and club events. My reads on the crowd are legendary — from first dance ballads to peak-hour bangers, I keep your event moving from start to finish.',
    location: 'Dallas, TX',
    serviceAreas: ['Dallas / Fort Worth', 'Austin', 'Houston', 'San Antonio'],
    services: ['Wedding DJ', 'Corporate Events', 'MC Services', 'Custom Playlists', 'Sound System', 'Intelligent Lighting', 'Uplighting'],
    avatarUrl: '',
    coverUrl: '',
    gallery: [],
    eventsCompleted: 312,
    avgRating: 4.8,
    reviews: [
      { id: 'r4', plannerName: 'Emily R.', eventType: 'Wedding', rating: 5, comment: 'Reece had the dance floor packed all night. He read the room perfectly and even learned our special requests last minute.', date: '2026-06-01' },
      { id: 'r5', plannerName: 'David L.', eventType: 'Corporate Gala', rating: 5, comment: 'Professional, timely, and absolute banger setlist. Our CEO was impressed — high praise!', date: '2026-04-10' },
    ],
    contactEmail: 'reece@reeceaudio.com',
    instagram: '@reeceaudio',
    memberSince: '2025-02-20',
    verified: true,
    submittedAt: '2025-02-19T14:30:00Z',
  },
  {
    id: 'v003',
    status: 'approved',
    name: 'Isabella Montez',
    businessName: 'Bloom & Co.',
    specialty: 'Florals & Décor',
    bio: 'Luxury floral design studio specializing in lush, romantic arrangements that transform venues into dreamscapes. From intimate elopements to grand ballroom galas, we create immersive floral environments that tell your unique story.',
    location: 'Miami, FL',
    serviceAreas: ['Miami', 'Fort Lauderdale', 'Orlando', 'Palm Beach'],
    services: ['Bridal Bouquets', 'Ceremony Arches', 'Reception Centerpieces', 'Floral Installations', 'Boutonnières', 'Venue Transformation', 'Same-Day Setup'],
    avatarUrl: '',
    coverUrl: '',
    gallery: [],
    eventsCompleted: 94,
    avgRating: 5.0,
    reviews: [
      { id: 'r6', plannerName: 'Ana G.', eventType: 'Wedding', rating: 5, comment: 'Bloom & Co. turned our venue into an absolute fairytale. Guests were speechless. Worth every penny.', date: '2026-07-12' },
      { id: 'r7', plannerName: 'Michelle P.', eventType: 'Quinceañera', rating: 5, comment: 'Isabella understood the vision immediately. The arrangements were even more beautiful than what we discussed.', date: '2026-05-05' },
    ],
    contactEmail: 'hello@bloomandco.com',
    website: 'https://bloomandco.com',
    instagram: '@bloomandco',
    memberSince: '2025-03-08',
    verified: true,
    submittedAt: '2025-03-07T09:00:00Z',
  },
  {
    id: 'v004',
    status: 'approved',
    name: 'Chef Antoine Dubois',
    businessName: 'Maison Catering',
    specialty: 'Catering & Bar',
    bio: 'Classically trained executive chef bringing fine dining standards to your event. We offer full-service catering from elegant plated dinners to interactive food stations, complete with a curated craft cocktail program.',
    location: 'New York City, NY',
    serviceAreas: ['New York City', 'Long Island', 'Westchester', 'Hudson Valley'],
    services: ['Plated Dinner', 'Buffet Service', 'Cocktail Hour', 'Full Bar', 'Craft Cocktails', 'Dietary-Inclusive Menus', 'On-Site Chef'],
    avatarUrl: '',
    coverUrl: '',
    gallery: [],
    eventsCompleted: 156,
    avgRating: 4.7,
    reviews: [
      { id: 'r8', plannerName: 'Camille N.', eventType: 'Corporate Dinner', rating: 5, comment: 'Exceptional food, impeccable service. Our clients were blown away. Chef Antoine is the real deal.', date: '2026-06-20' },
      { id: 'r9', plannerName: 'Thomas W.', eventType: 'Wedding', rating: 4, comment: 'Delicious food and professional staff. Slight delay on the second course but overall excellent experience.', date: '2026-04-30' },
    ],
    contactEmail: 'antoine@maisoncatering.com',
    website: 'https://maisoncatering.com',
    memberSince: '2025-04-01',
    verified: true,
    submittedAt: '2025-03-31T16:00:00Z',
  },
  {
    id: 'v005',
    status: 'approved',
    name: 'Aria Sound & Vision',
    businessName: 'Aria AV Productions',
    specialty: 'AV & Lighting',
    bio: 'Full-scale AV and production company specializing in corporate conferences, galas, and large-scale events. We bring broadcast-quality production values to every stage — from intimate board meetings to 2,000-person stadium shows.',
    location: 'Las Vegas, NV',
    serviceAreas: ['Las Vegas', 'Los Angeles', 'Phoenix', 'Available Nationwide'],
    services: ['Main Stage Production', 'LED Walls', 'Intelligent Lighting', 'Live Streaming', 'IMAG', 'Sound Systems', 'Corporate AV', 'Broadcast'],
    avatarUrl: '',
    coverUrl: '',
    gallery: [],
    eventsCompleted: 228,
    avgRating: 4.9,
    reviews: [
      { id: 'r10', plannerName: 'Kevin L.', eventType: 'Tech Conference', rating: 5, comment: 'Aria made our conference look like a live television production. Flawless execution, no technical issues.', date: '2026-07-01' },
    ],
    contactEmail: 'book@ariaav.com',
    website: 'https://ariaav.com',
    memberSince: '2025-01-30',
    verified: true,
    submittedAt: '2025-01-29T11:00:00Z',
  },
  {
    id: 'v006',
    status: 'approved',
    name: 'The Monarch Estate',
    businessName: 'Monarch Estate Venue',
    specialty: 'Venue',
    bio: 'A 12-acre private estate venue in the heart of wine country, offering an unmatched backdrop for weddings and corporate retreats. With a restored 1920s manor house, manicured gardens, and a capacity of 300 guests, Monarch Estate is where memories are made.',
    location: 'Napa Valley, CA',
    serviceAreas: ['San Francisco Bay Area', 'Sacramento', 'Los Angeles'],
    services: ['Outdoor Ceremony', 'Indoor Reception', 'Bridal Suite', 'Catering Kitchen', 'On-Site Parking', 'Golf Cart Fleet', 'Overnight Accommodation'],
    avatarUrl: '',
    coverUrl: '',
    gallery: [],
    eventsCompleted: 67,
    avgRating: 4.8,
    reviews: [
      { id: 'r11', plannerName: 'Lauren B.', eventType: 'Wedding', rating: 5, comment: 'We had our dream wedding here. The estate is even more stunning in person and the staff was incredible.', date: '2026-05-22' },
    ],
    contactEmail: 'events@monarchestate.com',
    website: 'https://monarchestate.com',
    memberSince: '2025-05-01',
    verified: false,
    submittedAt: '2025-04-30T10:00:00Z',
  },

  // Pending approval
  {
    id: 'v007',
    status: 'pending',
    name: 'Zara Hudson',
    businessName: 'Zara Hudson Makeup',
    specialty: 'Hair & Makeup',
    bio: 'Celebrity makeup artist with 8 years in editorial, film, and bridal. Specializing in natural, photogenic looks that last all day and photograph beautifully. Available for on-site teams of up to 10 artists.',
    location: 'Atlanta, GA',
    serviceAreas: ['Atlanta', 'Charlotte'],
    services: ['Bridal Makeup', 'Bridesmaid Services', 'Hair Styling', 'Airbrush', 'On-Site Artist Team'],
    avatarUrl: '',
    coverUrl: '',
    gallery: [],
    eventsCompleted: 43,
    avgRating: 0,
    reviews: [],
    contactEmail: 'zara@zarahudson.com',
    instagram: '@zarahudsonglow',
    memberSince: '',
    verified: false,
    submittedAt: '2026-07-28T14:22:00Z',
  },
  {
    id: 'v008',
    status: 'pending',
    name: 'Pacific Fleet Transportation',
    businessName: 'Pacific Fleet',
    specialty: 'Transportation',
    bio: 'Premium event transportation with a fleet of luxury sedans, SUVs, sprinter vans, and vintage Rolls-Royces. We specialize in wedding day logistics, airport transfers, and VIP corporate shuttles.',
    location: 'Los Angeles, CA',
    serviceAreas: ['Los Angeles', 'Orange County', 'San Diego', 'Palm Springs'],
    services: ['Wedding Car', 'Vintage Rolls-Royce', 'Sprinter Shuttle', 'Airport Transfer', 'VIP Escort', 'Hourly Charter'],
    avatarUrl: '',
    coverUrl: '',
    gallery: [],
    eventsCompleted: 201,
    avgRating: 0,
    reviews: [],
    contactEmail: 'book@pacificfleet.com',
    website: 'https://pacificfleet.com',
    memberSince: '',
    verified: false,
    submittedAt: '2026-07-30T08:45:00Z',
  },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

export function getApprovedVendors(): VendorProfile[] {
  return MOCK_VENDORS.filter(v => v.status === 'approved');
}

export function getPendingVendors(): VendorProfile[] {
  return MOCK_VENDORS.filter(v => v.status === 'pending');
}

export function getVendorById(id: string): VendorProfile | undefined {
  return MOCK_VENDORS.find(v => v.id === id);
}

export function renderStars(rating: number): string {
  return '★'.repeat(Math.round(rating)) + '☆'.repeat(5 - Math.round(rating));
}

/** Generate initials avatar text from a business name */
export function getInitials(name: string): string {
  return name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

/** Avatar gradient by id (deterministic) */
export const AVATAR_GRADIENTS = [
  'from-indigo-500 to-purple-600',
  'from-rose-500 to-pink-600',
  'from-amber-500 to-orange-600',
  'from-emerald-500 to-teal-600',
  'from-cyan-500 to-blue-600',
  'from-fuchsia-500 to-violet-600',
];
export function getAvatarGradient(id: string): string {
  const index = id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) % AVATAR_GRADIENTS.length;
  return AVATAR_GRADIENTS[index];
}
