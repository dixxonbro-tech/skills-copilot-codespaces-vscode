/**
 * upQue — Multi-Tenant iQ Event Orchestration Engine
 *
 * Pure module (safe for unit testing and Edge/Node imports) providing:
 *  - Server-side UserRole, StaffPermission, and iQ Chat Mode resolution
 *  - Role-visibility tags for MongoDB Atlas Vector Search (`ique_memory`)
 *  - The 10-stage event-planner operational lifecycle + EventPipelineStage mapping
 *  - Tenant Knowledge Pack formatting (scoped by caller role)
 *  - Human-in-the-loop escalation detection
 */

export type UserRole = 'Mastermind' | 'Coordinator' | 'DJ' | 'Client' | 'Vendor';
export type IQueVisibilityRole = UserRole | 'Staff' | 'Prospect';
export type StaffPermission = 'event_editor' | 'assistant' | 'view_only';
export type EventPipelineStage = 'prospect' | 'engaged' | 'active' | 'day_of' | 'completed';

export type IQueChatMode = 'prospect' | 'client' | 'vendor' | 'staff' | 'planner' | 'demo';

export interface LifecyclePhase {
  id: number;
  key: string;
  pipelineStage: EventPipelineStage;
  title: string;
  window: string;
  plannerTasks: string;
  iqNotes: string;
}

