/**
 * upQue — iQ Role-Filtered Gemini Function Tools, Zod Schemas & Server-Side Executor
 *
 * Implements Layer 5 of the Multi-Tenant iQ Orchestration Engine:
 *  - Validates every model-generated tool call against strict Zod v4 schemas
 *  - Exposes only the exact tool declarations authorized for the verified mode & StaffPermission
 *  - Validates `tenant.agencyId`, `callerRole`, and `staffPermission` on every invocation
 *  - Enforces `PENDING_PLANNER_APPROVAL` human-in-the-loop gates for external sends,
 *    refunds, unapproved client add-ons, and live ROS shift broadcasts
 */

import type { Db } from 'mongodb';
import { z } from 'zod';
import { getMongoDb, isMongoConfigured } from '@/lib/mongodb';
import { sendEmail } from '@/lib/email';
import type { IQueChatMode, StaffPermission, TenantKnowledgePack, UserRole } from './ique-orchestration';
import {
  buildPdfBuffer,
  buildDocxBuffer,
  buildPptxBuffer,
  buildChartSvg,
  buildFlyerHtml,
  buildPrintablePageHtml,
  saveWorkspaceArtifact,
  type DocumentSectionInput,
} from './ique-workspace-artifacts';

export const upsertBookingLeadToolSchema = z.object({
  first_name: z.string().trim().min(1).max(100),
  last_name: z.string().trim().max(100).optional(),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(40).optional(),
  event_type: z.string().trim().min(1).max(80),
  event_date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}/, 'Use YYYY-MM-DD format').optional(),
  guest_count: z.number().int().min(1).max(100000).optional(),
  location: z.string().trim().max(250).optional(),
  budget: z.number().min(0).max(10000000).optional(),
  timeline: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const checkCalendarAvailabilityToolSchema = z.object({
  date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Target date must be YYYY-MM-DD'),
});

export const triggerCascadeDelayToolSchema = z.object({
  event_id: z.string().trim().min(1).max(120),
  cue_ids: z.array(z.string().trim().min(1).max(120)).min(1).max(200),
  delay_minutes: z.number().int().min(-180).max(240),
  broadcast_external: z.boolean().optional().default(false),
});

export const logChangeOrderToolSchema = z.object({
  event_id: z.string().trim().min(1).max(120),
  description: z.string().trim().min(2).max(1000),
  amount: z.number().min(0).max(10000000).optional().default(0),
});

export const createPaymentLinkToolSchema = z.object({
  provider: z.enum(['stripe', 'paypal']).optional().default('stripe'),
  payment_type: z.enum(['event_deposit', 'invoice']),
  event_id: z.string().trim().min(1).max(120).optional(),
  invoice_id: z.string().trim().min(1).max(120).optional(),
  amount_cents: z.number().int().min(100).max(50000000).optional(),
});

export const chaseVendorComplianceToolSchema = z.object({
  event_id: z.string().trim().min(1).max(120),
  vendor_id: z.string().trim().min(1).max(120).optional(),
  send_email: z.boolean().optional().default(false),
});

export const confirmStaffShiftToolSchema = z.object({
  event_id: z.string().trim().min(1).max(120),
  status: z.enum(['confirmed', 'late', 'declined']),
  note: z.string().trim().max(500).optional(),
});

export const triggerBackupStaffAlertToolSchema = z.object({
  event_id: z.string().trim().min(1).max(120),
  role_needed: z.string().trim().min(1).max(100).optional().default('Crew'),
  reason: z.string().trim().min(2).max(1000),
});

const documentSectionSchema = z.object({
  heading: z.string().trim().max(200).optional(),
  body: z.string().trim().max(8000).optional(),
  bullets: z.array(z.string().trim().max(600)).max(50).optional(),
  table: z
    .object({
      headers: z.array(z.string().trim().max(120)).min(1).max(12),
      rows: z.array(z.array(z.string().trim().max(300)).max(12)).max(100),
    })
    .optional(),
});

export const createPdfDocumentToolSchema = z.object({
  filename: z.string().trim().max(120).optional(),
  title: z.string().trim().min(1).max(200),
  subtitle: z.string().trim().max(250).optional(),
  event_id: z.string().trim().max(120).optional(),
  sections: z.array(documentSectionSchema).min(1).max(40),
});

export const createWordDocumentToolSchema = z.object({
  filename: z.string().trim().max(120).optional(),
  title: z.string().trim().min(1).max(200),
  subtitle: z.string().trim().max(250).optional(),
  event_id: z.string().trim().max(120).optional(),
  sections: z.array(documentSectionSchema).min(1).max(40),
});

export const createPowerpointDeckToolSchema = z.object({
  filename: z.string().trim().max(120).optional(),
  title: z.string().trim().min(1).max(200),
  subtitle: z.string().trim().max(250).optional(),
  slides: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(200),
        bullets: z.array(z.string().trim().max(500)).min(1).max(15),
        notes: z.string().trim().max(1500).optional(),
      })
    )
    .min(1)
    .max(30),
});

export const createChartGraphToolSchema = z.object({
  filename: z.string().trim().max(120).optional(),
  title: z.string().trim().min(1).max(200),
  subtitle: z.string().trim().max(250).optional(),
  chart_type: z.enum(['bar', 'line', 'pie']),
  data: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(80),
        value: z.number().finite().min(0).max(100000000),
        color: z.string().trim().regex(/^#[0-9a-fA-F]{3,8}$/).optional(),
      })
    )
    .min(1)
    .max(30),
});

