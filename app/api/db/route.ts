import { NextResponse } from 'next/server';
import {
  UPQUE_COLLECTIONS,
  ALLOWED_UPQUE_COLLECTIONS,
  isMongoConfigured,
  getMongoDb,
  executeMongoBridgeOperation,
  type MongoBridgeFilter,
} from '@/lib/mongodb';
import { isAppwriteConfigured, APPWRITE_CONFIG, verifyAppwriteJwt } from '@/lib/appwrite';

/**
 * GET /api/db
 * Returns live status and health diagnostics for the GitHub Student Developer Pack stack:
 *  - Appwrite Pro (Education Plan): Auth, Realtime WebSockets & 150 GB Storage CDN
 *  - MongoDB Atlas: Core Document Collections & iQue Atlas Vector Search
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

/**
 * POST /api/db
 * Executes a bridged collection query or mutation against MongoDB Atlas.
 */
export async function POST(req: Request) {
  if (process.env.NEXT_PUBLIC_DEV_BYPASS !== 'true') {
    const token = (req.headers.get('authorization') ?? '').replace('Bearer ', '').trim();
    const user = token ? await verifyAppwriteJwt(token) : null;
    if (!user) {
      return NextResponse.json({ data: null, error: { message: 'Unauthorized' } }, { status: 401 });
    }
  }

  if (!isMongoConfigured()) {
    return NextResponse.json(
      { data: [], error: null, mode: 'dev-mock' },
      { status: 200 }
    );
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

    const result = await executeMongoBridgeOperation(body);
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