export const IQUE_LIFECYCLE_PHASES: LifecyclePhase[] = [
  {
    id: 1,
    key: 'lead_qualification',
    pipelineStage: 'prospect',
    title: 'Attract & Qualify Leads',
    window: 'T-12+ months to inquiry',
    plannerTasks:
      'Capture inbound inquiries from website widgets, live chat, social DMs, email, phone, and venue referrals. Qualify event type, date flexibility, guest count, budget range, location, and decision-maker authority, then book qualified prospects onto discovery calls.',
    iqNotes:
      'Run natural 24/7 conversational qualification (max 2 questions per turn; capture event_type, event_date, guest_count, location, budget, timeline). Check calendar availability, respect tenant min_budget, service_regions, specialties, and blackout dates, and persist structured leads to booking_leads + events (prospect).',
  },
  {
    id: 2,
    key: 'proposal_booking',
    pipelineStage: 'prospect',
    title: 'Consult, Propose & Book',
    window: '1 to 3 weeks',
    plannerTasks:
      'Run discovery, recommend a service tier and pricing model, deliver a branded proposal with clear exclusions, issue the service agreement, collect e-signatures and the booking retainer, then onboard the client into their portal.',
    iqNotes:
      'Answer proposal Q&A from the company service catalog and detect stalled proposals or unsigned contracts. Never interpret or modify legal contract clauses, waive fees, or grant free scope upgrades: log redlines or unpriced add-ons as change requests and escalate immediately.',
  },
  {
    id: 3,
    key: 'budget_design',
    pipelineStage: 'engaged',
    title: 'Budget Architecture & Event Design',
    window: 'Post-booking kickoff',
    plannerTasks:
      'Allocate line-item budgets with a 10-15% contingency reserve, align client installment schedules to vendor deposit deadlines, and lock mood boards, brand guidelines, and guest flow.',
    iqNotes:
      'Act as a live budget assistant grounded in tenant event records and flag vendor quotes that push a category over target or threaten minMarginAlertPct. Record timestamped design approvals so downstream RFPs stay aligned.',
  },
  {
    id: 4,
    key: 'venue_sourcing',
    pipelineStage: 'engaged',
    title: 'Venue Sourcing & Contracting',
    window: 'T-9 to T-6 months',
    plannerTasks:
      'Shortlist venues by capacity, ADA access, docks, power, curfews, and F&B minimums; send RFPs and manage courtesy holds; build apples-to-apples cost comparisons (20-25% service charges, tax, overtime); run site visits and lock contracts + COI wording.',
    iqNotes:
      'Draft venue RFPs, extract hidden line-item fees from venue specs, trigger proactive alerts 48h and 12h before courtesy holds expire, and tag site-visit walkthrough notes to the venue record.',
  },
  {
    id: 5,
    key: 'vendor_compliance',
    pipelineStage: 'active',
    title: 'Vendor Sourcing, Bidding & Compliance',
    window: 'T-6 to T-3 months',
    plannerTasks:
      'Map required categories, compare vendor bids line-by-line, run tastings and mockups, sign contracts and BEOs, and collect COIs (naming venue and agency additional insured), W-9s, and permits.',
    iqNotes:
      'Chase missing COIs, W-9s, and signed BEOs into upque-assets storage, answer routine logistics FAQs (dock height, load-in window, COI destination) without leaking client budgets or margins, and flag setup overlaps.',
  },
  {
    id: 6,
    key: 'staffing',
    pipelineStage: 'active',
    title: 'Staffing, Crew Scheduling & Briefings',
    window: 'T-60 to T-14 days',
    plannerTasks:
      'Calculate guest-to-staff ratios, book W-2/1099 crew, verify certifications and NDAs, stagger shift call times with backup rosters, and distribute call sheets, floor plans, and radio channels.',
    iqNotes:
      'Run T-72h and T-12h shift confirmation pings and trigger immediate backup-roster alerts if someone cancels or no-shows. Provide crew and DJs with a mobile-brief pocket concierge (under 4 short lines) for uniform, parking, floor lead, and dj_setlists.',
  },
  {
    id: 7,
    key: 'pre_event_logistics',
    pipelineStage: 'active',
    title: 'Pre-Event Logistics & Production Lock',
    window: 'T-60 to T-1 days',
    plannerTasks:
      'Lock RSVPs, dietary needs, scaled CAD/floor plans, seating, minute-by-minute Run of Show (ROS), final guaranteed headcounts (7-14 days out), city/fire permits, weather Plan B triggers, and rehearsals.',
    iqNotes:
      'Handle attendee/client logistics FAQs, audit ROS timelines for impossible dock/load-in overlaps, and execute T-72h confirmation sweeps for arrival times, onsite cell numbers, and final counts.',
  },
  {
    id: 8,
    key: 'event_day',
    pipelineStage: 'day_of',
    title: 'Event Execution Day (Showtime & Strike)',
    window: 'Show day',
    plannerTasks:
      'Open command center, oversee vendor load-in and BEO delivery checks, run AV/catering tech checks, call live ROS cues, resolve crises invisibly, direct strike and rental counts, and sign off on the venue walkthrough.',
    iqNotes:
      'Activate Show-Day Command mode (ultra-short, scannable replies). Surface proactive cue reminders, trigger ROS cascade delays (gated for planner approval on external broadcasts), sync live dj_setlists/music_requests, and log approved day-of overages in real time.',
  },
  {
    id: 9,
    key: 'payments_closeout',
    pipelineStage: 'completed',
    title: 'Payments, Reconciliation & Closeout',
    window: 'Ongoing through T+14 days',
    plannerTasks:
      'Manage installment plans (e.g., 30%/30%/40%), bill change orders and day-of overages, verify vendor invoices and 1099/W-2 payouts, recover venue security deposits by T+14 days, sync accounting (QuickBooks), and compute net margin.',
    iqNotes:
      'Provide clients self-service billing summaries and Stripe/PayPal payment links, run empathetic overdue nudges, escalate disputes/chargebacks/hardship requests to the company owner, and prevent revenue leakage by reconciling day-of incident logs.',
  },
  {
    id: 10,
    key: 'follow_up_retention',
    pipelineStage: 'completed',
    title: 'Follow-Up, Reviews & Retention',
    window: 'T+1 day to T+9 months',
    plannerTasks:
      'Send T+24-48h thank-yous, collect CSAT/NPS surveys and internal debriefs, generate public reviews from happy clients while handling detractors privately, archive media galleries, and schedule T+8-9 month rebooking outreach.',
    iqNotes:
      'Trigger a T+2d sentiment pulse check: share the company review_url only on positive sentiment and open a private escalation ticket on negative sentiment. Produce 1-page post-mortem debriefs and tag CRM contacts for T+9m rebooking loops.',
  },
];

export interface ChatModeSpec {
  mode: IQueChatMode;
  label: string;
  audience: string;
  allowedData: string[];
  forbiddenData: string[];
  behavior: string;
  phases: number[];
}

