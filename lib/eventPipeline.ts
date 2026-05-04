// ─────────────────────────────────────────────────────────────────────────────
// Zyntune Event Pipeline — CRM Lifecycle Engine
// ─────────────────────────────────────────────────────────────────────────────
// Events flow through a strict pipeline driven by Stripe deposit confirmations.
//   Prospect  →  Engaged  →  Active Planning  →  Day-of  →  Completed
// ─────────────────────────────────────────────────────────────────────────────

export type EventPipelineStage =
  | 'prospect'
  | 'engaged'
  | 'active'
  | 'day_of'
  | 'completed';

export type StaffPermission =
  | 'event_editor'        // Full edit: event details, timeline, floor plan, day-of
  | 'assistant'           // Assistant coordinator abilities
  | 'view_only';          // View-only: day-of briefing, floor plan, event briefing + coordinator chat

export type WelcomeKitTemplate =
  | 'basic'               // Standard templates, no customization
  | 'editable'            // Editable, brandable templates
  | 'premium';            // Premium — pay-for-creation custom design

export type DepositStatus =
  | 'pending'             // Awaiting Stripe payment
  | 'confirmed'           // Stripe webhook confirmed
  | 'refunded'            // Client canceled / refund issued
  | 'failed';             // Payment attempt failed

// ── Pipeline Stage Configuration ──────────────────────────────────────────────

export interface PipelineStageConfig {
  id: EventPipelineStage;
  title: string;
  subtitle: string;
  color: string;
  gradient: string;
  icon: string;       // lucide icon name reference
  description: string;
}

export const PIPELINE_STAGES: PipelineStageConfig[] = [
  {
    id: 'prospect',
    title: 'Prospects',
    subtitle: 'Pending Deposit',
    color: '#8B5CF6',
    gradient: 'from-violet-500/20 to-purple-500/10',
    icon: 'UserPlus',
    description: 'Placed in CRM as pending — awaiting event deposit payment via Stripe.',
  },
  {
    id: 'engaged',
    title: 'Engaged',
    subtitle: 'Deposit Confirmed',
    color: '#3B82F6',
    gradient: 'from-blue-500/20 to-indigo-500/10',
    icon: 'CreditCard',
    description: 'Payment confirmed — staff assignments, client portal, and vendor management auto-populate.',
  },
  {
    id: 'active',
    title: 'Active Planning',
    subtitle: 'In Production',
    color: '#10B981',
    gradient: 'from-emerald-500/20 to-teal-500/10',
    icon: 'CalendarCheck',
    description: 'Event is in full production. All staff assigned, vendors confirmed, timeline finalized.',
  },
  {
    id: 'day_of',
    title: 'Day-of',
    subtitle: 'Live Event',
    color: '#F59E0B',
    gradient: 'from-amber-500/20 to-orange-500/10',
    icon: 'Zap',
    description: 'Event is happening now — live timeline, real-time coordination, vendor check-ins.',
  },
  {
    id: 'completed',
    title: 'Completed',
    subtitle: 'Wrapped',
    color: '#6B7280',
    gradient: 'from-zinc-500/20 to-zinc-600/10',
    icon: 'CheckCircle2',
    description: 'Event concluded — performance reviews, invoicing, and feedback collection.',
  },
];

// ── Staff Assignment Model ────────────────────────────────────────────────────

export interface EventStaffAssignment {
  id: string;
  staffId: string;
  staffName: string;
  staffInitials: string;
  role: string;                       // e.g. "Lead Coordinator", "DJ", "Assistant"
  permission: StaffPermission;
  welcomeKitTemplate: WelcomeKitTemplate;
  welcomeKitSent: boolean;
  assignedAt: string;
  assignedBy: 'mastermind' | 'coordinator' | 'system';
}

// ── Pipeline Event Model ──────────────────────────────────────────────────────

export interface PipelineEventData {
  id: string;
  name: string;
  type: string;
  date: string;
  time: string;
  location: string;
  clientName: string;
  clientEmail: string;
  clientAvatar: string;
  guestCount: number;
  budget: number;
  stage: EventPipelineStage;
  depositStatus: DepositStatus;
  depositAmount: number;
  stripePaymentIntentId?: string;
  stripeSessionId?: string;
  progress: number;
  portalCreated: boolean;
  vendorsAssigned: boolean;
  coordinatorId?: string;
  coordinatorName?: string;
  staffAssignments: EventStaffAssignment[];
  createdAt: string;
  promotedAt?: string;              // When the event moved from prospect → engaged
}

// ── Welcome Kit Template Configs ──────────────────────────────────────────────