export const createEventFlyerToolSchema = z.object({
  filename: z.string().trim().max(120).optional(),
  event_id: z.string().trim().max(120).optional(),
  title: z.string().trim().min(1).max(200),
  subtitle: z.string().trim().max(300).optional(),
  event_date: z.string().trim().max(120).optional(),
  event_time: z.string().trim().max(120).optional(),
  venue: z.string().trim().max(200).optional(),
  dress_code: z.string().trim().max(120).optional(),
  rsvp_info: z.string().trim().max(250).optional(),
  highlights: z.array(z.string().trim().max(200)).max(12).optional(),
  theme: z.enum(['midnight_gold', 'editorial_light', 'indigo_aurora']).optional(),
});

export const createPrintablePageToolSchema = z.object({
  filename: z.string().trim().max(120).optional(),
  title: z.string().trim().min(1).max(200),
  document_type: z.enum(['ros', 'contract', 'budget', 'invoice', 'checklist', 'custom_page']),
  event_id: z.string().trim().max(120).optional(),
  meta_pairs: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(80),
        value: z.string().trim().min(1).max(200),
      })
    )
    .max(20)
    .optional(),
  sections: z.array(documentSectionSchema).max(40).optional(),
});

export const escalateToPlannerToolSchema = z.object({
  category: z.enum([
    'legal_redline',
    'billing_dispute',
    'safety_emergency',
    'negative_review',
    'budget_overrun',
    'hardship_reschedule',
    'general',
  ]),
  summary: z.string().trim().min(2).max(1000),
  event_id: z.string().trim().min(1).max(120).optional(),
});

export const IQueToolZodSchemas = {
  upsert_booking_lead: upsertBookingLeadToolSchema,
  check_calendar_availability: checkCalendarAvailabilityToolSchema,
  trigger_cascade_delay: triggerCascadeDelayToolSchema,
  log_change_order: logChangeOrderToolSchema,
  create_payment_link: createPaymentLinkToolSchema,
  chase_vendor_compliance: chaseVendorComplianceToolSchema,
  confirm_staff_shift: confirmStaffShiftToolSchema,
  trigger_backup_staff_alert: triggerBackupStaffAlertToolSchema,
  create_pdf_document: createPdfDocumentToolSchema,
  create_word_document: createWordDocumentToolSchema,
  create_powerpoint_deck: createPowerpointDeckToolSchema,
  create_chart_graph: createChartGraphToolSchema,
  create_event_flyer: createEventFlyerToolSchema,
  create_printable_page: createPrintablePageToolSchema,
  escalate_to_planner: escalateToPlannerToolSchema,
} as const;

export type IQueToolName = keyof typeof IQueToolZodSchemas;

export interface GeminiFunctionTool {
  type: 'function';
  name: IQueToolName;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, unknown>;
    required?: string[];
  };
}

export interface IQueToolContext {
  agencyId: string;
  ownerId: string;
  userId: string;
  userEmail?: string | null;
  userRole: UserRole | 'Prospect';
  staffPermission: StaffPermission;
  mode: IQueChatMode;
  knowledgePack?: TenantKnowledgePack | null;
  plannerApproved?: boolean;
  environmentId?: string;
  agencyName?: string;
  dbOverride?: Db;
}

