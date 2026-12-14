import { NextResponse } from 'next/server';
import type { Document, Filter } from 'mongodb';
import { z } from 'zod';
import {
  UPQUE_COLLECTIONS,
  ALLOWED_UPQUE_COLLECTIONS,
  isMongoConfigured,
  getMongoDb,
  executeMongoBridgeOperation,
  resolveIQueTenant,
  type MongoBridgeFilter,
} from '@/lib/mongodb';
import { isAppwriteConfigured, APPWRITE_CONFIG } from '@/lib/appwrite';
import { isSafeMongoField } from '@/lib/security';
import { isNonProdDevBypassEnabled, resolveTenantContext } from '@/lib/tenant';

const PLANNER_ONLY_BRIDGE_COLLECTIONS = new Set([
  'ledger_items',
  'vendor_splits',
  'contracts',
  'agency_settings',
  'booking_leads',
  'crm_contacts',
  'invoices',
  'payments',
  'ique_environments',
]);

const NON_PLANNER_READONLY_COLLECTIONS = new Set([
  'agencies',
  'vendors',
  'events',
  'documents',
  'staff',
  'event_staff_assignments',
  'templates',
  'run_of_show_cues',
  'cues',
  'dj_setlists',
  'dj_tracks',
]);

const leafFilterSchema = z.object({
  field: z.string().refine(isSafeMongoField, 'Unsafe filter field'),
  op: z.enum(['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'ilike', 'like', 'is', 'not_null', 'contains']),
  value: z.unknown(),
});

const bridgeFilterSchema: z.ZodType<MongoBridgeFilter> = z.union([
  leafFilterSchema,
  z.object({
    field: z.literal('$or'),
    op: z.literal('or'),
    value: z.array(leafFilterSchema).max(10),
  }),
]);

const dbRequestSchema = z.object({
  collection: z.string().min(1),
  operation: z.enum(['select', 'insert', 'update', 'upsert', 'delete']),
  filters: z.array(bridgeFilterSchema).max(25).optional(),
  data: z
    .union([
      z.record(z.string(), z.unknown()),
      z.array(z.record(z.string(), z.unknown())).max(100),
    ])
    .optional(),
  sort: z
    .array(
      z.object({
        field: z.string().refine(isSafeMongoField, 'Unsafe sort field'),
        ascending: z.boolean(),
      })
    )
    .max(5)
    .optional(),
  limit: z.number().int().min(1).max(500).optional(),
  offset: z.number().int().min(0).max(10000).optional(),
  single: z.boolean().optional(),
  countOnly: z.boolean().optional(),
  onConflict: z.string().max(120).optional(),
});

/**
 * GET /api/db
 * Returns live diagnostics for Mastermind operators only.
 */
export async function GET(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (ctx.role !== 'Mastermind') {
    return NextResponse.json({ error: 'Forbidden — Mastermind role required' }, { status: 403 });
  }

  const appwriteConfigured = isAppwriteConfigured();
  const mongoConfigured = isMongoConfigured();
  const isDevBypass = isNonProdDevBypassEnabled();

  let mongoPingOk = false;
  let mongoLatencyMs: number | null = null;

  if (mongoConfigured) {
    const start = Date.now();
    try {
      const db = await getMongoDb();
      await db.command({ ping: 1 });
      mongoPingOk = true;
      mongoLatencyMs = Date.now() - start;
    } catch {
      mongoPingOk = false;
    }
  }

  return NextResponse.json({
    stack: 'github-student-pack',
    isDevBypass,
    appwrite: {
      provider: 'Appwrite Pro (Education Plan)',
      configured: appwriteConfigured,
      endpoint: APPWRITE_CONFIG.endpoint,
      projectId: appwriteConfigured ? APPWRITE_CONFIG.projectId : 'pending-env-setup',
      services: ['Auth & OAuth (30+)', 'Realtime WebSockets (DJ Cues)', 'Storage CDN (150 GB)'],
      status: appwriteConfigured ? 'connected' : 'dev-mock-active',
    },
    mongodb: {
      provider: 'MongoDB Atlas + Vector Search',
      configured: mongoConfigured,
      connected: mongoPingOk,
      latencyMs: mongoLatencyMs,
      database: process.env.MONGODB_DB_NAME || 'upque',
      vectorIndex: process.env.MONGODB_VECTOR_INDEX || 'ique_vector_index',
      totalCollections: UPQUE_COLLECTIONS.length,
      collections: UPQUE_COLLECTIONS,
      status: mongoPingOk ? 'connected' : mongoConfigured ? 'connection-error' : 'dev-mock-active',
    },
  });
}

function buildBridgeTenantFilter(opts: {
  collection: string;
  userId: string;
  userEmail?: string | null;
  agencyId: string;
  ownerId: string;
  isPlanner: boolean;
}): Filter<Document> {
  const { collection, userId, userEmail, agencyId, ownerId, isPlanner } = opts;
  if (collection === 'profiles') {
    return { id: userId };
  }
  if (collection === 'agencies') {
    return { $or: [{ owner_id: userId }, { owner_id: ownerId }, { id: agencyId }] };
  }
  if (collection === 'agency_settings') {
    return { $or: [{ owner_id: ownerId }, { agency_id: agencyId }] };
  }
  if (collection === 'ique_memory') {
    return isPlanner
      ? { agency_id: agencyId }
      : { agency_id: agencyId, user_id: userId };
  }
  const tenantOr: Filter<Document>[] = [
    { owner_id: ownerId },
    { agency_id: agencyId },
    { user_id: userId },
  ];
  if (!isPlanner && userEmail) {
    const emailRe = new RegExp(`^${userEmail.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    if (collection === 'events') tenantOr.push({ client_email: emailRe });
    if (collection === 'vendors') tenantOr.push({ email: emailRe });
    if (collection === 'staff' || collection === 'event_staff_assignments') {
      tenantOr.push({ email: emailRe }, { staff_id: userId });
    }
  }
  return { $or: tenantOr };
}

function stampTenantOwnership(
  row: Record<string, unknown>,
  collection: string,
  userId: string,
  agencyId: string,
  ownerId: string
): Record<string, unknown> {
  if (collection === 'profiles') {
    const cleanProfile = { ...row };
    delete cleanProfile.role;
    delete cleanProfile.owner_id;
    delete cleanProfile.agency_id;
    delete cleanProfile.subscription_tier;
    delete cleanProfile.subscription_status;
    return { ...cleanProfile, id: userId };
  }
  const clean = { ...row };
  clean.owner_id = ownerId;
  if (!['templates', 'support_tickets'].includes(collection)) {
    clean.agency_id = agencyId;
  }
  if (collection === 'event_tasks' || collection === 'support_messages') {
    clean.user_id = userId;
  }
  return clean;
}

/**
 * POST /api/db
 * Executes a strictly tenant-scoped bridged collection query or mutation against MongoDB Atlas.
 */
export async function POST(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) {
    return NextResponse.json({ data: null, error: { message: 'Unauthorized' } }, { status: 401 });
  }
  const caller = { id: ctx.userId, email: ctx.userEmail };

  if (!isMongoConfigured()) {
    return NextResponse.json({ data: [], error: null, mode: 'dev-mock' }, { status: 200 });
  }

  try {
    const rawBody = await req.json();
    const parsed = dbRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { data: null, error: { message: 'Invalid database request payload' } },
        { status: 400 }
      );
    }
    const body = parsed.data;

    if (!ALLOWED_UPQUE_COLLECTIONS.has(body.collection)) {
      return NextResponse.json(
        { data: null, error: { message: `Invalid or unsupported collection: ${body.collection}` } },
        { status: 400 }
      );
    }

    const tenant = await resolveIQueTenant(caller);
    const isPlanner = tenant.userRole === 'Mastermind' || tenant.userRole === 'Coordinator';

    if (!isPlanner && PLANNER_ONLY_BRIDGE_COLLECTIONS.has(body.collection)) {
      return NextResponse.json(
        { data: null, error: { message: 'Forbidden for your role' } },
        { status: 403 }
      );
    }

    if (
      !isPlanner &&
      NON_PLANNER_READONLY_COLLECTIONS.has(body.collection) &&
      body.operation !== 'select'
    ) {
      return NextResponse.json(
        { data: null, error: { message: 'Forbidden write for your role' } },
        { status: 403 }
      );
    }

    const mandatoryFilter = buildBridgeTenantFilter({
      collection: body.collection,
      userId: caller.id,
      userEmail: caller.email,
      agencyId: tenant.agencyId,
      ownerId: tenant.ownerId,
      isPlanner,
    });

    let sanitizedData = body.data;
    if (sanitizedData && (body.operation === 'insert' || body.operation === 'upsert' || body.operation === 'update')) {
      sanitizedData = Array.isArray(sanitizedData)
        ? sanitizedData.map((r) =>
            stampTenantOwnership(r, body.collection, caller.id, tenant.agencyId, tenant.ownerId)
          )
        : stampTenantOwnership(sanitizedData, body.collection, caller.id, tenant.agencyId, tenant.ownerId);
    }

    const result = await executeMongoBridgeOperation({
      ...body,
      data: sanitizedData,
      mandatoryFilter,
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      {
        data: null,
        error: { message: err instanceof Error ? err.message : 'Invalid request' },
      },
      { status: 400 }
    );
  }
}
