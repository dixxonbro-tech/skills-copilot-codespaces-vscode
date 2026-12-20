/**
 * lib/demo-data.ts
 *
 * Static fixtures for the passwordless demo deployment (upque.dev & local dev).
 * All data is fictional. No live DB writes are required when browsing as a demo visitor.
 */

import type { ActivityItem } from '@/hooks/useActivityFeed';
import type { UIEvent } from '@/hooks/useEvents';

// ── Flags & Host Detection ──────────────────────────────────────────────────
export const IS_DEMO = process.env.NEXT_PUBLIC_DEV_BYPASS === 'true';
export const DEMO_DOMAIN_URL = 'https://www.upque.dev';

/**
 * Returns true when the given hostname belongs to the live developer/public
 * demo domain (`upque.dev` or any `*.upque.dev` subdomain).
 */
export function isDemoHost(hostname?: string | null): boolean {
  const host = (hostname ?? '').toLowerCase().split(':')[0].trim();
  return host === 'upque.dev' || host.endsWith('.upque.dev');
}

/**
 * Client-safe runtime check for demo sandbox mode:
 * true in local DEV_BYPASS, on upque.dev, or on /demo routes.
 */
export function isDemoModeClient(): boolean {
  if (IS_DEMO) return true;
  if (typeof window !== 'undefined') {
    return isDemoHost(window.location.hostname) || window.location.pathname.startsWith('/demo');
  }
  return false;
}

// ── Activity Feed ────────────────────────────────────────────────────────────
export const DEMO_ACTIVITY: ActivityItem[] = [
  { id: '1', description: 'Deposit of $2,500 received from The Rivera Wedding', time_ago: '2 mins ago',  color: 'bg-emerald-500', type: 'payment' },
  { id: '2', description: 'New lead: Johnson Corporate Gala — est. $18,000',   time_ago: '14 mins ago', color: 'bg-indigo-500',  type: 'event'   },
  { id: '3', description: 'Task completed: Venue walkthrough — The Chen Wedding', time_ago: '1 hour ago',  color: 'bg-blue-500',    type: 'task'    },
  { id: '4', description: 'Vendor confirmed: Bloom Florals for Martinez Quinceañera', time_ago: '3 hours ago', color: 'bg-amber-500',  type: 'vendor'  },
  { id: '5', description: 'Staff assigned: DJ Niko → Thompson Sweet 16',       time_ago: '5 hours ago', color: 'bg-purple-500',  type: 'staff'   },
  { id: '6', description: 'Contract signed: The Patel Wedding Package',         time_ago: '1 day ago',   color: 'bg-rose-500',    type: 'client'  },
  { id: '7', description: 'Invoice sent: $4,200 to Williams Corporate Retreat', time_ago: '1 day ago',   color: 'bg-emerald-500', type: 'payment' },
  { id: '8', description: 'New event initialized: Kim Anniversary Dinner',     time_ago: '2 days ago',  color: 'bg-indigo-500',  type: 'event'   },
];