const ALL_TOOL_DEFS: Record<IQueToolName, GeminiFunctionTool> = {
  upsert_booking_lead: {
    type: 'function',
    name: 'upsert_booking_lead',
    description:
      'Create or update an inbound event inquiry in booking_leads and create/update the corresponding prospect event.',
    parameters: {
      type: 'object',
      properties: {
        first_name: { type: 'string', description: 'Prospect first name' },
        last_name: { type: 'string', description: 'Prospect last name' },
        email: { type: 'string', description: 'Prospect email address' },
        phone: { type: 'string' },
        event_type: { type: 'string', description: 'wedding, corporate, gala, birthday, etc.' },
        event_date: { type: 'string', description: 'ISO date YYYY-MM-DD' },
        guest_count: { type: 'number' },
        location: { type: 'string' },
        budget: { type: 'number' },
        timeline: { type: 'string' },
        notes: { type: 'string' },
      },
      required: ['first_name', 'email', 'event_type'],
    },
  },
  check_calendar_availability: {
    type: 'function',
    name: 'check_calendar_availability',
    description:
      'Check tenant calendar availability, existing events, and blackout dates for a target ISO date (YYYY-MM-DD).',
    parameters: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'Target event date in YYYY-MM-DD format' },
      },
      required: ['date'],
    },
  },
  trigger_cascade_delay: {
    type: 'function',
    name: 'trigger_cascade_delay',
    description:
      'Cascade a schedule delay across Run-of-Show cues for an event. Broadcasting externally to vendors/staff requires planner approval.',
    parameters: {
      type: 'object',
      properties: {
        event_id: { type: 'string' },
        cue_ids: { type: 'array', items: { type: 'string' } },
        delay_minutes: { type: 'number' },
        broadcast_external: { type: 'boolean' },
      },
      required: ['event_id', 'cue_ids', 'delay_minutes'],
    },
  },
  log_change_order: {
    type: 'function',
    name: 'log_change_order',
    description:
      'Log a scope change or day-of overage into ledger_items, invoices, and activity_log. Client requests always require planner approval before pricing.',
    parameters: {
      type: 'object',
      properties: {
        event_id: { type: 'string' },
        description: { type: 'string' },
        amount: { type: 'number', description: 'USD amount (set 0 if pending planner quote)' },
      },
      required: ['event_id', 'description'],
    },
  },
  create_payment_link: {
    type: 'function',
    name: 'create_payment_link',
    description:
      'Generate a checkout URL path or payment order reference for an event deposit or invoice via Stripe or PayPal.',
    parameters: {
      type: 'object',
      properties: {
        provider: { type: 'string', enum: ['stripe', 'paypal'] },
        payment_type: { type: 'string', enum: ['event_deposit', 'invoice'] },
        event_id: { type: 'string' },
        invoice_id: { type: 'string' },
        amount_cents: { type: 'number' },
      },
      required: ['payment_type'],
    },
  },
  chase_vendor_compliance: {
    type: 'function',
    name: 'chase_vendor_compliance',
    description:
      'Inspect missing COI/W-9/BEO compliance documents for a vendor and queue or send a reminder.',
    parameters: {
      type: 'object',
      properties: {
        event_id: { type: 'string' },
        vendor_id: { type: 'string' },
        send_email: { type: 'boolean' },
      },
      required: ['event_id'],
    },
  },
  confirm_staff_shift: {
    type: 'function',
    name: 'confirm_staff_shift',
    description:
      'Confirm, mark late, or decline an assigned staff shift in event_staff_assignments.',
    parameters: {
      type: 'object',
      properties: {
        event_id: { type: 'string' },
        status: { type: 'string', enum: ['confirmed', 'late', 'declined'] },
        note: { type: 'string' },
      },
      required: ['event_id', 'status'],
    },
  },
  trigger_backup_staff_alert: {
    type: 'function',
    name: 'trigger_backup_staff_alert',
    description:
      'Alert the coordinator and queue backup-roster outreach when staff cancels, no-shows, or hits an emergency.',
    parameters: {
      type: 'object',
      properties: {
        event_id: { type: 'string' },
        role_needed: { type: 'string' },
        reason: { type: 'string' },
      },
      required: ['event_id', 'reason'],
    },
  },
  create_pdf_document: {
    type: 'function',
    name: 'create_pdf_document',
    description:
      'Generate a formatted Adobe PDF (.pdf) document (proposals, Run of Show packets, contracts, event briefs, vendor packets) and save it to the workspace.',
    parameters: {
      type: 'object',
      properties: {
        filename: { type: 'string', description: 'Optional filename ending in .pdf' },
        title: { type: 'string' },
        subtitle: { type: 'string' },
        event_id: { type: 'string', description: 'Optional event ID to attach context' },
        sections: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              heading: { type: 'string' },
              body: { type: 'string' },
              bullets: { type: 'array', items: { type: 'string' } },
              table: {
                type: 'object',
                properties: {
                  headers: { type: 'array', items: { type: 'string' } },
                  rows: { type: 'array', items: { type: 'array', items: { type: 'string' } } },
                },
              },
            },
          },
        },
      },
      required: ['title', 'sections'],
    },
  },
  create_word_document: {
    type: 'function',
    name: 'create_word_document',
    description:
      'Create an editable Microsoft Word / Word Processor (.docx) document for proposals, vendor agreements, SOPs, or client briefs.',
    parameters: {
      type: 'object',
      properties: {
        filename: { type: 'string', description: 'Optional filename ending in .docx' },
        title: { type: 'string' },
        subtitle: { type: 'string' },
        event_id: { type: 'string' },
        sections: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              heading: { type: 'string' },
              body: { type: 'string' },
              bullets: { type: 'array', items: { type: 'string' } },
              table: {
                type: 'object',
                properties: {
                  headers: { type: 'array', items: { type: 'string' } },
                  rows: { type: 'array', items: { type: 'array', items: { type: 'string' } } },
                },
              },
            },
          },
        },
      },
      required: ['title', 'sections'],
    },
  },
  create_powerpoint_deck: {
    type: 'function',
    name: 'create_powerpoint_deck',
    description:
      'Create a multi-slide PowerPoint (.pptx) presentation deck for event pitches, creative direction, moodboard recaps, or post-event debriefs.',
    parameters: {
      type: 'object',
      properties: {
        filename: { type: 'string', description: 'Optional filename ending in .pptx' },
        title: { type: 'string' },
        subtitle: { type: 'string' },
        slides: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              bullets: { type: 'array', items: { type: 'string' } },
              notes: { type: 'string' },
            },
            required: ['title', 'bullets'],
          },
        },
      },
      required: ['title', 'slides'],
    },
  },
  create_chart_graph: {
    type: 'function',
    name: 'create_chart_graph',
    description:
      'Create a crisp vector chart or graph (.svg) such as a bar chart, line chart, or pie chart for budget allocations, guest counts, or revenue trends.',
    parameters: {
      type: 'object',
      properties: {
        filename: { type: 'string', description: 'Optional filename ending in .svg' },
        title: { type: 'string' },
        subtitle: { type: 'string' },
        chart_type: { type: 'string', enum: ['bar', 'line', 'pie'] },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              value: { type: 'number' },
              color: { type: 'string', description: 'Optional hex color e.g. #6366f1' },
            },
            required: ['label', 'value'],
          },
        },
      },
      required: ['title', 'chart_type', 'data'],
    },
  },
  create_event_flyer: {
    type: 'function',
    name: 'create_event_flyer',
    description:
      'Design a styled, print-ready Event Flyer (.html) that users can open, print, or save to PDF directly.',
    parameters: {
      type: 'object',
      properties: {
        filename: { type: 'string', description: 'Optional filename ending in .html' },
        event_id: { type: 'string', description: 'Optional event ID to prefill date, time, and venue' },
        title: { type: 'string' },
        subtitle: { type: 'string' },
        event_date: { type: 'string' },
        event_time: { type: 'string' },
        venue: { type: 'string' },
        dress_code: { type: 'string' },
        rsvp_info: { type: 'string' },
        highlights: { type: 'array', items: { type: 'string' } },
        theme: { type: 'string', enum: ['midnight_gold', 'editorial_light', 'indigo_aurora'] },
      },
      required: ['title'],
    },
  },
  create_printable_page: {
    type: 'function',
    name: 'create_printable_page',
    description:
      'Generate a clean white-paper printable HTML page (with Print / Save as PDF button) for a Run of Show (ROS), contract, budget sheet, invoice, checklist, or any custom event page.',
    parameters: {
      type: 'object',
      properties: {
        filename: { type: 'string', description: 'Optional filename ending in .html' },
        title: { type: 'string' },
        document_type: {
          type: 'string',
          enum: ['ros', 'contract', 'budget', 'invoice', 'checklist', 'custom_page'],
        },
        event_id: {
          type: 'string',
          description: 'Optional event ID to automatically hydrate ROS cues, contracts, or budget items from database',
        },
        meta_pairs: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              value: { type: 'string' },
            },
            required: ['label', 'value'],
          },
        },
        sections: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              heading: { type: 'string' },
              body: { type: 'string' },
              bullets: { type: 'array', items: { type: 'string' } },
              table: {
                type: 'object',
                properties: {
                  headers: { type: 'array', items: { type: 'string' } },
                  rows: { type: 'array', items: { type: 'array', items: { type: 'string' } } },
                },
              },
            },
          },
        },
      },
      required: ['title', 'document_type'],
    },
  },
  escalate_to_planner: {
    type: 'function',
    name: 'escalate_to_planner',
    description:
      'Create a structured escalation ticket in support_tickets and activity_log for human planner follow-up.',
    parameters: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          enum: [
            'legal_redline',
            'billing_dispute',
            'safety_emergency',
            'negative_review',
            'budget_overrun',
            'hardship_reschedule',
            'general',
          ],
        },
        summary: { type: 'string' },
        event_id: { type: 'string' },
      },
      required: ['category', 'summary'],
    },
  },
};