export const IQUE_CHAT_MODES: Record<IQueChatMode, ChatModeSpec> = {
  prospect: {
    mode: 'prospect',
    label: 'Prospect Concierge',
    audience: 'An unauthenticated or pre-booking prospect from the booking widget or chat.',
    allowedData: ['public service packages', 'service_regions', 'general availability', 'qualification questions'],
    forbiddenData: ['internal pricing floors', 'min_budget exact value', 'margins', 'other clients', 'vendor costs', 'staff data'],
    behavior:
      'Qualify conversationally with at most 2 questions per turn, capturing event_type, event_date, guest_count, location, budget, and timeline. Check availability and respect min_budget, service_regions, specialties, and blackout dates before offering a discovery call. Call upsert_booking_lead once key details are gathered.',
    phases: [1],
  },
  client: {
    mode: 'client',
    label: 'Client Concierge',
    audience: 'A booked client scoped strictly to their own event_id.',
    allowedData: ['own event timeline, portal, RSVPs, dietary info', 'own invoices & payments', 'music requests', 'service catalog'],
    forbiddenData: ['vendor_splits', 'ledger_items', 'agency margins', 'internal vendor costs', 'other clients or events'],
    behavior:
      'Act as the client portal concierge for their own event. Answer timeline/RSVP/moodboard questions, provide Stripe or PayPal payment links via tool hooks, log unpriced scope requests as change orders without promising free add-ons, and route reviews via sentiment gating.',
    phases: [2, 3, 7, 9, 10],
  },
  vendor: {
    mode: 'vendor',
    label: 'Vendor Desk',
    audience: 'A vendor scoped strictly to their assigned event logistics.',
    allowedData: ['load-in window, dock, power, venue logistics', 'run_of_show_cues', 'COI / W-9 / BEO requirements', 'onsite contacts'],
    forbiddenData: ['client total budget', 'invoices & payments', 'ledger_items', 'vendor_splits', 'other vendors quotes', 'client personal contact details'],
    behavior:
      'Deflect routine load-in, dock, power, and compliance FAQs using only assigned event logistics. Track and chase missing COIs/W-9s/BEOs into upque-assets storage. If a detail is absent from context, tell the vendor a coordinator will confirm.',
    phases: [4, 5, 7, 8],
  },
  staff: {
    mode: 'staff',
    label: 'Staff & DJ Pocket Concierge',
    audience: 'A DJ or assigned event staff member.',
    allowedData: ['own shifts & call times', 'uniform, parking, floor lead', 'cues & run_of_show_cues', 'dj_setlists, dj_tracks, music_requests', 'floor plan'],
    forbiddenData: ['all financials, invoices, payments, ledger_items, vendor_splits, client budgets', 'contracts', 'other staff pay'],
    behavior:
      'Keep replies mobile-first and brief (under 4 short lines). Confirm shifts, answer uniform/parking/radio/setlist questions from assigned event context, and immediately escalate late/no-show or safety issues to trigger backup staff outreach.',
    phases: [6, 7, 8],
  },
  planner: {
    mode: 'planner',
    label: 'Planner Executive Co-Pilot',
    audience: 'Mastermind or Coordinator with full access scoped to this single company.',
    allowedData: ['company events, budgets, vendors, tasks, contracts, invoices, ROS cues, staff assignments, margins, integrations'],
    forbiddenData: ['data from any other tenant/agency'],
    behavior:
      'Operate as senior executive co-pilot across all 10 lifecycle phases (and auto-enter Show-Day Command mode during day_of events or live booth/ROS screens). Surface proactive risk alerts (expiring holds, missing COIs, dock overlaps, low margins, unbilled overages), lead with actionable drafts, and request human approval before external sends, refunds, or live ROS cascade broadcasts.',
    phases: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  },
  demo: {
    mode: 'demo',
    label: 'iQ Demo Mode (Feature Preview)',
    audience: 'A visitor exploring upQue in read-only Demo Mode on upque.dev.',
    allowedData: ['platform capabilities overview', 'role permissions overview', 'plan features (Solo Planner SP1 & Agency A1)'],
    forbiddenData: ['any live agency records', 'customer PII', 'executable tools', 'file exports', 'billing mutations'],
    behavior:
      'Operate strictly as a read-only Demo Guide. You CANNOT execute tasks, create files, send emails, trigger payment links, or modify events. Clearly describe what iQ will do for the user in the real paid version on upque.app (Workspace PDF/Word/PowerPoint/Chart/Flyer/Printable creation, cascade ROS alerts, COI chasers, Stripe/PayPal links, shift confirmations, and role-isolated portals).',
    phases: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  },
};