// ── Events ───────────────────────────────────────────────────────────────────
export const DEMO_EVENTS: UIEvent[] = [
  {
    id: 'evt-001',
    name: 'The Rivera Wedding',
    type: 'Wedding',
    date: 'Dec 14, 2026',
    time: '5:00 PM',
    location: 'The Grand Pavilion, Miami FL',
    clientName: 'Sofia Rivera',
    clientEmail: 'sofia@example.com',
    clientAvatar: 'SR',
    budget: 32000,
    guestCount: 180,
    stage: 'active',
    depositStatus: 'confirmed',
    depositAmount: 2500,
    stripePaymentIntentId: undefined,
    stripeSessionId: undefined,
    progress: 72,
    portalCreated: true,
    vendorsAssigned: true,
    coordinatorId: 'coord-1',
    coordinatorName: 'Maya Chen',
    staffAssignments: [],
    createdAt: '2026-09-10T14:00:00Z',
    promotedAt: '2026-10-01T09:00:00Z',
  },
  {
    id: 'evt-002',
    name: 'Johnson Corporate Gala',
    type: 'Corporate',
    date: 'Jan 22, 2027',
    time: '7:00 PM',
    location: 'Bayfront Convention Center, Miami FL',
    clientName: 'Robert Johnson',
    clientEmail: 'rjohnson@example.com',
    clientAvatar: 'RJ',
    budget: 18000,
    guestCount: 250,
    stage: 'prospect',
    depositStatus: 'pending',
    depositAmount: 1800,
    stripePaymentIntentId: undefined,
    stripeSessionId: undefined,
    progress: 15,
    portalCreated: false,
    vendorsAssigned: false,
    staffAssignments: [],
    createdAt: '2026-11-15T11:00:00Z',
    promotedAt: '2026-11-15T11:00:00Z',
  },
  {
    id: 'evt-003',
    name: 'Martinez Quinceañera',
    type: 'Quinceañera',
    date: 'Feb 7, 2027',
    time: '6:00 PM',
    location: 'Casa de las Flores, Coral Gables FL',
    clientName: 'Elena Martinez',
    clientEmail: 'emartinez@example.com',
    clientAvatar: 'EM',
    budget: 14500,
    guestCount: 120,
    stage: 'engaged',
    depositStatus: 'confirmed',
    depositAmount: 1500,
    stripePaymentIntentId: undefined,
    stripeSessionId: undefined,
    progress: 44,
    portalCreated: true,
    vendorsAssigned: false,
    staffAssignments: [],
    createdAt: '2026-10-20T10:00:00Z',
    promotedAt: '2026-10-25T12:00:00Z',
  },
  {
    id: 'evt-004',
    name: 'The Patel Wedding',
    type: 'Wedding',
    date: 'Mar 15, 2027',
    time: '4:30 PM',
    location: 'Vizcaya Museum & Gardens, Miami FL',
    clientName: 'Priya Patel',
    clientEmail: 'priya@example.com',
    clientAvatar: 'PP',
    budget: 55000,
    guestCount: 300,
    stage: 'active',
    depositStatus: 'confirmed',
    depositAmount: 5500,
    stripePaymentIntentId: undefined,
    stripeSessionId: undefined,
    progress: 58,
    portalCreated: true,
    vendorsAssigned: true,
    coordinatorId: 'coord-2',
    coordinatorName: 'James Williams',
    staffAssignments: [],
    createdAt: '2026-08-01T08:00:00Z',
    promotedAt: '2026-08-15T09:00:00Z',
  },
  {
    id: 'evt-005',
    name: 'Thompson Sweet 16',
    type: 'Birthday',
    date: 'Dec 28, 2026',
    time: '7:00 PM',
    location: 'Skyline Rooftop Lounge, Brickell FL',
    clientName: 'Angela Thompson',
    clientEmail: 'angela@example.com',
    clientAvatar: 'AT',
    budget: 8500,
    guestCount: 75,
    stage: 'active',
    depositStatus: 'confirmed',
    depositAmount: 850,
    stripePaymentIntentId: undefined,
    stripeSessionId: undefined,
    progress: 85,
    portalCreated: true,
    vendorsAssigned: true,
    staffAssignments: [],
    createdAt: '2026-09-30T15:00:00Z',
    promotedAt: '2026-10-05T10:00:00Z',
  },
];

// ── CRM / Leads ──────────────────────────────────────────────────────────────
export const DEMO_LEADS = [
  { id: 'lead-001', name: 'Johnson Corporate Gala', event_type: 'corporate', estimated_value: 18000, deposit_amount: 1800, created_at: new Date(Date.now() - 14 * 60000).toISOString(), stage: 'new' },
  { id: 'lead-002', name: 'Kim Anniversary Dinner', event_type: 'anniversary', estimated_value: 6500, deposit_amount: 650, created_at: new Date(Date.now() - 2 * 86400000).toISOString(), stage: 'new' },
];