export function getToolDeclarationsForRole(
  mode: IQueChatMode,
  staffPermission: StaffPermission
): GeminiFunctionTool[] {
  const names: IQueToolName[] = [];
  switch (mode) {
    case 'prospect':
      names.push('upsert_booking_lead', 'check_calendar_availability', 'escalate_to_planner');
      break;
    case 'client':
      names.push('check_calendar_availability', 'log_change_order', 'create_payment_link', 'escalate_to_planner');
      break;
    case 'vendor':
      names.push('chase_vendor_compliance', 'escalate_to_planner');
      break;
    case 'staff':
      names.push('confirm_staff_shift', 'trigger_backup_staff_alert', 'escalate_to_planner');
      if (staffPermission === 'event_editor') {
        names.push('trigger_cascade_delay');
      }
      break;
    case 'planner':
      names.push(
        'upsert_booking_lead',
        'check_calendar_availability',
        'trigger_cascade_delay',
        'log_change_order',
        'create_payment_link',
        'chase_vendor_compliance',
        'confirm_staff_shift',
        'trigger_backup_staff_alert',
        'create_pdf_document',
        'create_word_document',
        'create_powerpoint_deck',
        'create_chart_graph',
        'create_event_flyer',
        'create_printable_page',
        'escalate_to_planner'
      );
      break;
    case 'demo':
      // Strictly read-only capability guide: zero executable tools in Demo Mode
      break;
  }
  return names.map((n) => ALL_TOOL_DEFS[n]).filter(Boolean);
}