/**
 * Normalizes a string role into one of the strict platform `UserRole` values.
 * Used ONLY with trusted server-side DB values (`profiles.role`, `staff.role`), never client POST bodies.
 */
export function normalizeServerUserRole(
  rawRole?: string | null,
  fallbackIsOwner = false
): UserRole {
  const r = (rawRole ?? '').toLowerCase().trim();
  if (['mastermind', 'owner', 'admin', 'agency', 'solo_planner', 'planner'].includes(r)) {
    return 'Mastermind';
  }
  if (['coordinator', 'event_editor', 'assistant'].includes(r)) {
    return 'Coordinator';
  }
  if (r === 'dj') return 'DJ';
  if (r === 'vendor') return 'Vendor';
  if (r === 'client') return 'Client';
  return fallbackIsOwner ? 'Mastermind' : 'Client';
}

export function normalizeStaffPermission(raw?: string | null): StaffPermission {
  if (raw === 'event_editor' || raw === 'assistant' || raw === 'view_only') return raw;
  return 'view_only';
}

export function resolveChatMode(opts: {
  userRole?: UserRole | string | null;
  profileRole?: string | null;
  isTenantOwner: boolean;
  requestedMode?: string | null;
  forceDemoMode?: boolean;
}): IQueChatMode {
  if (opts.forceDemoMode || opts.requestedMode === 'demo') {
    return 'demo';
  }
  const roleStr = (opts.userRole ?? opts.profileRole ?? '').toLowerCase().trim();
  let base: IQueChatMode;

  if (['mastermind', 'owner', 'admin', 'coordinator', 'planner', 'agency', 'solo_planner'].includes(roleStr)) {
    base = 'planner';
  } else if (roleStr === 'client') {
    base = 'client';
  } else if (roleStr === 'vendor') {
    base = 'vendor';
  } else if (['dj', 'staff', 'crew', 'eventstaff', 'assistant', 'intern', 'freelancer'].includes(roleStr)) {
    base = 'staff';
  } else if (roleStr === 'prospect' || roleStr === 'lead') {
    base = 'prospect';
  } else {
    base = opts.isTenantOwner ? 'planner' : 'client';
  }

  // Only Mastermind / Coordinator (planner mode) may preview another mode explicitly.
  const mappedRequested = opts.requestedMode === 'lead' ? 'prospect' : opts.requestedMode;
  if (base === 'planner' && mappedRequested && mappedRequested in IQUE_CHAT_MODES) {
    return mappedRequested as IQueChatMode;
  }
  return base;
}

/**
 * Allowed `role_visibility` tags in MongoDB `ique_memory` for a resolved mode.
 */
/**
 * Maps a resolved user role + chat mode to the strict `IQueVisibilityRole`
 * stored in MongoDB Atlas `ique_memory.role_visibility`.
 */
export function visibilityRoleForCaller(
  mode: IQueChatMode,
  userRole: UserRole | 'Prospect'
): IQueVisibilityRole {
  if (mode === 'demo' || mode === 'prospect' || userRole === 'Prospect') return 'Prospect';
  if (mode === 'client') return 'Client';
  if (mode === 'vendor') return 'Vendor';
  if (mode === 'staff') return userRole === 'DJ' ? 'DJ' : 'Staff';
  return userRole === 'Coordinator' ? 'Coordinator' : 'Mastermind';
}

export function roleVisibilityArrayForMode(mode: IQueChatMode): IQueVisibilityRole[] {
  switch (mode) {
    case 'planner':
      return ['Mastermind', 'Coordinator'];
    case 'client':
      return ['Client', 'Mastermind', 'Coordinator'];
    case 'vendor':
      return ['Vendor', 'Mastermind', 'Coordinator'];
    case 'staff':
      return ['DJ', 'Staff', 'Mastermind', 'Coordinator'];
    case 'prospect':
    case 'demo':
      return ['Prospect', 'Mastermind', 'Coordinator'];
  }
}

export const ALL_VISIBILITY_ROLES: IQueVisibilityRole[] = [
  'Mastermind',
  'Coordinator',
  'DJ',
  'Staff',
  'Client',
  'Vendor',
  'Prospect',
];