export interface WelcomeKitConfig {
  id: WelcomeKitTemplate;
  title: string;
  description: string;
  color: string;
  price: number | null;              // null = free, number = cost in cents
  features: string[];
}

export const WELCOME_KIT_TEMPLATES: WelcomeKitConfig[] = [
  {
    id: 'basic',
    title: 'Basic Templates',
    description: 'Standard event briefing templates ready to use as-is.',
    color: '#6B7280',
    price: null,
    features: [
      'Event briefing document',
      'Staff schedule template',
      'Venue map (standard)',
      'Emergency contacts sheet',
    ],
  },
  {
    id: 'editable',
    title: 'Editable Templates',
    description: 'Fully customizable templates with your agency branding.',
    color: '#3B82F6',
    price: null,
    features: [
      'Everything in Basic',
      'Custom branding / logo',
      'Editable timeline blocks',
      'Drag-and-drop floor plan',
      'Team communication guide',
    ],
  },
  {
    id: 'premium',
    title: 'Premium Creation',
    description: 'Professional, custom-designed welcome kit by our design staff.',
    color: '#F59E0B',
    price: 4999,                      // $49.99
    features: [
      'Everything in Editable',
      'Custom-designed layout',
      'Photo collage + branding',
      'Interactive digital PDF',
      'QR code event check-in',
      'VIP priority support',
    ],
  },
];

// ── Staff Permission Config ───────────────────────────────────────────────────

export interface PermissionConfig {
  id: StaffPermission;
  title: string;
  description: string;
  color: string;
  abilities: string[];
}

export const STAFF_PERMISSIONS: PermissionConfig[] = [
  {
    id: 'event_editor',
    title: 'Event Editor',
    description: 'Full edit access to event details, timeline, floor plan, and day-of operations.',
    color: '#10B981',
    abilities: [
      'Edit event details',
      'Modify timeline / run-of-show',
      'Update floor plan',
      'Manage vendor assignments',
      'Access coordinator chat',
      'Day-of controls',
    ],
  },
  {
    id: 'assistant',
    title: 'Assistant Coordinator',
    description: 'Coordinator assistant — can help manage tasks and communicate with vendors.',
    color: '#3B82F6',
    abilities: [
      'View all event details',
      'Manage assigned tasks',
      'Communicate with vendors',
      'Access coordinator chat',
      'Check-in guests',
      'Update task statuses',
    ],
  },
  {
    id: 'view_only',
    title: 'View Only',
    description: 'Read-only access to day-of briefing, floor plan, and one-line coordinator chat.',
    color: '#8B5CF6',
    abilities: [
      'View event briefing',
      'View floor plan',
      'View day-of timeline',
      'Quick-reply chat (1-2 lines)',
      'Check-in guests (if enabled)',
    ],
  },
];

// ── Mock Pipeline Data ────────────────────────────────────────────────────────

