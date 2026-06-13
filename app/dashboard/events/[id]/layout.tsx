'use client';

/**
 * Event Workspace Layout
 *
 * Wraps all /dashboard/events/[id]/* pages with:
 *   - Event header (name, date, status, back link)
 *   - Horizontal tab bar scoped to THIS event only
 *   - Breadcrumb: Dashboard › Events › [Event Name]
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { use, useEffect } from 'react';
import {
  ArrowLeft, Radio, Edit3, ListOrdered, Users, LayoutGrid,
  Users2, CheckSquare, MessageSquare, Globe, LayoutDashboard,
  Calendar, MapPin, ChevronRight, DollarSign,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';

interface WorkspaceTab {
  name: string;
  slug: string; // relative to /dashboard/events/[id]/
  icon: React.ElementType;
  badge?: string;
  badgeColor?: string;
  roles: string[];
}

const WORKSPACE_TABS: WorkspaceTab[] = [
  { name: 'Overview',      slug: '',             icon: LayoutDashboard, roles: ['Mastermind', 'Coordinator', 'DJ', 'Client', 'Vendor'] },
  { name: 'Live Timeline', slug: 'timeline',     icon: Radio,           badge: 'LIVE', badgeColor: 'rose',    roles: ['Mastermind', 'Coordinator', 'DJ', 'Client', 'Vendor'] },
  { name: 'Run of Show',   slug: 'run-of-show',  icon: ListOrdered,     badge: 'ROS',  badgeColor: 'rose',    roles: ['Mastermind', 'Coordinator', 'DJ'] },
  { name: 'Editor',        slug: 'editor',       icon: Edit3,                                                  roles: ['Mastermind', 'Coordinator'] },
  { name: 'Budget',        slug: 'budget',       icon: DollarSign,                                             roles: ['Mastermind', 'Coordinator', 'Client'] },
  { name: 'Guests',        slug: 'guests',       icon: Users,                                                  roles: ['Mastermind', 'Coordinator', 'Client'] },
  { name: 'Floor Plan',    slug: 'floor-plan',   icon: LayoutGrid,                                             roles: ['Mastermind', 'Coordinator'] },
  { name: 'Vendors',       slug: 'vendors',      icon: Users2,                                                 roles: ['Mastermind', 'Coordinator'] },
  { name: 'Tasks',         slug: 'tasks',        icon: CheckSquare,                                            roles: ['Mastermind', 'Coordinator', 'Vendor'] },
  { name: 'Collab',        slug: 'collab',       icon: MessageSquare,                                          roles: ['Mastermind', 'Coordinator', 'Client'] },
  { name: 'Client Portal', slug: 'portal',       icon: Globe,                                                  roles: ['Mastermind', 'Coordinator', 'Client'] },
];

// Mock event data — replace with Supabase fetch once live
const MOCK_EVENTS: Record<string, { name: string; date: string; time: string; location: string; status: string; type: string }> = {
  '1': { name: 'Smith-Johnson Wedding',  date: 'Oct 15, 2026', time: '4:00 PM',  location: 'The Grand Estate, NY', status: 'In Progress', type: 'Wedding'        },
  '2': { name: 'TechCorp Annual Summit', date: 'Nov 02, 2026', time: '9:00 AM',  location: 'Moscone Center, SF',   status: 'Confirmed',   type: 'Corporate'      },
  '3': { name: 'Summer Vibes Festival',  date: 'Jul 20, 2026', time: '12:00 PM', location: 'Golden Gate Park',     status: 'In Progress', type: 'Concert'        },
  '4': { name: 'Davis Anniversary Gala', date: 'Sep 05, 2026', time: '7:00 PM',  location: 'Ritz Carlton, Chicago',status: 'Planning',    type: 'Private Party'  },
};

const STATUS_COLORS: Record<string, string> = {
  'Planning':    'bg-blue-500/10 text-blue-400 border-blue-500/20',
  'In Progress': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  'Confirmed':   'bg-violet-500/10 text-violet-400 border-violet-500/20',
  'Day-Of':      'bg-rose-500/10 text-rose-400 border-rose-500/20 animate-pulse',
  'Completed':   'bg-zinc-500/10 text-zinc-400 border-zinc-500/20',
};

export default function EventWorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const pathname = usePathname();
  const { role, setActiveEventId } = useAppStore();

  // Phase 1 — auto-populate event context so Settings pages know which event we're in
  useEffect(() => {
    setActiveEventId(id);
    return () => setActiveEventId(null); // clear when leaving workspace
  }, [id, setActiveEventId]);

  const event = MOCK_EVENTS[id] ?? {
    name: `Event #${id}`,
    date: 'TBD',
    time: '',
    location: 'TBD',
    status: 'Planning',
    type: 'Event',
  };

  const visibleTabs = WORKSPACE_TABS.filter(t => t.roles.includes(role));

  const isTabActive = (tab: WorkspaceTab) => {
    const base = `/dashboard/events/${id}`;
    if (tab.slug === '') return pathname === base || pathname === `${base}/`;
    return pathname === `${base}/${tab.slug}` || pathname.startsWith(`${base}/${tab.slug}/`);
  };

  return (
    <div className="flex flex-col min-h-screen">
      {/* ── Event workspace header ───────────────────────────────────────── */}
      <div className="sticky top-0 z-30 bg-[#09090b]/95 backdrop-blur-md border-b border-white/10">

        {/* Breadcrumb */}
        <div className="px-4 md:px-8 pt-3 md:pt-4 flex items-center gap-2 text-[11px] text-zinc-500">
          <Link href="/dashboard" className="hover:text-zinc-300 transition-colors">Dashboard</Link>
          <ChevronRight className="w-3 h-3" />
          <Link href="/dashboard/events" className="hover:text-zinc-300 transition-colors">Events</Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-zinc-300 font-medium truncate max-w-[200px]">{event.name}</span>
        </div>

        {/* Event title row */}
        <div className="px-4 md:px-8 py-2 md:py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <Link
              href="/dashboard/events"
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 hover:text-white transition-all shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                <span className="text-[9px] font-black uppercase tracking-widest text-zinc-500 px-2 py-0.5 bg-white/5 border border-white/10 rounded">
                  {event.type}
                </span>
                <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded border ${STATUS_COLORS[event.status] ?? STATUS_COLORS['Planning']}`}>
                  {event.status}
                </span>
              </div>
              <h1 className="text-xl font-black text-white tracking-tight truncate">{event.name}</h1>
            </div>
          </div>

          {/* Event meta */}
          <div className="hidden lg:flex items-center gap-6 text-xs text-zinc-500 shrink-0">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-zinc-600" />
              {event.date} {event.time && `· ${event.time}`}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-zinc-600" />
              {event.location}
            </span>
          </div>
        </div>

        {/* ── Workspace tab bar ──────────────────────────────────────────── */}
        <div className="px-2 md:px-6 flex items-end gap-0.5 md:gap-1 overflow-x-auto scrollbar-hide">
          {visibleTabs.map((tab) => {
            const active = isTabActive(tab);
            const href = `/dashboard/events/${id}${tab.slug ? `/${tab.slug}` : ''}`;
            return (
              <Link
                key={tab.slug}
                href={href}
                className={`group relative flex items-center gap-1 md:gap-1.5 px-2.5 md:px-4 py-2.5 text-[11px] md:text-[13px] font-semibold whitespace-nowrap border-b-2 transition-all ${
                  active
                    ? 'border-indigo-500 text-indigo-400'
                    : 'border-transparent text-zinc-500 hover:text-zinc-300 hover:border-zinc-600'
                }`}
              >
                <tab.icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-indigo-400' : 'text-zinc-600 group-hover:text-zinc-400'}`} />
                {tab.name}
                {tab.badge && (
                  <span className={`ml-0.5 text-[8px] font-black uppercase tracking-wider px-1 py-0.5 rounded ${
                    tab.badgeColor === 'rose'
                      ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse'
                      : 'bg-zinc-500/20 text-zinc-400 border border-zinc-500/30'
                  }`}>
                    {tab.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </div>

      {/* ── Page content ────────────────────────────────────────────────── */}
      <main className="flex-1 px-4 py-4 md:px-8 md:py-8">
        {children}
      </main>
    </div>
  );
}