const PATH_PHASES: Array<[RegExp, number]> = [
  [/\/(crm|inquiries|booking)/i, 1],
  [/\/(contracts|proposals)/i, 2],
  [/\/(budget|moodboard)/i, 3],
  [/\/venues/i, 4],
  [/\/vendors/i, 5],
  [/\/(staff|payroll)/i, 6],
  [/\/(guests|floor-plan|timeline)/i, 7],
  [/\/(run-of-show|dj-booth)/i, 8],
  [/\/(financials|invoices|billing)/i, 9],
  [/\/(reports|reviews)/i, 10],
];

const MESSAGE_PHASES: Array<[RegExp, number]> = [
  [/\b(coi|w-?9|beo)\b/i, 5],
  [/hold expir|site visit|\brfp\b/i, 4],
  [/installment|overdue|refund|invoice|quickbooks|paypal/i, 9],
  [/review|thank-?you|debrief|rebook|sentiment/i, 10],
  [/call sheet|shift|crew|staffing|backup roster/i, 6],
  [/rsvp|seating|floor plan|run of show|final headcount/i, 7],
  [/load-?in|strike|showtime|day-of|cascade/i, 8],
  [/mood ?board|contingency|line-item/i, 3],
  [/proposal|retainer|discovery call/i, 2],
  [/inquiry|new lead|qualif|available/i, 1],
];

export function inferLifecyclePhase(
  pathname?: string,
  message?: string,
  activeStages?: string[]
): number | null {
  if (activeStages?.includes('day_of')) return 8;
  if (pathname) {
    for (const [re, id] of PATH_PHASES) if (re.test(pathname)) return id;
  }
  if (message) {
    for (const [re, id] of MESSAGE_PHASES) if (re.test(message)) return id;
  }
  return null;
}

export function isCommandCenterContext(pathname?: string, activeStages?: string[]): boolean {
  if (activeStages?.includes('day_of')) return true;
  return Boolean(pathname && /\/(run-of-show|dj-booth)/i.test(pathname));
}

export type IQueEscalationCategory =
  | 'legal_redline'
  | 'billing_dispute'
  | 'safety_emergency'
  | 'negative_review'
  | 'budget_overrun'
  | 'hardship_reschedule';

