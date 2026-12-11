import { NextResponse } from 'next/server';
import type { Document, Filter } from 'mongodb';
import {
  UPQUE_COLLECTIONS,
  ALLOWED_UPQUE_COLLECTIONS,
  isMongoConfigured,
  getMongoDb,
  executeMongoBridgeOperation,
  resolveIQueTenant,
  type MongoBridgeFilter,
} from '@/lib/mongodb';
import { isAppwriteConfigured, APPWRITE_CONFIG, verifyAppwriteJwt } from '@/lib/appwrite';

const PLANNER_ONLY_BRIDGE_COLLECTIONS = new Set([
  'ledger_items',
  'vendor_splits',
  'contracts',
  'agency_settings',
  'booking_leads',
  'crm_contacts',
]);

/**
 * GET /api/db
 * Returns live status and health diagnostics for the GitHub Student Developer Pack stack.
 */
export async function GET() {
  const appwriteConfigured = isAppwriteConfigured();
  const mongoConfigured = isMongoConfigured();
  const isDevBypass = process.env.NEXT_PUBLIC_DEV_BYPASS === 'true';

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
    return { ...row, id: userId };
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
  let caller: { id: string; email?: string | null };

  if (process.env.NEXT_PUBLIC_DEV_BYPASS === 'true') {
    caller = {
      id: 'dev-user-00000000-0000-0000-0000-000000000000',
      email: 'planner-dev@upque.app',
    };
  } else {
    const token = (req.headers.get('authorization') ?? '').replace('Bearer ', '').trim();
    const user = token ? await verifyAppwriteJwt(token) : null;
    if (!user) {
      return NextResponse.json({ data: null, error: { message: 'Unauthorized' } }, { status: 401 });
    }
    caller = user;
  }

  if (!isMongoConfigured()) {
    return NextResponse.json({ data: [], error: null, mode: 'dev-mock' }, { status: 200 });
  }

  try {
    const body = (await req.json()) as {
      collection: string;
      operation: 'select' | 'insert' | 'update' | 'upsert' | 'delete';
      filters?: MongoBridgeFilter[];
      data?: Record<string, unknown> | Record<string, unknown>[];
      sort?: { field: string; ascending: boolean }[];
      limit?: number;
      single?: boolean;
      countOnly?: boolean;
      onConflict?: string;
    };

    if (!body?.collection || !ALLOWED_UPQUE_COLLECTIONS.has(body.collection)) {
      return NextResponse.json(
        { data: null, error: { message: `Invalid or unsupported collection: ${body?.collection}` } },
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
      (body.collection === 'agencies' || body.collection === 'vendors') &&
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