// ── Financials ───────────────────────────────────────────────────────────────
export const DEMO_FINANCIALS = {
  totalRevenue: 128400,
  pendingPayments: 24600,
  paidThisMonth: 18200,
  revenueByMonth: [42000, 38000, 55000, 61000, 72000, 88000, 95000, 108000, 115000, 122000, 128400, 0],
  recentInvoices: [
    { id: 'inv-1', client: 'Sofia Rivera',   amount: 2500,  status: 'paid',    date: 'Nov 18, 2026' },
    { id: 'inv-2', client: 'Priya Patel',    amount: 5500,  status: 'paid',    date: 'Nov 15, 2026' },
    { id: 'inv-3', client: 'Robert Johnson', amount: 4200,  status: 'pending', date: 'Nov 10, 2026' },
    { id: 'inv-4', client: 'Elena Martinez', amount: 1500,  status: 'paid',    date: 'Nov 2, 2026'  },
  ],
};

// ── Tasks ────────────────────────────────────────────────────────────────────
export const DEMO_TASKS = [
  { id: 'task-1', title: 'Confirm menu tasting with Rivera catering team', event_id: 'evt-001', due_date: '2026-11-25', priority: 'high',   status: 'pending',     assigned_to: 'Maya Chen' },
  { id: 'task-2', title: 'Send final headcount to Bayfront Convention Center', event_id: 'evt-002', due_date: '2026-12-01', priority: 'medium', status: 'pending',     assigned_to: 'You' },
  { id: 'task-3', title: 'Collect vendor certificates of insurance', event_id: 'evt-003', due_date: '2026-11-30', priority: 'high',   status: 'in_progress', assigned_to: 'You' },
  { id: 'task-4', title: 'Create run-of-show for The Patel Wedding', event_id: 'evt-004', due_date: '2026-12-10', priority: 'medium', status: 'pending',     assigned_to: 'James Williams' },
  { id: 'task-5', title: 'Confirm DJ equipment list for Thompson Sweet 16', event_id: 'evt-005', due_date: '2026-11-22', priority: 'low',    status: 'completed',   assigned_to: 'You' },
];

// ── Vendors ──────────────────────────────────────────────────────────────────
export const DEMO_VENDORS = [
  { id: 'v-1', name: 'Bloom Florals',         category: 'Florist',      rating: 4.9, status: 'preferred', events_count: 12, email: 'hello@bloomflorals.com'   },
  { id: 'v-2', name: 'SoundWave DJ Services', category: 'DJ/Music',     rating: 4.8, status: 'preferred', events_count: 8,  email: 'bookings@soundwave.com'   },
  { id: 'v-3', name: 'Lux Photo + Film',      category: 'Photography',  rating: 5.0, status: 'preferred', events_count: 15, email: 'studio@luxphotofilm.com'  },
  { id: 'v-4', name: 'Saveur Catering Co.',   category: 'Catering',     rating: 4.7, status: 'active',    events_count: 6,  email: 'events@saveur.com'        },
  { id: 'v-5', name: 'Elite Transport Group', category: 'Transport',    rating: 4.6, status: 'active',    events_count: 4,  email: 'fleet@elitetransport.com' },
];

// ── Staff / CRM Contacts ─────────────────────────────────────────────────────
export const DEMO_STAFF = [
  { id: 's-1', name: 'Maya Chen',      role: 'Coordinator', email: 'maya@upque.app',  events_active: 3, phone: '(305) 555-0101' },
  { id: 's-2', name: 'James Williams', role: 'Coordinator', email: 'james@upque.app', events_active: 2, phone: '(305) 555-0102' },
  { id: 's-3', name: 'DJ Niko',        role: 'DJ',          email: 'niko@upque.app',  events_active: 1, phone: '(305) 555-0103' },
];

// ── Dashboard KPIs ───────────────────────────────────────────────────────────
export const DEMO_KPIS = {
  activeEvents:    5,
  totalRevenue:    128400,
  tasksThisWeek:   12,
  clientSatisfaction: 98,
  revenueSparkline: [72, 85, 78, 92, 88, 105, 115, 108, 122, 128],
  eventSparkline:   [2, 3, 2, 4, 3, 5, 4, 6, 5, 5],
  taskSparkline:    [8, 10, 9, 14, 11, 13, 12, 15, 11, 12],
};