export const MOCK_PIPELINE_EVENTS: PipelineEventData[] = [
  {
    id: 'evt_001',
    name: 'Davis Anniversary Gala',
    type: 'Private Party',
    date: 'Sep 05, 2026',
    time: '7:00 PM',
    location: 'Ritz Carlton, Chicago',
    clientName: 'Michael Davis',
    clientEmail: 'michael@davis.com',
    clientAvatar: 'MD',
    guestCount: 75,
    budget: 15000,
    stage: 'prospect',
    depositStatus: 'pending',
    depositAmount: 2500,
    progress: 5,
    portalCreated: false,
    vendorsAssigned: false,
    staffAssignments: [],
    createdAt: '2026-04-28T10:00:00Z',
  },
  {
    id: 'evt_002',
    name: 'Martinez Quinceañera',
    type: 'Birthday',
    date: 'Jul 08, 2026',
    time: '5:00 PM',
    location: 'La Esperanza Ballroom',
    clientName: 'Sofia Martinez',
    clientEmail: 'sofia@martinez.com',
    clientAvatar: 'SM',
    guestCount: 200,
    budget: 8000,
    stage: 'prospect',
    depositStatus: 'pending',
    depositAmount: 1500,
    progress: 0,
    portalCreated: false,
    vendorsAssigned: false,
    staffAssignments: [],
    createdAt: '2026-04-30T14:20:00Z',
  },
  {
    id: 'evt_003',
    name: 'Robinson-Jones Wedding',
    type: 'Wedding',
    date: 'Nov 22, 2026',
    time: '3:00 PM',
    location: 'Brooklyn Botanic Garden',
    clientName: 'Olivia Robinson',
    clientEmail: 'olivia@rjwedding.com',
    clientAvatar: 'OR',
    guestCount: 180,
    budget: 55000,
    stage: 'prospect',
    depositStatus: 'pending',
    depositAmount: 7500,
    progress: 0,
    portalCreated: false,
    vendorsAssigned: false,
    staffAssignments: [],
    createdAt: '2026-05-01T09:30:00Z',
  },
  {
    id: 'evt_004',
    name: 'Wilson Corporate Summit',
    type: 'Corporate',
    date: 'Aug 15, 2026',
    time: '9:00 AM',
    location: 'Marriott Marquis, NYC',
    clientName: 'James Wilson',
    clientEmail: 'jwilson@wilsoncorp.com',
    clientAvatar: 'JW',
    guestCount: 400,
    budget: 35000,
    stage: 'engaged',
    depositStatus: 'confirmed',
    depositAmount: 5000,
    stripePaymentIntentId: 'pi_mock_001',
    progress: 25,
    portalCreated: true,
    vendorsAssigned: true,
    coordinatorId: 'coord_001',
    coordinatorName: 'Sarah Jenkins',
    staffAssignments: [
      { id: 'sa_001', staffId: 's_001', staffName: 'Sarah Jenkins', staffInitials: 'SJ', role: 'Lead Coordinator', permission: 'event_editor', welcomeKitTemplate: 'editable', welcomeKitSent: true, assignedAt: '2026-05-02T08:00:00Z', assignedBy: 'mastermind' },
      { id: 'sa_002', staffId: 's_002', staffName: 'David Miller', staffInitials: 'DM', role: 'Assistant Coordinator', permission: 'assistant', welcomeKitTemplate: 'basic', welcomeKitSent: true, assignedAt: '2026-05-02T08:15:00Z', assignedBy: 'mastermind' },
    ],
    createdAt: '2026-04-20T11:00:00Z',
    promotedAt: '2026-04-25T16:30:00Z',
  },
  {
    id: 'evt_005',
    name: 'Smith-Johnson Wedding',
    type: 'Wedding',
    date: 'Oct 15, 2026',
    time: '4:00 PM',
    location: 'The Grand Estate, NY',
    clientName: 'Sarah Smith',
    clientEmail: 'sarah@sjwedding.com',
    clientAvatar: 'SS',
    guestCount: 150,
    budget: 45000,
    stage: 'active',
    depositStatus: 'confirmed',
    depositAmount: 6000,
    stripePaymentIntentId: 'pi_mock_002',
    progress: 65,
    portalCreated: true,
    vendorsAssigned: true,
    coordinatorId: 'coord_001',
    coordinatorName: 'Sarah Jenkins',
    staffAssignments: [
      { id: 'sa_003', staffId: 's_001', staffName: 'Sarah Jenkins', staffInitials: 'SJ', role: 'Lead Coordinator', permission: 'event_editor', welcomeKitTemplate: 'editable', welcomeKitSent: true, assignedAt: '2026-03-10T09:00:00Z', assignedBy: 'mastermind' },
      { id: 'sa_004', staffId: 's_003', staffName: 'DJ Apollo', staffInitials: 'DA', role: 'DJ / Entertainment', permission: 'view_only', welcomeKitTemplate: 'basic', welcomeKitSent: true, assignedAt: '2026-03-15T10:00:00Z', assignedBy: 'coordinator' },
      { id: 'sa_005', staffId: 's_004', staffName: 'Marcus Rivera', staffInitials: 'MR', role: 'Day-of Assistant', permission: 'assistant', welcomeKitTemplate: 'editable', welcomeKitSent: true, assignedAt: '2026-04-01T14:00:00Z', assignedBy: 'coordinator' },
    ],
    createdAt: '2026-02-15T10:00:00Z',
    promotedAt: '2026-02-20T12:00:00Z',
  },
  {
    id: 'evt_006',
    name: 'TechCorp Annual Summit',
    type: 'Corporate',
    date: 'Nov 02, 2026',
    time: '9:00 AM',
    location: 'Moscone Center, SF',
    clientName: 'TechCorp Inc.',
    clientEmail: 'events@techcorp.com',
    clientAvatar: 'TC',
    guestCount: 800,
    budget: 120000,
    stage: 'active',
    depositStatus: 'confirmed',
    depositAmount: 15000,
    stripePaymentIntentId: 'pi_mock_003',
    progress: 85,
    portalCreated: true,
    vendorsAssigned: true,
    coordinatorId: 'coord_002',
    coordinatorName: 'Amy Chen',
    staffAssignments: [
      { id: 'sa_006', staffId: 's_005', staffName: 'Amy Chen', staffInitials: 'AC', role: 'Lead Coordinator', permission: 'event_editor', welcomeKitTemplate: 'premium', welcomeKitSent: true, assignedAt: '2026-01-20T09:00:00Z', assignedBy: 'mastermind' },
      { id: 'sa_007', staffId: 's_006', staffName: 'Jake Torres', staffInitials: 'JT', role: 'AV Lead', permission: 'assistant', welcomeKitTemplate: 'editable', welcomeKitSent: true, assignedAt: '2026-02-01T10:00:00Z', assignedBy: 'mastermind' },
      { id: 'sa_008', staffId: 's_007', staffName: 'Nina Patel', staffInitials: 'NP', role: 'Registration Desk', permission: 'view_only', welcomeKitTemplate: 'basic', welcomeKitSent: true, assignedAt: '2026-03-01T11:00:00Z', assignedBy: 'coordinator' },
      { id: 'sa_009', staffId: 's_008', staffName: 'Carlos Vega', staffInitials: 'CV', role: 'Security Lead', permission: 'view_only', welcomeKitTemplate: 'basic', welcomeKitSent: true, assignedAt: '2026-03-05T08:00:00Z', assignedBy: 'coordinator' },
    ],
    createdAt: '2026-01-10T09:00:00Z',
    promotedAt: '2026-01-15T14:00:00Z',
  },
  {
    id: 'evt_007',
    name: 'Summer Vibes Festival',
    type: 'Concert',
    date: 'Jul 20, 2026',
    time: '12:00 PM',
    location: 'Golden Gate Park',
    clientName: 'LiveMusic Productions',
    clientEmail: 'events@livemusic.com',
    clientAvatar: 'LM',
    guestCount: 5000,
    budget: 250000,
    stage: 'engaged',
    depositStatus: 'confirmed',
    depositAmount: 50000,
    stripePaymentIntentId: 'pi_mock_004',
    progress: 35,
    portalCreated: true,
    vendorsAssigned: false,
    coordinatorId: 'coord_001',
    coordinatorName: 'Sarah Jenkins',
    staffAssignments: [
      { id: 'sa_010', staffId: 's_001', staffName: 'Sarah Jenkins', staffInitials: 'SJ', role: 'Lead Coordinator', permission: 'event_editor', welcomeKitTemplate: 'premium', welcomeKitSent: true, assignedAt: '2026-05-01T09:00:00Z', assignedBy: 'mastermind' },
    ],
    createdAt: '2026-04-15T09:00:00Z',
    promotedAt: '2026-04-20T11:30:00Z',
  },
  {
    id: 'evt_008',
    name: 'Thompson Baby Shower',
    type: 'Private Party',
    date: 'May 12, 2026',
    time: '2:00 PM',
    location: 'The Loft, Brooklyn',
    clientName: 'Emma Thompson',
    clientEmail: 'emma@thompson.com',
    clientAvatar: 'ET',
    guestCount: 40,
    budget: 5000,
    stage: 'completed',
    depositStatus: 'confirmed',
    depositAmount: 1000,
    stripePaymentIntentId: 'pi_mock_005',
    progress: 100,
    portalCreated: true,
    vendorsAssigned: true,
    coordinatorId: 'coord_001',
    coordinatorName: 'Sarah Jenkins',
    staffAssignments: [
      { id: 'sa_011', staffId: 's_001', staffName: 'Sarah Jenkins', staffInitials: 'SJ', role: 'Lead Coordinator', permission: 'event_editor', welcomeKitTemplate: 'basic', welcomeKitSent: true, assignedAt: '2026-04-01T09:00:00Z', assignedBy: 'mastermind' },
    ],
    createdAt: '2026-03-20T09:00:00Z',
    promotedAt: '2026-03-25T10:00:00Z',
  },
];

// ── Helper: Permission badge label ────────────────────────────────────────────

export function permissionLabel(p: StaffPermission): string {
  switch (p) {
    case 'event_editor': return 'Editor';
    case 'assistant':    return 'Assistant';
    case 'view_only':    return 'View Only';
  }
}

// ── Helper: Stage gate checks ─────────────────────────────────────────────────

export function canPromoteToEngaged(event: PipelineEventData): boolean {
  return event.stage === 'prospect' && event.depositStatus === 'confirmed';
}

export function canPromoteToActive(event: PipelineEventData): boolean {
  return (
    event.stage === 'engaged' &&
    event.staffAssignments.length > 0 &&
    event.vendorsAssigned &&
    event.portalCreated
  );
}
