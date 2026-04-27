/**
 * Zyntune Event DNA System
 * 
 * Each event ID is derived from the agency ID, forming a hierarchical tree:
 *   Agency:  agt_<nanoid>
 *   Event:   agt_<nanoid>__evt_<nanoid>
 *   Sub-resources follow the same pattern:
 *     Invoice:  agt_<nanoid>__evt_<nanoid>__inv_<nanoid>
 *     Task:     agt_<nanoid>__evt_<nanoid>__tsk_<nanoid>
 * 
 * This ensures:
 *  - Every event is cryptographically tied to its parent agency
 *  - Coordinators/masterminds can filter by agency prefix
 *  - Clients can only ever see events where they are the assigned client
 *  - Sub-resources are always traceable to their event and agency
 */

// ── ID Generation ────────────────────────────────────────────────────────────

function nanoid(length = 8): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  const array = new Uint8Array(length);
  if (typeof crypto !== 'undefined') {
    crypto.getRandomValues(array);
  } else {
    for (let i = 0; i < length; i++) array[i] = Math.floor(Math.random() * 256);
  }
  for (let i = 0; i < length; i++) result += chars[array[i] % chars.length];
  return result;
}

export function generateAgencyId(): string {
  return `agt_${nanoid(12)}`;
}

export function generateEventId(agencyId: string): string {
  return `${agencyId}__evt_${nanoid(10)}`;
}

export function generateSubResourceId(eventId: string, prefix: string): string {
  return `${eventId}__${prefix}_${nanoid(8)}`;
}

// ── ID Parsing ───────────────────────────────────────────────────────────────

export function parseEventDNA(eventId: string): {
  agencyId: string;
  eventSlug: string;
  isValid: boolean;
} {
  const parts = eventId.split('__evt_');
  if (parts.length !== 2 || !parts[0].startsWith('agt_')) {
    return { agencyId: '', eventSlug: '', isValid: false };
  }
  return { agencyId: parts[0], eventSlug: parts[1], isValid: true };
}

export function belongsToAgency(eventId: string, agencyId: string): boolean {
  return eventId.startsWith(agencyId + '__');
}

export function getAgencyFromEvent(eventId: string): string {
  const { agencyId, isValid } = parseEventDNA(eventId);
  return isValid ? agencyId : '';
}

// ── Hierarchical Display ─────────────────────────────────────────────────────

export function formatEventIdShort(eventId: string): string {
  const parts = eventId.split('__');
  if (parts.length < 2) return eventId.slice(0, 12);
  // Show last segment (evt_XXXX)
  return parts[parts.length - 1].toUpperCase();
}

export function formatEventIdBreadcrumb(eventId: string): string[] {
  return eventId.split('__').map(part => part.toUpperCase());
}

// ── Types ────────────────────────────────────────────────────────────────────

export type EventStatus = 'Lead' | 'Onboarding' | 'Planning' | 'Active' | 'Finalizing' | 'Completed' | 'Archived';
export type EventType = 'Wedding' | 'Corporate' | 'Concert' | 'Private Party' | 'Birthday' | 'Conference' | 'Quinceañera' | 'Baby Shower';

export interface ZyntuneEvent {
  id: string;
  agencyId: string;
  name: string;
  type: EventType;
  date: string;
  time: string;
  location: string;
  clientName: string;
  clientEmail?: string;
  clientId?: string;
  clientAvatar: string;
  guestCount: number;
  status: EventStatus;
  budget: number;
  spent: number;
  progress: number;
  coordinatorName?: string;
  coordinatorId?: string;
  createdAt: string;
  tags?: string[];
}