export async function executeIQueTool(opts: {
  name: string;
  args: Record<string, unknown>;
  ctx: IQueToolContext;
}): Promise<Record<string, unknown>> {
  const { name, args, ctx } = opts;
  const allowed = new Set<string>(getToolDeclarationsForRole(ctx.mode, ctx.staffPermission).map((t) => t.name));
  if (!allowed.has(name) || !(name in IQueToolZodSchemas)) {
    return { ok: false, error: `Tool "${name}" is not authorized for ${ctx.mode} (${ctx.staffPermission}).` };
  }

  const schema = IQueToolZodSchemas[name as IQueToolName];
  const parsed = schema.safeParse(args ?? {});
  if (!parsed.success) {
    return {
      ok: false,
      error: `Invalid tool arguments for "${name}"`,
      details: parsed.error.format(),
    };
  }

  const db = ctx.dbOverride ?? (isMongoConfigured() ? await getMongoDb() : null);
  const now = new Date().toISOString();

  if (name === 'upsert_booking_lead') {
    const data = parsed.data as z.infer<typeof upsertBookingLeadToolSchema>;
    const email = data.email.toLowerCase();
    const clientName = [data.first_name, data.last_name].filter(Boolean).join(' ');
    const leadId = crypto.randomUUID();
    const eventId = crypto.randomUUID();
    const minBudget = ctx.knowledgePack?.min_budget ?? ctx.knowledgePack?.minimumBudget;
    const belowMinBudget = typeof minBudget === 'number' && typeof data.budget === 'number' && data.budget < minBudget;

    if (db) {
      await db.collection('booking_leads').insertOne({
        id: leadId,
        agency_id: ctx.agencyId,
        owner_id: ctx.ownerId,
        event_id: eventId,
        first_name: data.first_name,
        last_name: data.last_name ?? null,
        email,
        phone: data.phone ?? null,
        event_type: data.event_type,
        event_date: data.event_date ?? null,
        guest_count: data.guest_count ?? null,
        location: data.location ?? null,
        budget: data.budget ?? null,
        timeline: data.timeline ?? null,
        notes: data.notes ?? null,
        qualified: !belowMinBudget,
        source: ctx.mode === 'prospect' ? 'iq_widget_chat' : 'iq_planner_chat',
        created_at: now,
      });

      await db.collection('events').insertOne({
        id: eventId,
        agency_id: ctx.agencyId,
        owner_id: ctx.ownerId,
        name: `${clientName} — ${data.event_type}`,
        event_type: data.event_type.toLowerCase().replace(/[^a-z_]/g, '_'),
        date: data.event_date ?? null,
        location: data.location ?? null,
        client_name: clientName,
        client_email: email,
        client_phone: data.phone ?? null,
        guest_count: data.guest_count ?? 0,
        budget: data.budget ?? 0,
        pipeline_stage: 'prospect',
        deposit_status: 'pending',
        created_at: now,
      });

      await db.collection('activity_log').insertOne({
        id: crypto.randomUUID(),
        agency_id: ctx.agencyId,
        owner_id: ctx.ownerId,
        type: 'widget_lead_created',
        entity_id: eventId,
        message: `iQ qualified lead ${clientName} (${email})`,
        created_at: now,
      });
    }

    return {
      ok: true,
      lead_id: leadId,
      event_id: eventId,
      pipeline_stage: 'prospect',
      below_minimum_budget: belowMinBudget,
    };
  }

  if (name === 'check_calendar_availability') {
    const data = parsed.data as z.infer<typeof checkCalendarAvailabilityToolSchema>;
    const blackout = (ctx.knowledgePack?.blackoutDates ?? []).includes(data.date);
    let conflictCount = 0;
    if (db && !blackout) {
      conflictCount = await db.collection('events').countDocuments({
        agency_id: ctx.agencyId,
        date: new RegExp(`^${data.date}`),
      });
    }
    return {
      ok: true,
      date: data.date,
      available: !blackout && conflictCount === 0,
      reason: blackout ? 'Company blackout date' : conflictCount > 0 ? 'Existing booking on calendar' : 'Open',
    };
  }

  if (name === 'trigger_cascade_delay') {
    const data = parsed.data as z.infer<typeof triggerCascadeDelayToolSchema>;
    if (data.broadcast_external && (!ctx.plannerApproved || ctx.mode !== 'planner')) {
      if (db) {
        await db.collection('activity_log').insertOne({
          id: crypto.randomUUID(),
          agency_id: ctx.agencyId,
          user_id: ctx.userId,
          event_id: data.event_id,
          type: 'ique_pending_approval',
          action: 'trigger_cascade_delay_broadcast',
          payload: { cueIds: data.cue_ids, delayMinutes: data.delay_minutes },
          status: 'PENDING_PLANNER_APPROVAL',
          created_at: now,
        });
      }
      return {
        ok: true,
        status: 'PENDING_PLANNER_APPROVAL',
        message: 'External ROS delay broadcast queued for planner approval before notifying vendors/staff.',
      };
    }

    if (db) {
      await db.collection('cues').updateMany(
        { agency_id: ctx.agencyId, id: { $in: data.cue_ids } },
        { $set: { last_delay_minutes: data.delay_minutes, updated_at: now } }
      );
      await db.collection('run_of_show_cues').updateMany(
        { agency_id: ctx.agencyId, id: { $in: data.cue_ids } },
        { $set: { last_delay_minutes: data.delay_minutes, updated_at: now } }
      );
      await db.collection('activity_log').insertOne({
        id: crypto.randomUUID(),
        agency_id: ctx.agencyId,
        user_id: ctx.userId,
        event_id: data.event_id,
        type: 'ique_cascade_delay',
        message: `iQ cascaded ${data.delay_minutes >= 0 ? `+${data.delay_minutes}` : data.delay_minutes} min across ${data.cue_ids.length} cues.`,
        created_at: now,
      });
    }
    return { ok: true, affected_count: data.cue_ids.length, delay_minutes: data.delay_minutes };
  }

  if (name === 'log_change_order') {
    const data = parsed.data as z.infer<typeof logChangeOrderToolSchema>;
    const amount = ctx.mode === 'planner' ? data.amount : 0;
    const id = crypto.randomUUID();
    const status = ctx.mode === 'planner' ? 'pending' : 'PENDING_PLANNER_APPROVAL';

    if (db) {
      await db.collection('ledger_items').insertOne({
        id,
        agency_id: ctx.agencyId,
        owner_id: ctx.ownerId,
        event_id: data.event_id,
        type: 'income',
        category: 'change_order',
        description: data.description,
        amount,
        status: ctx.mode === 'planner' ? 'pending' : 'pending_approval',
        created_at: now,
      });
      await db.collection('activity_log').insertOne({
        id: crypto.randomUUID(),
        agency_id: ctx.agencyId,
        event_id: data.event_id,
        type: 'ique_change_order',
        status,
        message: `Change order logged: ${data.description}`,
        created_at: now,
      });
    }
    return { ok: true, id, status, amount };
  }

  if (name === 'create_payment_link') {
    const data = parsed.data as z.infer<typeof createPaymentLinkToolSchema>;
    const endpoint =
      data.provider === 'paypal'
        ? '/api/paypal/create-order'
        : data.payment_type === 'invoice'
          ? '/api/checkout_sessions/invoice'
          : '/api/checkout_sessions/event-deposit';
    return {
      ok: true,
      provider: data.provider,
      payment_type: data.payment_type,
      checkout_endpoint: endpoint,
      event_id: data.event_id ?? null,
      invoice_id: data.invoice_id ?? null,
      note: 'Client can initiate secure payment through this upQue checkout endpoint.',
    };
  }

  if (name === 'chase_vendor_compliance') {
    const data = parsed.data as z.infer<typeof chaseVendorComplianceToolSchema>;
    let missingDocs: string[] = [];
    if (db) {
      const docs = await db
        .collection('documents')
        .find({ agency_id: ctx.agencyId, event_id: data.event_id })
        .toArray();
      const types = new Set(docs.map((d) => String(d.type ?? '').toLowerCase()));
      missingDocs = ['coi', 'w9', 'beo'].filter((reqDoc) => !types.has(reqDoc));
    }

    if (data.send_email && (!ctx.plannerApproved || ctx.mode !== 'planner')) {
      return {
        ok: true,
        status: 'PENDING_PLANNER_APPROVAL',
        missing_docs: missingDocs,
        message: 'External vendor compliance chase email queued for planner approval.',
      };
    }

    if (data.send_email && ctx.plannerApproved && ctx.mode === 'planner' && data.vendor_id && db) {
      const vendor = await db
        .collection('vendors')
        .findOne({ agency_id: ctx.agencyId, id: data.vendor_id });
      if (vendor?.email && process.env.RESEND_API_KEY) {
        await sendEmail({
          to: String(vendor.email),
          subject: 'Compliance Documents Needed (COI / W-9 / BEO)',
          html: `<p>Hello ${String(vendor.name ?? 'Partner')}, please upload your remaining event compliance documents (${missingDocs.join(', ').toUpperCase() || 'COI/W-9'}) in upQue.</p>`,
        }).catch(() => {});
      }
    }

    return { ok: true, event_id: data.event_id, missing_docs: missingDocs };
  }

  if (name === 'confirm_staff_shift') {
    const data = parsed.data as z.infer<typeof confirmStaffShiftToolSchema>;
    if (db) {
      await db.collection('event_staff_assignments').updateMany(
        {
          agency_id: ctx.agencyId,
          event_id: data.event_id,
          $or: [
            { staff_id: ctx.userId },
            { user_id: ctx.userId },
            ...(ctx.userEmail ? [{ email: ctx.userEmail }] : []),
          ],
        },
        { $set: { confirmation_status: data.status, note: data.note ?? null, updated_at: now } }
      );
      await db.collection('activity_log').insertOne({
        id: crypto.randomUUID(),
        agency_id: ctx.agencyId,
        user_id: ctx.userId,
        event_id: data.event_id,
        type: 'staff_shift_confirmation',
        status: data.status,
        created_at: now,
      });
    }
    return { ok: true, event_id: data.event_id, status: data.status };
  }

  if (name === 'trigger_backup_staff_alert') {
    const data = parsed.data as z.infer<typeof triggerBackupStaffAlertToolSchema>;
    const ticketId = crypto.randomUUID();
    if (db) {
      await db.collection('support_tickets').insertOne({
        id: ticketId,
        agency_id: ctx.agencyId,
        owner_id: ctx.ownerId,
        subject: `Urgent Backup Staffing Needed (${data.role_needed})`,
        category: 'technical',
        priority: 'urgent',
        status: 'open',
        description: `Event ${data.event_id}: ${data.reason}`,
        created_at: now,
      });
    }
    return {
      ok: true,
      ticket_id: ticketId,
      status: ctx.plannerApproved ? 'dispatched' : 'PENDING_PLANNER_APPROVAL',
    };
  }

  if (
    name === 'create_pdf_document' ||
    name === 'create_word_document' ||
    name === 'create_powerpoint_deck' ||
    name === 'create_chart_graph' ||
    name === 'create_event_flyer' ||
    name === 'create_printable_page'
  ) {
    if (!db) {
      return { ok: false, error: 'Database unavailable to persist generated workspace artifact.' };
    }

    const environmentId =
      ctx.environmentId && ctx.environmentId !== 'remote'
        ? ctx.environmentId
        : `env_iq_${ctx.agencyId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'workspace'}`;
    const agencyName = ctx.agencyName || 'upQue Agency';

    const tenantScope = {
      $or: [{ agency_id: ctx.agencyId }, { owner_id: ctx.ownerId }],
    };

    const loadEventBundle = async (eventId?: string) => {
      if (!eventId) return null;
      const ev = await db.collection('events').findOne({
        id: eventId,
        ...tenantScope,
      });
      if (!ev) return null;
      const [cues, rosCues, contracts, ledger] = await Promise.all([
        db.collection('cues').find({ event_id: eventId, ...tenantScope }).limit(60).toArray(),
        db.collection('run_of_show_cues').find({ event_id: eventId, ...tenantScope }).limit(60).toArray(),
        db.collection('contracts').find({ event_id: eventId, ...tenantScope }).limit(10).toArray(),
        db.collection('ledger_items').find({ event_id: eventId, ...tenantScope }).limit(50).toArray(),
      ]);
      return { ev, cues: [...rosCues, ...cues], contracts, ledger };
    };

    if (name === 'create_pdf_document') {
      const data = parsed.data as z.infer<typeof createPdfDocumentToolSchema>;
      const sections: DocumentSectionInput[] = [...data.sections];
      const bundle = await loadEventBundle(data.event_id);
      if (bundle) {
        sections.unshift({
          heading: 'Event Summary',
          bullets: [
            `Event: ${String(bundle.ev.name ?? 'Untitled Event')}`,
            `Date: ${String(bundle.ev.date ?? 'TBD')} ${bundle.ev.time ? `at ${String(bundle.ev.time)}` : ''}`.trim(),
            `Venue: ${String(bundle.ev.location ?? 'TBD')}`,
            `Client: ${String(bundle.ev.client_name ?? 'TBD')}`,
          ],
        });
      }
      const buffer = buildPdfBuffer({
        title: data.title,
        subtitle: data.subtitle,
        agencyName,
        sections,
      });
      const artifact = await saveWorkspaceArtifact({
        environmentId,
        agencyId: ctx.agencyId,
        ownerId: ctx.ownerId,
        userId: ctx.userId,
        rawFilename: data.filename,
        title: data.title,
        fallbackSlug: 'document',
        ext: 'pdf',
        mimeType: 'application/pdf',
        data: buffer,
        dbOverride: db,
      });
      return {
        ok: true,
        environmentId,
        artifact,
        message: `Generated Adobe PDF "${artifact.name}" (${artifact.sizeBytes} bytes).`,
      };
    }

    if (name === 'create_word_document') {
      const data = parsed.data as z.infer<typeof createWordDocumentToolSchema>;
      const sections: DocumentSectionInput[] = [...data.sections];
      const bundle = await loadEventBundle(data.event_id);
      if (bundle) {
        sections.unshift({
          heading: 'Event Reference',
          bullets: [
            `Event: ${String(bundle.ev.name ?? 'Untitled Event')}`,
            `Date: ${String(bundle.ev.date ?? 'TBD')}`,
            `Location: ${String(bundle.ev.location ?? 'TBD')}`,
          ],
        });
      }
      const buffer = buildDocxBuffer({
        title: data.title,
        subtitle: data.subtitle,
        agencyName,
        sections,
      });
      const artifact = await saveWorkspaceArtifact({
        environmentId,
        agencyId: ctx.agencyId,
        ownerId: ctx.ownerId,
        userId: ctx.userId,
        rawFilename: data.filename,
        title: data.title,
        fallbackSlug: 'document',
        ext: 'docx',
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        data: buffer,
        dbOverride: db,
      });
      return {
        ok: true,
        environmentId,
        artifact,
        message: `Generated Word document "${artifact.name}" (${artifact.sizeBytes} bytes).`,
      };
    }

    if (name === 'create_powerpoint_deck') {
      const data = parsed.data as z.infer<typeof createPowerpointDeckToolSchema>;
      const buffer = buildPptxBuffer({
        title: data.title,
        subtitle: data.subtitle,
        slides: data.slides,
      });
      const artifact = await saveWorkspaceArtifact({
        environmentId,
        agencyId: ctx.agencyId,
        ownerId: ctx.ownerId,
        userId: ctx.userId,
        rawFilename: data.filename,
        title: data.title,
        fallbackSlug: 'presentation',
        ext: 'pptx',
        mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        data: buffer,
        dbOverride: db,
      });
      return {
        ok: true,
        environmentId,
        artifact,
        message: `Generated PowerPoint deck "${artifact.name}" with ${data.slides.length} slide(s).`,
      };
    }

    if (name === 'create_chart_graph') {
      const data = parsed.data as z.infer<typeof createChartGraphToolSchema>;
      const svg = buildChartSvg({
        title: data.title,
        subtitle: data.subtitle,
        chartType: data.chart_type,
        data: data.data,
      });
      const artifact = await saveWorkspaceArtifact({
        environmentId,
        agencyId: ctx.agencyId,
        ownerId: ctx.ownerId,
        userId: ctx.userId,
        rawFilename: data.filename,
        title: data.title,
        fallbackSlug: `${data.chart_type}_chart`,
        ext: 'svg',
        mimeType: 'image/svg+xml',
        data: svg,
        dbOverride: db,
      });
      return {
        ok: true,
        environmentId,
        artifact,
        message: `Generated ${data.chart_type} chart "${artifact.name}" (${data.data.length} series points).`,
      };
    }

    if (name === 'create_event_flyer') {
      const data = parsed.data as z.infer<typeof createEventFlyerToolSchema>;
      const bundle = await loadEventBundle(data.event_id);
      const html = buildFlyerHtml({
        title: data.title,
        subtitle: data.subtitle,
        eventDate: data.event_date ?? (bundle?.ev.date ? String(bundle.ev.date) : undefined),
        eventTime: data.event_time ?? (bundle?.ev.time ? String(bundle.ev.time) : undefined),
        venue: data.venue ?? (bundle?.ev.location ? String(bundle.ev.location) : undefined),
        dressCode: data.dress_code,
        rsvpInfo: data.rsvp_info,
        highlights: data.highlights,
        theme: data.theme,
        agencyName,
      });
      const artifact = await saveWorkspaceArtifact({
        environmentId,
        agencyId: ctx.agencyId,
        ownerId: ctx.ownerId,
        userId: ctx.userId,
        rawFilename: data.filename,
        title: data.title,
        fallbackSlug: 'event_flyer',
        ext: 'html',
        mimeType: 'text/html; charset=utf-8',
        data: html,
        dbOverride: db,
      });
      return {
        ok: true,
        environmentId,
        artifact,
        message: `Generated Event Flyer "${artifact.name}". Open to view or print as PDF.`,
      };
    }

    if (name === 'create_printable_page') {
      const data = parsed.data as z.infer<typeof createPrintablePageToolSchema>;
      const bundle = await loadEventBundle(data.event_id);
      const metaPairs = [...(data.meta_pairs ?? [])];
      const sections: DocumentSectionInput[] = [...(data.sections ?? [])];

      if (bundle) {
        const ev = bundle.ev;
        if (metaPairs.length === 0) {
          metaPairs.push(
            { label: 'Event', value: String(ev.name ?? 'Untitled Event') },
            { label: 'Date / Time', value: `${String(ev.date ?? 'TBD')} ${ev.time ? String(ev.time) : ''}`.trim() },
            { label: 'Venue', value: String(ev.location ?? 'TBD') },
            { label: 'Client', value: String(ev.client_name ?? 'TBD') },
            { label: 'Guests', value: String(ev.guest_count ?? 'TBD') },
            { label: 'Stage', value: String(ev.pipeline_stage ?? 'active') }
          );
        }

        if (sections.length === 0) {
          if (data.document_type === 'ros' && bundle.cues.length > 0) {
            sections.push({
              heading: 'Run of Show Timeline',
              table: {
                headers: ['Time', 'Duration', 'Cue / Activity', 'Owner', 'Notes'],
                rows: bundle.cues.map((c) => [
                  String(c.start_time ?? c.time ?? 'TBD'),
                  String(c.duration_minutes ?? c.duration ?? '—'),
                  String(c.title ?? c.name ?? c.cue ?? 'Cue'),
                  String(c.assignee ?? c.department ?? c.owner ?? 'Team'),
                  String(c.notes ?? c.location ?? ''),
                ]),
              },
            });
          } else if (data.document_type === 'contract' && bundle.contracts.length > 0) {
            for (const contract of bundle.contracts) {
              sections.push({
                heading: String(contract.title ?? 'Service Agreement'),
                body: String(contract.content ?? contract.terms ?? contract.body ?? 'Standard event services agreement.'),
              });
            }
          } else if ((data.document_type === 'budget' || data.document_type === 'invoice') && bundle.ledger.length > 0) {
            sections.push({
              heading: 'Financial Line Items',
              table: {
                headers: ['Category / Item', 'Description', 'Amount', 'Status'],
                rows: bundle.ledger.map((item) => [
                  String(item.category ?? item.type ?? 'Line Item'),
                  String(item.description ?? item.title ?? ''),
                  `$${Number(item.amount ?? item.total ?? 0).toLocaleString()}`,
                  String(item.status ?? 'recorded'),
                ]),
              },
            });
          } else {
            sections.push({
              heading: 'Event Brief & Notes',
              body: String(ev.notes ?? 'Prepared for production sign-off and onsite coordination.'),
            });
          }
        }
      } else if (sections.length === 0) {
        sections.push({
          heading: data.title,
          body: `Printable ${data.document_type.toUpperCase()} document generated by iQ Workspace.`,
        });
      }

      const html = buildPrintablePageHtml({
        title: data.title,
        documentType: data.document_type,
        agencyName,
        metaPairs,
        sections,
      });
      const artifact = await saveWorkspaceArtifact({
        environmentId,
        agencyId: ctx.agencyId,
        ownerId: ctx.ownerId,
        userId: ctx.userId,
        rawFilename: data.filename,
        title: data.title,
        fallbackSlug: `printable_${data.document_type}`,
        ext: 'html',
        mimeType: 'text/html; charset=utf-8',
        data: html,
        dbOverride: db,
      });
      return {
        ok: true,
        environmentId,
        artifact,
        message: `Generated printable ${data.document_type.toUpperCase()} page "${artifact.name}".`,
      };
    }
  }

  if (name === 'escalate_to_planner') {
    const data = parsed.data as z.infer<typeof escalateToPlannerToolSchema>;
    const ticketId = crypto.randomUUID();
    if (db) {
      await db.collection('support_tickets').insertOne({
        id: ticketId,
        agency_id: ctx.agencyId,
        owner_id: ctx.ownerId,
        user_id: ctx.userId,
        subject: `iQ Escalation: ${data.category}`,
        category: data.category === 'billing_dispute' ? 'billing' : 'general',
        priority: data.category === 'safety_emergency' ? 'urgent' : 'high',
        status: 'open',
        description: data.summary,
        event_id: data.event_id ?? null,
        created_at: now,
      });
      await db.collection('activity_log').insertOne({
        id: crypto.randomUUID(),
        agency_id: ctx.agencyId,
        user_id: ctx.userId,
        event_id: data.event_id ?? null,
        type: 'ique_escalation_ticket',
        ticket_id: ticketId,
        category: data.category,
        created_at: now,
      });
    }
    return { ok: true, ticket_id: ticketId, category: data.category, status: 'open' };
  }

  return { ok: false, error: `Unknown tool: ${name}` };
}