const ESCALATION_PATTERNS: Array<[IQueEscalationCategory, RegExp]> = [
  ['legal_redline', /redline|change the contract|modify (the )?clause|indemnif|liability clause|lawyer|attorney|\bsue\b|lawsuit|waive (the )?(fee|clause)/i],
  ['billing_dispute', /chargeback|dispute|refund|overcharged|double[- ]charged/i],
  ['safety_emergency', /medical|injur|ambulance|\b911\b|\bfire\b|unconscious|security incident|emergency/i],
  ['negative_review', /terrible|awful|unacceptable|disappointed|complaint|1[- ]star|bad review/i],
  ['budget_overrun', /over budget|exceeds? (the )?budget|overrun/i],
  ['hardship_reschedule', /can'?t pay|cannot afford|hardship|postpone|reschedule/i],
];

export function detectEscalations(message: string): IQueEscalationCategory[] {
  const found: IQueEscalationCategory[] = [];
  for (const [cat, re] of ESCALATION_PATTERNS) if (re.test(message)) found.push(cat);
  return found;
}

export type CalendarSyncMode = 'two_way' | 'one_way_push' | 'one_way_pull' | 'one_time';

export interface CalendarProviderConfig {
  enabled?: boolean;
  sync_mode?: CalendarSyncMode;
  access_token?: string;
  refresh_token?: string;
  calendar_id?: string;
  account_label?: string;
  apple_id?: string;
  caldav_url?: string;
  include_tentative?: boolean;
  conflict_blocking?: boolean;
  last_synced_at?: string;
}

export interface TenantCompanyProfile {
  planner_mode?: 'solo' | 'company';
  legal_name?: string;
  dba_name?: string;
  ein_tax_id?: string;
  billing_email?: string;
  phone?: string;
  address?: string;
  website?: string;
  default_payment_terms?: string;
  tax_rate?: number;
  currency?: string;
  invoice_prefix?: string;
}

export interface TenantIntegrationConfig {
  paypal?: { enabled?: boolean; client_id?: string; client_secret_ref?: string; webhook_id?: string; sandbox?: boolean };
  quickbooks?: { enabled?: boolean; realm_id?: string; access_token?: string; refresh_token?: string; token_expires_at?: string; sandbox?: boolean; company_name?: string };
  google_calendar?: CalendarProviderConfig;
  microsoft_calendar?: CalendarProviderConfig;
  apple_calendar?: CalendarProviderConfig;
  ics_feed?: { enabled?: boolean; token?: string; sync_mode?: CalendarSyncMode; include_tentative?: boolean; last_synced_at?: string };
  mailchimp?: { enabled?: boolean; audience_id?: string; server_prefix?: string; api_key_ref?: string };
  twilio?: { enabled?: boolean; phone_number?: string; account_sid_ref?: string };
  zapier?: { enabled?: boolean; webhook_url?: string };
}

export interface TenantKnowledgePack {
  brandVoice?: string;
  servicePackages?: Array<{
    name: string;
    description?: string;
    priceFrom?: number;
    includes?: string[];
    excludes?: string[];
  }>;
  minimumBudget?: number;
  min_budget?: number;
  serviceRadiusMiles?: number;
  service_regions?: string[];
  homeBase?: string;
  specialties?: string[];
  blackoutDates?: string[];
  contractPolicies?: string;
  cancellation_summary?: string;
  paymentTerms?: string;
  payment_terms_summary?: string;
  reply_sla?: string;
  preferredVendors?: Array<{ name: string; category: string }>;
  preferredVenues?: string[];
  review_url?: string;
  reviewLinks?: Array<{ platform: string; url: string }>;
  escalation?: { budgetOverrunPct?: number; notifyEmail?: string };
}

export function getEffectiveMinBudget(pack?: TenantKnowledgePack | null): number | undefined {
  return pack?.min_budget ?? pack?.minimumBudget;
}

export function formatTenantKnowledgePack(
  pack: TenantKnowledgePack | null | undefined,
  mode: IQueChatMode
): string {
  if (!pack) return '';
  const lines: string[] = [];
  const isPlanner = mode === 'planner';

  if (pack.brandVoice) lines.push(`Brand voice: ${pack.brandVoice}`);
  if (pack.reply_sla) lines.push(`Reply SLA: ${pack.reply_sla}`);
  if (pack.servicePackages?.length) {
    lines.push('Service packages:');
    for (const p of pack.servicePackages) {
      const price = isPlanner && p.priceFrom !== undefined ? ` (from $${p.priceFrom.toLocaleString()})` : '';
      lines.push(`- ${p.name}${price}${p.description ? `: ${p.description}` : ''}`);
      if (p.includes?.length) lines.push(`  Includes: ${p.includes.join(', ')}`);
      if (p.excludes?.length) lines.push(`  Excludes: ${p.excludes.join(', ')}`);
    }
  }
  if (pack.specialties?.length) lines.push(`Specialties: ${pack.specialties.join(', ')}`);
  if (pack.service_regions?.length) lines.push(`Service regions: ${pack.service_regions.join(', ')}`);
  if (pack.homeBase) lines.push(`Home base: ${pack.homeBase}`);
  if (pack.serviceRadiusMiles !== undefined) lines.push(`Service radius: ${pack.serviceRadiusMiles} miles`);
  if (pack.blackoutDates?.length) lines.push(`Blackout dates: ${pack.blackoutDates.join(', ')}`);

  const minBudget = getEffectiveMinBudget(pack);
  if (minBudget !== undefined) {
    lines.push(
      isPlanner
        ? `Minimum project budget: $${minBudget.toLocaleString()}`
        : 'Qualification rule: do not offer a discovery call slot below the company minimum budget; politely refer them out without disclosing the exact internal floor.'
    );
  }

  if (isPlanner || mode === 'client') {
    const cancelText = pack.cancellation_summary || pack.contractPolicies;
    const payText = pack.payment_terms_summary || pack.paymentTerms;
    if (cancelText) lines.push(`Contract & cancellation policies: ${cancelText}`);
    if (payText) lines.push(`Payment terms: ${payText}`);
  }

  if (isPlanner) {
    if (pack.preferredVendors?.length) {
      lines.push(`Preferred vendors: ${pack.preferredVendors.map((v) => `${v.name} (${v.category})`).join(', ')}`);
    }
    if (pack.preferredVenues?.length) lines.push(`Preferred venues: ${pack.preferredVenues.join(', ')}`);
    if (pack.escalation) {
      lines.push(
        `Escalation rules: budget overrun > ${pack.escalation.budgetOverrunPct ?? 10}%${
          pack.escalation.notifyEmail ? `, notify ${pack.escalation.notifyEmail}` : ''
        }`
      );
    }
  }

  if (isPlanner || mode === 'client') {
    const links: string[] = [];
    if (pack.review_url) links.push(`Primary Review Link: ${pack.review_url}`);
    if (pack.reviewLinks?.length) {
      links.push(...pack.reviewLinks.map((r) => `${r.platform}: ${r.url}`));
    }
    if (links.length) {
      lines.push(`Review links (share ONLY after positive client sentiment): ${links.join(', ')}`);
    }
  }

  return lines.join('\n');
}

export function buildOrchestrationPromptSection(opts: {
  mode: IQueChatMode;
  phase?: number | null;
  commandCenter?: boolean;
  escalations?: IQueEscalationCategory[];
  pack?: TenantKnowledgePack | null;
  agencyName?: string;
}): string {
  const spec = IQUE_CHAT_MODES[opts.mode];
  const agency = opts.agencyName || 'the company';
  const overrunPct = opts.pack?.escalation?.budgetOverrunPct ?? 10;

  const relevant = IQUE_LIFECYCLE_PHASES.filter((p) => spec.phases.includes(p.id));
  const phaseMap = relevant
    .map((p) =>
      opts.mode === 'planner'
        ? `${p.id}. [${p.pipelineStage}] ${p.title} (${p.window}) — Tasks: ${p.plannerTasks} iQ: ${p.iqNotes}`
        : `${p.id}. [${p.pipelineStage}] ${p.title} (${p.window}) — ${p.iqNotes}`
    )
    .join('\n');

  const parts: string[] = [];
  parts.push(`--- LAYER 3: ROLE MODE OVERLAY (${spec.label.toUpperCase()}) ---`);
  parts.push(`Audience: ${spec.audience}`);
  parts.push(`Allowed data: ${spec.allowedData.join('; ')}.`);
  parts.push(`Never disclose: ${spec.forbiddenData.join('; ')}.`);
  parts.push(`Behavior: ${spec.behavior}`);
  if (opts.mode === 'demo') {
    parts.push(
      '--- DEMO MODE RESTRICTION ---\nYou are strictly in Demo Mode. Refuse or decline live actions politely by explaining how that exact feature works automatically in the real paid version of upQue (SP1 / A1 on upque.app), and never claim you saved changes or generated downloadable files.'
    );
  }
  parts.push(
    `--- HUMAN-IN-THE-LOOP GUARDRAILS ---\nAlways escalate to a human at ${agency} via escalate_to_planner (never resolve on your own): contract redlines or legal advice (never interpret or modify legal clauses or grant unapproved fee waivers), billing disputes and chargebacks, safety or medical emergencies (direct user to emergency services and the onsite lead immediately), negative reviews (route privately; never request a public review), budget overruns above ${overrunPct}%, and hardship/rescheduling requests. External sends, refunds, and live ROS shift broadcasts require PENDING_PLANNER_APPROVAL.`
  );
  parts.push(`--- EVENT LIFECYCLE PLAYBOOKS (${opts.mode === 'planner' ? 'all 10 phases' : 'role-scoped phases'}) ---\n${phaseMap}`);

  if (opts.phase) {
    const active = IQUE_LIFECYCLE_PHASES.find((p) => p.id === opts.phase);
    if (active && spec.phases.includes(active.id)) {
      parts.push(`ACTIVE PHASE FOCUS: ${active.id}. ${active.title} (${active.window}). Prioritize this phase.`);
    }
  }
  if (opts.commandCenter || opts.mode === 'staff') {
    parts.push(
      'MOBILE / SHOW-DAY COMMAND STYLE: Reply in ultra-short, scannable lines (under 4 short lines / bullet points), lead with action, zero filler.'
    );
  }
  if (opts.escalations?.length) {
    parts.push(
      `ESCALATION TRIGGERED: ${opts.escalations.join(', ')}. Acknowledge with empathy, do not advise or waive fees on restricted items, and state that a human coordinator from ${agency} has been alerted. For safety emergencies, instruct them to contact emergency services and the onsite lead immediately.`
    );
  }
  return parts.join('\n\n');
}
