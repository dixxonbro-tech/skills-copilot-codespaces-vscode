import { MongoClient, ObjectId, type Db, type Collection, type Document, type Filter } from 'mongodb';
import { isSafeMongoField } from '@/lib/security';
import type {
  IQueChatMode,
  IQueVisibilityRole,
  StaffPermission,
  TenantIntegrationConfig,
  TenantKnowledgePack,
  UserRole,
} from './ique-orchestration';
import {
  normalizeServerUserRole,
  normalizeStaffPermission,
  resolveChatMode,
  visibilityRoleForCaller,
} from './ique-orchestration';

export type { IQueVisibilityRole };

/**
 * upQue — MongoDB Atlas ($50 Student Pack Credit + Free Cluster + Atlas Vector Search)
 *
 * Handles:
 *  1. Core Operational Collections:
 *     - agencies, events, vendors, tasks, cues, staff, activity_log
 *  2. iQue AI Vector Memory & Semantic Search (`ique_memory` collection + `$vectorSearch`)
 *  3. Financial & Pipeline Aggregation Rollups
 */

export const UPQUE_COLLECTIONS = [
  'activity_log',
  'agencies',
  'agency_settings',
  'booking_leads',
  'contracts',
  'crm_contacts',
  'cues',
  'decor_kits',
  'dj_setlists',
  'dj_tracks',
  'documents',
  'event_guests',
  'event_portals',
  'event_staff_assignments',
  'event_tasks',
  'events',
  'inventory_items',
  'invoices',
  'ique_environments',
  'ique_memory',
  'ledger_items',
  'music_requests',
  'payments',
  'profiles',
  'run_of_show_cues',
  'staff',
  'support_messages',
  'support_tickets',
  'tasks',
  'templates',
  'vendor_reviews',
  'vendor_splits',
  'vendors',
] as const;

export type UpQueCollectionName = (typeof UPQUE_COLLECTIONS)[number];

export const ALLOWED_UPQUE_COLLECTIONS = new Set<string>(UPQUE_COLLECTIONS);

export interface IQueMemoryDocument {
  id?: string;
  agency_id: string;
  user_id: string;
  event_id?: string | null;
  role: 'user' | 'iQue' | 'knowledge';
  role_visibility: IQueVisibilityRole[];
  title?: string;
  category?: 'platform' | 'guidelines' | 'faq' | 'playbook' | string;
  text: string;
  topic?: string;
  embedding?: number[];
  created_at: string;
}

const MONGODB_URI = process.env.MONGODB_URI || '';
const MONGODB_DB_NAME = process.env.MONGODB_DB_NAME || 'upque';
const MONGODB_VECTOR_INDEX = process.env.MONGODB_VECTOR_INDEX || 'ique_vector_index';

export function isMongoConfigured(): boolean {
  if (process.env.NODE_ENV === 'test' && globalThis.__upqueTestDb) {
    return true;
  }
  return Boolean(
    MONGODB_URI &&
      (MONGODB_URI.startsWith('mongodb://') || MONGODB_URI.startsWith('mongodb+srv://')) &&
      !MONGODB_URI.includes('placeholder')
  );
}

declare global {
  var __upqueMongoClientPromise: Promise<MongoClient> | undefined;
  var __upqueTestDb: Db | undefined;
  var __upqueMongoBridge:
    | {
        isMongoConfigured: () => boolean;
        executeMongoBridgeOperation: typeof executeMongoBridgeOperation;
      }
    | undefined;
}

/**
 * Returns a connection-pooled MongoClient cached across Next.js hot reloads.
 */
export async function getMongoClient(): Promise<MongoClient> {
  if (!isMongoConfigured()) {
    throw new Error('MongoDB Atlas URI is not configured in MONGODB_URI.');
  }

  if (!globalThis.__upqueMongoClientPromise) {
    const client = new MongoClient(MONGODB_URI, {
      maxPoolSize: 10,
      minPoolSize: 1,
      serverSelectionTimeoutMS: 5000,
    });
    globalThis.__upqueMongoClientPromise = client.connect().catch((err) => {
      globalThis.__upqueMongoClientPromise = undefined;
      throw err;
    });
  }

  return globalThis.__upqueMongoClientPromise;
}

export async function getMongoDb(): Promise<Db> {
  if (process.env.NODE_ENV === 'test' && globalThis.__upqueTestDb) {
    return globalThis.__upqueTestDb;
  }
  const client = await getMongoClient();
  return client.db(MONGODB_DB_NAME);
}

export async function getMongoCollection<TSchema extends Document = Document>(
  name: UpQueCollectionName | string
): Promise<Collection<TSchema>> {
  const db = await getMongoDb();
  return db.collection<TSchema>(name);
}

/**
 * Normalize MongoDB documents so every record includes a string `id` matching Supabase conventions.
 */
export function normalizeMongoDoc<T extends Record<string, unknown>>(doc: T | null): T | null {
  if (!doc) return null;
  const clone = { ...doc } as Record<string, unknown>;
  if (!clone.id && clone._id) {
    clone.id = String(clone._id);
  }
  delete clone._id;
  return clone as T;
}

export interface MongoBridgeFilter {
  field: string;
  op: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'ilike' | 'like' | 'is' | 'not_null' | 'contains' | 'or';
  value: unknown;
}

function buildSingleMongoCondition(f: MongoBridgeFilter): Filter<Document> | null {
  if (f.op === 'or' && Array.isArray(f.value)) {
    const subConds = (f.value as MongoBridgeFilter[])
      .map((sub) => buildSingleMongoCondition(sub))
      .filter((c): c is Filter<Document> => c !== null);
    return subConds.length > 0 ? { $or: subConds } : null;
  }

  if (!isSafeMongoField(f.field)) {
    throw new Error(`Invalid filter field: ${f.field}`);
  }

  switch (f.op) {
    case 'eq':
      if (f.field === 'id' && typeof f.value === 'string' && ObjectId.isValid(f.value)) {
        return { $or: [{ id: f.value }, { _id: new ObjectId(f.value) }] };
      }
      return { [f.field]: f.value };
    case 'neq':
      return { [f.field]: { $ne: f.value } };
    case 'is':
      return f.value === null ? { [f.field]: { $in: [null] } } : { [f.field]: f.value };
    case 'not_null':
      return { [f.field]: { $ne: null } };
    case 'gt':
      return { [f.field]: { $gt: f.value } };
    case 'gte':
      return { [f.field]: { $gte: f.value } };
    case 'lt':
      return { [f.field]: { $lt: f.value } };
    case 'lte':
      return { [f.field]: { $lte: f.value } };
    case 'in':
      return { [f.field]: { $in: Array.isArray(f.value) ? f.value : [f.value] } };
    case 'contains':
      return {
        [f.field]: Array.isArray(f.value) ? { $all: f.value } : { $in: [f.value] },
      };
    case 'ilike':
    case 'like': {
      const escaped = String(f.value ?? '')
        .slice(0, 200)
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        .replace(/%/g, '.*');
      return {
        [f.field]: {
          $regex: `^${escaped}$`,
          ...(f.op === 'ilike' ? { $options: 'i' } : {}),
        },
      };
    }
  }
  return null;
}

export function buildMongoFilter(filters: MongoBridgeFilter[] = []): Filter<Document> {
  const conditions = filters
    .map((f) => buildSingleMongoCondition(f))
    .filter((c): c is Filter<Document> => c !== null);
  if (conditions.length === 0) return {};
  if (conditions.length === 1) return conditions[0];
  return { $and: conditions };
}

/**
 * Execute a generic table operation against MongoDB Atlas.
 * Used by both server-side `getSupabaseAdmin()` and `POST /api/db`.
 */
export async function executeMongoBridgeOperation(params: {
  collection: string;
  operation: 'select' | 'insert' | 'update' | 'upsert' | 'delete';
  filters?: MongoBridgeFilter[];
  data?: Record<string, unknown> | Record<string, unknown>[];
  sort?: { field: string; ascending: boolean }[];
  limit?: number;
  offset?: number;
  single?: boolean;
  countOnly?: boolean;
  onConflict?: string;
  mandatoryFilter?: Filter<Document>;
}): Promise<{ data: unknown; error: null | { message: string }; count?: number }> {
  if (!ALLOWED_UPQUE_COLLECTIONS.has(params.collection)) {
    return {
      data: null,
      error: { message: `Unknown collection: ${params.collection}` },
    };
  }
  try {
    const col = await getMongoCollection(params.collection);
    const userFilter = buildMongoFilter(params.filters);
    const filter: Filter<Document> = params.mandatoryFilter
      ? Object.keys(userFilter).length > 0
        ? { $and: [params.mandatoryFilter, userFilter] }
        : params.mandatoryFilter
      : userFilter;

    if (params.operation === 'select') {
      if (params.countOnly) {
        const count = await col.countDocuments(filter);
        return { data: null, count, error: null };
      }

      const sortSpec: Record<string, 1 | -1> = {};
      for (const s of params.sort ?? []) {
        sortSpec[s.field] = s.ascending ? 1 : -1;
      }

      if (params.single) {
        const doc = await col.findOne(filter, {
          sort: Object.keys(sortSpec).length ? sortSpec : undefined,
        });
        return { data: normalizeMongoDoc(doc), error: null };
      }

      let cursor = col.find(filter);
      if (Object.keys(sortSpec).length > 0) cursor = cursor.sort(sortSpec);
      if (params.offset && params.offset > 0) cursor = cursor.skip(params.offset);
      if (params.limit && params.limit > 0) cursor = cursor.limit(params.limit);

      const docs = await cursor.toArray();
      const count = docs.length;
      return {
        data: docs.map((d) => normalizeMongoDoc(d)),
        count,
        error: null,
      };
    }

    if (params.operation === 'insert') {
      const payload = params.data;
      const now = new Date().toISOString();
      if (Array.isArray(payload)) {
        const rows = payload.map((item) => ({
          ...item,
          id: typeof item.id === 'string' && item.id ? item.id : crypto.randomUUID(),
          created_at: typeof item.created_at === 'string' && item.created_at ? item.created_at : now,
        }));
        await col.insertMany(rows);
        const normalized = rows.map((r) => normalizeMongoDoc(r));
        return { data: params.single ? normalized[0] : normalized, error: null };
      } else if (payload) {
        const row = {
          ...payload,
          id: typeof payload.id === 'string' && payload.id ? payload.id : crypto.randomUUID(),
          created_at: typeof payload.created_at === 'string' && payload.created_at ? payload.created_at : now,
        };
        await col.insertOne(row);
        return { data: params.single ? normalizeMongoDoc(row) : [normalizeMongoDoc(row)], error: null };
      }
    }

    if (params.operation === 'update') {
      if (Object.keys(filter).length === 0) {
        return { data: null, error: { message: 'Update requires at least one filter condition.' } };
      }
      const payload = (Array.isArray(params.data) ? params.data[0] : params.data) ?? {};
      const cleanUpdate = { ...payload, updated_at: new Date().toISOString() };
      delete (cleanUpdate as Record<string, unknown>)._id;

      await col.updateMany(filter, { $set: cleanUpdate });
      const updated = params.single
        ? normalizeMongoDoc(await col.findOne(filter))
        : (await col.find(filter).toArray()).map((d) => normalizeMongoDoc(d));
      return { data: updated, error: null };
    }

    if (params.operation === 'upsert') {
      const rows = Array.isArray(params.data) ? params.data : params.data ? [params.data] : [];
      if (rows.length === 0) return { data: null, error: null };

      const now = new Date().toISOString();
      const conflictKeys = (params.onConflict ?? '')
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);

      const results: Record<string, unknown>[] = [];
      for (const rawRow of rows) {
        let resolvedFilter: Filter<Document> = { ...filter };
        if (Object.keys(resolvedFilter).length === 0) {
          if (conflictKeys.length > 0 && conflictKeys.every((k) => rawRow[k] !== undefined)) {
            resolvedFilter = Object.fromEntries(conflictKeys.map((k) => [k, rawRow[k]]));
          } else if (rawRow.id !== undefined) {
            resolvedFilter = { id: rawRow.id };
          } else if (rawRow.owner_id !== undefined) {
            resolvedFilter = { owner_id: rawRow.owner_id };
          } else {
            return {
              data: null,
              error: { message: 'Upsert requires an id, owner_id, onConflict key, or explicit filter.' },
            };
          }
        }

        const cleanUpdate: Record<string, unknown> = { ...rawRow, updated_at: now };
        delete cleanUpdate._id;
        delete cleanUpdate.created_at;

        const insertDefaults: Record<string, unknown> = {
          created_at: (rawRow.created_at as string) || now,
        };
        if (cleanUpdate.id === undefined) {
          insertDefaults.id = crypto.randomUUID();
        }

        await col.updateOne(
          resolvedFilter,
          { $set: cleanUpdate, $setOnInsert: insertDefaults },
          { upsert: true }
        );
        const doc = normalizeMongoDoc(await col.findOne(resolvedFilter));
        if (doc) results.push(doc);
      }

      return { data: params.single ? results[0] ?? null : results, error: null };
    }

    if (params.operation === 'delete') {
      if (Object.keys(filter).length === 0) {
        return { data: null, error: { message: 'Delete requires at least one filter condition.' } };
      }
      await col.deleteMany(filter);
      return { data: null, error: null };
    }

    return { data: null, error: null };
  } catch (err) {
    return {
      data: null,
      error: { message: err instanceof Error ? err.message : 'MongoDB operation failed' },
    };
  }
}

/**
 * Builds a strict tenant filter so Tenant A can never access Tenant B records.
 */
function buildTenantScopeFilter(
  agencyId: string,
  ownerId?: string,
  extra?: Filter<Document>
): Filter<Document> {
  const tenantOr: Filter<Document>[] = [{ agency_id: agencyId }];
  if (ownerId) {
    tenantOr.push({ owner_id: ownerId, agency_id: { $exists: false } });
    tenantOr.push({ owner_id: ownerId, agency_id: null });
  }
  const base: Filter<Document> = tenantOr.length === 1 ? tenantOr[0] : { $or: tenantOr };
  return extra ? { $and: [base, extra] } : base;
}

/**
 * Retrieve relevant iQ AI memory & live agency context from MongoDB Atlas.
 * Enforces strict tenant isolation (`agency_id`) and role-based redaction BEFORE
 * injecting anything into the model prompt.
 */
export async function getIQueAtlasContext(params: {
  userId: string;
  userEmail?: string | null;
  agencyId: string;
  ownerId?: string;
  mode: IQueChatMode;
  callerRole?: IQueVisibilityRole;
  staffPermission?: StaffPermission;
  eventId?: string | null;
  queryText: string;
  queryEmbedding?: number[];
  limit?: number;
  dbOverride?: Db;
}): Promise<{ context: string; activeStages: string[] }> {
  if (!params.dbOverride && !isMongoConfigured()) {
    return { context: '', activeStages: [] };
  }

  try {
    const db = params.dbOverride ?? (await getMongoDb());
    const memoryCol = db.collection<IQueMemoryDocument>('ique_memory');
    const maxItems = params.limit ?? 5;
    const { agencyId, ownerId, mode, userId, eventId } = params;
    const email = (params.userEmail ?? '').trim();
    const emailRe = email ? new RegExp(`^${email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') : null;
    const callerRole: IQueVisibilityRole =
      params.callerRole ??
      visibilityRoleForCaller(
        mode,
        mode === 'planner'
          ? 'Mastermind'
          : mode === 'prospect'
            ? 'Prospect'
            : mode === 'client'
              ? 'Client'
              : mode === 'vendor'
                ? 'Vendor'
                : 'DJ'
      );

    // Pre-filtered Atlas Vector Search & fallback filter
    const vectorFilter: Record<string, unknown> = {
      $and: [
        { agency_id: { $in: [agencyId, 'upque_global'] } },
        { role_visibility: { $eq: callerRole } },
        ...(eventId && !['Mastermind', 'Coordinator'].includes(callerRole)
          ? [{ event_id: { $in: [eventId, null] } }]
          : []),
      ],
    };

    let memories: IQueMemoryDocument[] = [];

    if (params.queryEmbedding && params.queryEmbedding.length > 0) {
      try {
        memories = (await memoryCol
          .aggregate([
            {
              $vectorSearch: {
                index: MONGODB_VECTOR_INDEX,
                path: 'embedding',
                queryVector: params.queryEmbedding,
                numCandidates: 60,
                limit: maxItems,
                filter: vectorFilter,
              },
            },
            {
              $project: {
                _id: 0,
                role: 1,
                title: 1,
                category: 1,
                text: 1,
                topic: 1,
                event_id: 1,
                created_at: 1,
                score: { $meta: 'vectorSearchScore' },
              },
            },
          ])
          .toArray()) as IQueMemoryDocument[];
      } catch {
        // Fall back to tenant-filtered .find() if vector index is unavailable or rebuilding
      }
    }

    if (memories.length === 0) {
      memories = await memoryCol
        .find(vectorFilter as Filter<IQueMemoryDocument>, {
          projection: { embedding: 0 },
        })
        .sort({ created_at: -1 })
        .limit(maxItems)
        .toArray();
    }

    const sections: string[] = [];
    const activeStagesSet = new Set<string>();
    const evExtra: Filter<Document> | undefined = eventId ? { id: eventId } : undefined;
    const byEventExtra: Filter<Document> | undefined = eventId ? { event_id: eventId } : undefined;

    if (mode === 'planner') {
      const [upcomingEvents, openTasks, legacyTasks, activeVendors, rosCues, invoices, contracts, assignments] =
        await Promise.all([
          db
            .collection('events')
            .find(buildTenantScopeFilter(agencyId, ownerId, evExtra))
            .sort({ date: 1 })
            .limit(8)
            .toArray(),
          db
            .collection('event_tasks')
            .find(buildTenantScopeFilter(agencyId, ownerId, { status: { $ne: 'Done' }, ...byEventExtra }))
            .limit(6)
            .toArray(),
          db
            .collection('tasks')
            .find(buildTenantScopeFilter(agencyId, ownerId, { status: { $ne: 'Done' }, ...byEventExtra }))
            .limit(6)
            .toArray(),
          db
            .collection('vendors')
            .find(buildTenantScopeFilter(agencyId, ownerId))
            .limit(8)
            .toArray(),
          db
            .collection('run_of_show_cues')
            .find(buildTenantScopeFilter(agencyId, ownerId, byEventExtra))
            .sort({ time: 1 })
            .limit(6)
            .toArray(),
          db
            .collection('invoices')
            .find(buildTenantScopeFilter(agencyId, ownerId, byEventExtra))
            .limit(5)
            .toArray(),
          db
            .collection('contracts')
            .find(buildTenantScopeFilter(agencyId, ownerId, byEventExtra))
            .limit(5)
            .toArray(),
          db
            .collection('event_staff_assignments')
            .find(buildTenantScopeFilter(agencyId, ownerId, byEventExtra))
            .limit(8)
            .toArray(),
        ]);

      for (const e of upcomingEvents) {
        if (typeof e.pipeline_stage === 'string') activeStagesSet.add(e.pipeline_stage);
      }

      if (upcomingEvents.length > 0) {
        sections.push(
          `Scoped Company Events:\n${upcomingEvents
            .map(
              (e) =>
                `- ${String(e.name ?? 'Untitled Event')} (id: ${String(e.id ?? e._id)}, stage: ${String(
                  e.pipeline_stage ?? 'active'
                )}, date: ${String(e.date ?? 'TBD')}, location: ${String(e.location ?? e.venue ?? 'TBD')}): Client ${String(
                  e.client_name ?? 'N/A'
                )}, Budget $${Number(e.budget ?? e.deposit_amount ?? 0).toLocaleString()}, Deposit ${String(
                  e.deposit_status ?? 'pending'
                )}`
            )
            .join('\n')}`
        );
      }

      const combinedTasks = [...openTasks, ...legacyTasks].slice(0, 8);
      if (combinedTasks.length > 0) {
        sections.push(
          `Open Tasks:\n${combinedTasks
            .map(
              (t) =>
                `- [${String(t.status ?? 'Todo')}] ${String(t.title ?? 'Task')} (Due: ${String(
                  t.dueDate ?? t.due_date ?? 'TBD'
                )})`
            )
            .join('\n')}`
        );
      }

      if (activeVendors.length > 0) {
        sections.push(
          `Vendor Roster:\n${activeVendors
            .map(
              (v) =>
                `- ${String(v.name ?? 'Vendor')} (${String(v.category ?? 'Partner')}, contract: ${String(
                  v.contract_status ?? 'none'
                )})`
            )
            .join('\n')}`
        );
      }

      if (rosCues.length > 0) {
        sections.push(
          `Upcoming Run-of-Show Cues:\n${rosCues
            .map((c) => `- ${String(c.time ?? 'TBD')}: ${String(c.title ?? c.name ?? 'Cue')}`)
            .join('\n')}`
        );
      }

      if (invoices.length > 0 || contracts.length > 0) {
        const invSummary = invoices
          .map(
            (i) =>
              `Inv ${String(i.invoice_number ?? i.id ?? '')}: $${Number(i.total_amount ?? 0).toLocaleString()} (${String(
                i.status ?? 'pending'
              )})`
          )
          .join('; ');
        const ctrSummary = contracts
          .map((c) => `${String(c.title ?? 'Contract')} (${String(c.status ?? 'draft')})`)
          .join('; ');
        sections.push(
          `Contracts & Billing:\n${[invSummary ? `Invoices: ${invSummary}` : '', ctrSummary ? `Contracts: ${ctrSummary}` : '']
            .filter(Boolean)
            .join('\n')}`
        );
      }

      if (assignments.length > 0) {
        sections.push(
          `Staffing Assignments:\n${assignments
            .map(
              (a) =>
                `- ${String(a.staff_name ?? a.staffName ?? a.email ?? 'Staff')} (${String(
                  a.role ?? 'Crew'
                )}, perm: ${String(a.permission ?? 'view_only')})`
            )
            .join('\n')}`
        );
      }
    } else if (mode === 'client' && emailRe) {
      // Client: own event(s) only. NEVER include vendor_splits, ledger_items, margins, or other clients.
      const events = await db
        .collection('events')
        .find(
          buildTenantScopeFilter(agencyId, ownerId, { client_email: emailRe, ...evExtra }),
          {
            projection: {
              id: 1,
              name: 1,
              date: 1,
              time: 1,
              location: 1,
              venue: 1,
              pipeline_stage: 1,
              deposit_status: 1,
              guest_count: 1,
            },
          }
        )
        .sort({ date: 1 })
        .limit(5)
        .toArray();

      const ownedEventIds = events.map((e) => String(e.id ?? e._id)).filter(Boolean);
      for (const e of events) {
        if (typeof e.pipeline_stage === 'string') activeStagesSet.add(e.pipeline_stage);
      }

      if (events.length > 0) {
        sections.push(
          `Your Events:\n${events
            .map(
              (e) =>
                `- ${String(e.name ?? 'Event')} (id: ${String(e.id ?? e._id)}) on ${String(e.date ?? 'TBD')} at ${String(
                  e.location ?? e.venue ?? 'TBD'
                )} (stage: ${String(e.pipeline_stage ?? 'active')}, deposit: ${String(e.deposit_status ?? 'pending')})`
            )
            .join('\n')}`
        );

        const [guestsCount, invoices, payments, portals, musicRequests] = await Promise.all([
          db
            .collection('event_guests')
            .countDocuments(buildTenantScopeFilter(agencyId, ownerId, { event_id: { $in: ownedEventIds } })),
          db
            .collection('invoices')
            .find(buildTenantScopeFilter(agencyId, ownerId, { event_id: { $in: ownedEventIds } }), {
              projection: { id: 1, invoice_number: 1, status: 1, total_amount: 1, due_date: 1, event_id: 1 },
            })
            .limit(5)
            .toArray(),
          db
            .collection('payments')
            .find(buildTenantScopeFilter(agencyId, ownerId, { event_id: { $in: ownedEventIds } }), {
              projection: { amount_paid: 1, payment_method: 1, created_at: 1, invoice_id: 1 },
            })
            .limit(5)
            .toArray(),
          db
            .collection('event_portals')
            .find(buildTenantScopeFilter(agencyId, ownerId, { event_id: { $in: ownedEventIds } }), {
              projection: { event_id: 1, status: 1 },
            })
            .limit(3)
            .toArray(),
          db
            .collection('music_requests')
            .find(buildTenantScopeFilter(agencyId, ownerId, { event_id: { $in: ownedEventIds } }), {
              projection: { title: 1, artist: 1, status: 1 },
            })
            .limit(5)
            .toArray(),
        ]);

        sections.push(`Your Guest List Count: ${guestsCount} guest record(s). Portals active: ${portals.length}.`);
        if (invoices.length > 0) {
          sections.push(
            `Your Invoices:\n${invoices
              .map(
                (i) =>
                  `- ${String(i.invoice_number ?? i.id ?? 'Invoice')}: $${Number(
                    i.total_amount ?? 0
                  ).toLocaleString()} (${String(i.status ?? 'pending')})`
              )
              .join('\n')}`
          );
        }
        if (payments.length > 0) {
          sections.push(
            `Recorded Payments:\n${payments
              .map(
                (p) =>
                  `- $${Number(p.amount_paid ?? 0).toLocaleString()} via ${String(p.payment_method ?? 'card')}`
              )
              .join('\n')}`
          );
        }
        if (musicRequests.length > 0) {
          sections.push(
            `Music Requests:\n${musicRequests
              .map((m) => `- ${String(m.title ?? 'Song')} (${String(m.status ?? 'pending')})`)
              .join('\n')}`
          );
        }
      }
    } else if (mode === 'vendor' && emailRe) {
      // Vendor: assigned event logistics only. Strict redaction of client budgets, margins, ledger_items, splits, and client contacts.
      const vendor = await db
        .collection('vendors')
        .findOne(buildTenantScopeFilter(agencyId, ownerId, { email: emailRe }), {
          projection: { id: 1, name: 1, category: 1, event_ids: 1, contract_status: 1 },
        });
      if (vendor) {
        sections.push(
          `Your Vendor Profile: ${String(vendor.name ?? 'Vendor')} (${String(
            vendor.category ?? 'Partner'
          )}, contract: ${String(vendor.contract_status ?? 'none')})`
        );
        const rawIds = Array.isArray(vendor.event_ids) ? (vendor.event_ids as unknown[]).map(String) : [];
        const assignedEventIds = eventId ? rawIds.filter((id) => id === eventId) : rawIds;
        if (assignedEventIds.length > 0) {
          const [events, rosCues, docs] = await Promise.all([
            db
              .collection('events')
              .find(buildTenantScopeFilter(agencyId, ownerId, { id: { $in: assignedEventIds } }), {
                projection: { id: 1, name: 1, date: 1, time: 1, location: 1, venue: 1, load_in: 1, pipeline_stage: 1 },
              })
              .limit(5)
              .toArray(),
            db
              .collection('run_of_show_cues')
              .find(buildTenantScopeFilter(agencyId, ownerId, { event_id: { $in: assignedEventIds } }), {
                projection: { time: 1, title: 1, name: 1, duration: 1, notes: 1 },
              })
              .sort({ time: 1 })
              .limit(8)
              .toArray(),
            db
              .collection('documents')
              .find(
                buildTenantScopeFilter(agencyId, ownerId, {
                  event_id: { $in: assignedEventIds },
                  type: { $in: ['event_brief', 'other', 'media'] },
                }),
                { projection: { name: 1, type: 1, status: 1 } }
              )
              .limit(8)
              .toArray(),
          ]);

          for (const e of events) {
            if (typeof e.pipeline_stage === 'string') activeStagesSet.add(e.pipeline_stage);
          }
          if (events.length > 0) {
            sections.push(
              `Assigned Event Logistics:\n${events
                .map(
                  (e) =>
                    `- ${String(e.name ?? 'Event')} on ${String(e.date ?? 'TBD')} at ${String(
                      e.location ?? e.venue ?? 'TBD'
                    )}, load-in: ${String(e.load_in ?? 'TBD')}`
                )
                .join('\n')}`
            );
          }
          if (rosCues.length > 0) {
            sections.push(
              `Run-of-Show Logistics Cues:\n${rosCues
                .map((c) => `- ${String(c.time ?? 'TBD')}: ${String(c.title ?? c.name ?? 'Cue')}`)
                .join('\n')}`
            );
          }
          if (docs.length > 0) {
            sections.push(
              `Compliance & Brief Docs:\n${docs
                .map((d) => `- ${String(d.name ?? 'Doc')} (${String(d.type ?? 'doc')}, status: ${String(d.status ?? 'pending')})`)
                .join('\n')}`
            );
          }
        }
      }
    } else if (mode === 'staff') {
      // DJ & Staff: assigned call sheets, cues, setlists, music requests, floor plan. Redact ALL financials and contracts.
      const assignmentFilter: Filter<Document> = {
        $or: [{ staff_id: userId }, { user_id: userId }, ...(emailRe ? [{ email: emailRe }] : [])],
        ...byEventExtra,
      };
      const assignments = await db
        .collection('event_staff_assignments')
        .find(buildTenantScopeFilter(agencyId, ownerId, assignmentFilter), {
          projection: { event_id: 1, role: 1, permission: 1, call_time: 1, uniform: 1, parking_note: 1 },
        })
        .limit(8)
        .toArray();
      const eventIds = assignments.map((a) => String(a.event_id ?? '')).filter(Boolean);
      if (eventIds.length > 0) {
        const [events, cues, rosCues, setlists, tracks, musicRequests] = await Promise.all([
          db
            .collection('events')
            .find(buildTenantScopeFilter(agencyId, ownerId, { id: { $in: eventIds } }), {
              projection: { id: 1, name: 1, date: 1, time: 1, location: 1, venue: 1, call_time: 1, pipeline_stage: 1, floor_plan_notes: 1 },
            })
            .toArray(),
          db
            .collection('cues')
            .find(buildTenantScopeFilter(agencyId, ownerId, { event_id: { $in: eventIds } }), {
              projection: { title: 1, time: 1, status: 1 },
            })
            .limit(8)
            .toArray(),
          db
            .collection('run_of_show_cues')
            .find(buildTenantScopeFilter(agencyId, ownerId, { event_id: { $in: eventIds } }), {
              projection: { title: 1, time: 1, notes: 1 },
            })
            .sort({ time: 1 })
            .limit(8)
            .toArray(),
          db
            .collection('dj_setlists')
            .find(buildTenantScopeFilter(agencyId, ownerId, { event_id: { $in: eventIds } }), {
              projection: { id: 1, name: 1, genre: 1, duration_minutes: 1 },
            })
            .limit(5)
            .toArray(),
          db
            .collection('dj_tracks')
            .find(buildTenantScopeFilter(agencyId, ownerId), {
              projection: { title: 1, artist: 1, bpm: 1, key: 1 },
            })
            .limit(8)
            .toArray(),
          db
            .collection('music_requests')
            .find(buildTenantScopeFilter(agencyId, ownerId, { event_id: { $in: eventIds } }), {
              projection: { title: 1, artist: 1, status: 1 },
            })
            .limit(8)
            .toArray(),
        ]);

        for (const e of events) {
          if (typeof e.pipeline_stage === 'string') activeStagesSet.add(e.pipeline_stage);
        }
        const byId = new Map(events.map((e) => [String(e.id ?? e._id), e]));
        sections.push(
          `Your Shifts & Call Sheets:\n${assignments
            .map((a) => {
              const ev = byId.get(String(a.event_id));
              return `- ${String(ev?.name ?? 'Event')} on ${String(ev?.date ?? 'TBD')} at ${String(
                ev?.location ?? ev?.venue ?? 'TBD'
              )}, role ${String(a.role ?? 'Crew')} (${String(a.permission ?? params.staffPermission ?? 'view_only')}), call time ${String(
                a.call_time ?? ev?.call_time ?? 'TBD'
              )}`;
            })
            .join('\n')}`
        );

        const combinedCues = [...rosCues, ...cues].slice(0, 8);
        if (combinedCues.length > 0) {
          sections.push(
            `Event Cues:\n${combinedCues
              .map((c) => `- ${String(c.time ?? 'TBD')}: ${String(c.title ?? 'Cue')}`)
              .join('\n')}`
          );
        }
        if (setlists.length > 0 || tracks.length > 0 || musicRequests.length > 0) {
          sections.push(
            `DJ Booth & Music:\n- Setlists: ${setlists.map((s) => String(s.name ?? 'Set')).join(', ') || 'None'}\n- Tracks queued: ${tracks.length}\n- Guest requests: ${musicRequests.map((r) => `${String(r.title ?? 'Track')} (${String(r.status ?? 'pending')})`).join(', ') || 'None'}`
          );
        }
      }
    }
    // prospect mode: knowledge only, no internal tenant event/financial records

    if (memories.length > 0) {
      sections.push(
        `iQ Memory & Knowledge:\n${memories
          .map((m) => `- [${m.role}${m.title ? `: ${m.title}` : ''}] ${m.text.slice(0, 320)}`)
          .join('\n')}`
      );
    }

    return { context: sections.join('\n\n'), activeStages: Array.from(activeStagesSet) };
  } catch {
    return { context: '', activeStages: [] };
  }
}

export interface IQueTenant {
  agencyId: string;
  ownerId: string;
  isOwner: boolean;
  userRole: UserRole;
  staffPermission: StaffPermission;
  profileRole: string | null;
  iqCompanyId: string | null;
  iqApiKeyRef: string | null;
  knowledgePack: TenantKnowledgePack | null;
  voiceConfig: Record<string, unknown> | null;
  automations: Record<string, unknown> | null;
  integrations: TenantIntegrationConfig | null;
}

/**
 * Resolves verified server-side tenant, UserRole, StaffPermission, and tenant settings
 * from Appwrite-authenticated user + MongoDB Atlas (`profiles`, `agencies`, `staff`, `event_staff_assignments`).
 * Never trusts client-supplied role overrides.
 */
export async function resolveIQueTenant(
  user: { id: string; email?: string | null },
  eventId?: string | null,
  dbOverride?: Db
): Promise<IQueTenant> {
  const fallback: IQueTenant = {
    agencyId: `user:${user.id}`,
    ownerId: user.id,
    isOwner: true,
    userRole: 'Mastermind',
    staffPermission: 'event_editor',
    profileRole: null,
    iqCompanyId: null,
    iqApiKeyRef: null,
    knowledgePack: null,
    voiceConfig: null,
    automations: null,
    integrations: null,
  };
  const failClosedTenant: IQueTenant = {
    ...fallback,
    isOwner: false,
    userRole: 'Client',
    staffPermission: 'view_only',
  };
  if (!dbOverride && !isMongoConfigured()) {
    return process.env.NODE_ENV !== 'production' ? fallback : failClosedTenant;
  }

  try {
    const db = dbOverride ?? (await getMongoDb());
    const email = (user.email ?? '').trim();
    const emailRe = email ? new RegExp(`^${email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') : null;

    const profile = await db.collection('profiles').findOne({ id: user.id });
    const profileRole = typeof profile?.role === 'string' ? profile.role : null;

    let agencyId = fallback.agencyId;
    let ownerId = user.id;
    let isOwner = true;
    let rawRole: string | null = profileRole;
    let staffPermission: StaffPermission = 'event_editor';

    const isDevSandboxProfile =
      profile?.dev_sandbox === true && profile?.agency_id === 'dev-sandbox-upque';

    const ownedAgency = isDevSandboxProfile
      ? null
      : await db.collection('agencies').findOne({ owner_id: user.id });
    if (ownedAgency) {
      agencyId = String(ownedAgency.id ?? ownedAgency._id);
      isOwner = true;
    } else if (isDevSandboxProfile) {
      agencyId = 'dev-sandbox-upque';
      ownerId = 'dev-sandbox-owner';
      rawRole = profileRole ?? 'Mastermind';
      isOwner = rawRole === 'Mastermind';
      staffPermission = rawRole === 'Mastermind' || rawRole === 'Coordinator' ? 'event_editor' : 'view_only';
    } else {
      const assignmentFilter: Record<string, unknown> = {
        $or: [{ staff_id: user.id }, { user_id: user.id }, ...(emailRe ? [{ email: emailRe }] : [])],
        ...(eventId ? { event_id: eventId } : {}),
      };
      const [member, assignment] = await Promise.all([
        db.collection('staff').findOne({
          $or: [{ user_id: user.id }, { profile_id: user.id }, ...(emailRe ? [{ email: emailRe }] : [])],
        }),
        db.collection('event_staff_assignments').findOne(assignmentFilter),
      ]);

      if (member || assignment) {
        isOwner = false;
        const resolvedAgency = String(member?.agency_id ?? assignment?.agency_id ?? '');
        if (resolvedAgency) {
          agencyId = resolvedAgency;
          const agency = await db.collection('agencies').findOne({ id: agencyId });
          ownerId = String(agency?.owner_id ?? member?.owner_id ?? user.id);
        } else if (member?.owner_id) {
          ownerId = String(member.owner_id);
          const agency = await db.collection('agencies').findOne({ owner_id: ownerId });
          if (agency) agencyId = String(agency.id ?? agency._id);
        }
        rawRole =
          (typeof member?.role === 'string' && member.role) ||
          (typeof assignment?.role === 'string' && assignment.role) ||
          profileRole;
        staffPermission = normalizeStaffPermission(
          (assignment?.permission as string | undefined) ?? (member?.permission as string | undefined)
        );
      } else if (emailRe) {
        // Check Vendor or Client membership across agencies
        const [vendorRec, clientEvent] = await Promise.all([
          db.collection('vendors').findOne({ email: emailRe }),
          db.collection('events').findOne({ client_email: emailRe }),
        ]);
        if (vendorRec) {
          isOwner = false;
          rawRole = 'Vendor';
          staffPermission = 'view_only';
          ownerId = String(vendorRec.owner_id ?? user.id);
          agencyId = String(vendorRec.agency_id ?? (ownerId ? `owner:${ownerId}` : agencyId));
          if (!vendorRec.agency_id && vendorRec.owner_id) {
            const agency = await db.collection('agencies').findOne({ owner_id: ownerId });
            if (agency) agencyId = String(agency.id ?? agency._id);
          }
        } else if (clientEvent) {
          isOwner = false;
          rawRole = 'Client';
          staffPermission = 'view_only';
          ownerId = String(clientEvent.owner_id ?? user.id);
          agencyId = String(clientEvent.agency_id ?? (ownerId ? `owner:${ownerId}` : agencyId));
          if (!clientEvent.agency_id && clientEvent.owner_id) {
            const agency = await db.collection('agencies').findOne({ owner_id: ownerId });
            if (agency) agencyId = String(agency.id ?? agency._id);
          }
        }
      }
    }

    const settings = await db.collection('agency_settings').findOne({
      $or: [{ owner_id: ownerId }, ...(agencyId ? [{ agency_id: agencyId }] : [])],
    });

    const basePack: TenantKnowledgePack =
      settings && typeof settings.knowledge_pack === 'object' && settings.knowledge_pack
        ? ({ ...(settings.knowledge_pack as TenantKnowledgePack) })
        : {};

    // Merge top-level tenant configuration fields into Knowledge Pack
    if (typeof settings?.min_budget === 'number') basePack.min_budget = settings.min_budget;
    if (Array.isArray(settings?.service_regions)) basePack.service_regions = settings.service_regions as string[];
    if (typeof settings?.payment_terms_summary === 'string') basePack.payment_terms_summary = settings.payment_terms_summary;
    if (typeof settings?.cancellation_summary === 'string') basePack.cancellation_summary = settings.cancellation_summary;
    if (typeof settings?.review_url === 'string') basePack.review_url = settings.review_url;
    if (typeof settings?.reply_sla === 'string') basePack.reply_sla = settings.reply_sla;

    const userRole = normalizeServerUserRole(rawRole, isOwner);
    // Keep exported helper warm for static checks
    void resolveChatMode;

    return {
      agencyId,
      ownerId,
      isOwner,
      userRole,
      staffPermission: isOwner ? 'event_editor' : staffPermission,
      profileRole,
      iqCompanyId: typeof settings?.iq_company_id === 'string' ? settings.iq_company_id : null,
      iqApiKeyRef: typeof settings?.iq_api_key_ref === 'string' ? settings.iq_api_key_ref : null,
      knowledgePack: Object.keys(basePack).length > 0 ? basePack : null,
      voiceConfig:
        settings && typeof settings.voice_config === 'object' && settings.voice_config
          ? (settings.voice_config as Record<string, unknown>)
          : null,
      automations:
        settings && typeof settings.iQue_automations === 'object' && settings.iQue_automations
          ? (settings.iQue_automations as Record<string, unknown>)
          : null,
      integrations:
        settings && typeof settings.integrations === 'object' && settings.integrations
          ? (settings.integrations as TenantIntegrationConfig)
          : null,
    };
  } catch {
    return failClosedTenant;
  }
}
/**
 * Persist a user prompt / iQue response + optional Gemini vector embedding into MongoDB Atlas.
 */
export async function storeIQueAtlasMemory(doc: Omit<IQueMemoryDocument, 'created_at'>) {
  if (!isMongoConfigured()) return;
  try {
    const col = await getMongoCollection<IQueMemoryDocument>('ique_memory');
    await col.insertOne({
      ...doc,
      created_at: new Date().toISOString(),
    });
  } catch {
    // non-blocking
  }
}

/**
 * Provision all 32 upQue collections and core query indexes in MongoDB Atlas idempotently.
 */
export async function ensureUpQueDatabaseSchema(): Promise<{
  createdCollections: string[];
  totalCollections: number;
}> {
  const db = await getMongoDb();
  const existing = new Set((await db.listCollections().toArray()).map((c) => c.name));
  const createdCollections: string[] = [];

  for (const name of UPQUE_COLLECTIONS) {
    if (!existing.has(name)) {
      await db.createCollection(name);
      createdCollections.push(name);
    }
    const col = db.collection(name);
    await col.createIndex({ id: 1 }, { unique: true, sparse: true });
  }

  await Promise.all([
    db.collection('profiles').createIndex({ owner_id: 1 }, { sparse: true }),
    db.collection('agencies').createIndex({ owner_id: 1 }, { unique: true, sparse: true }),
    db.collection('agency_settings').createIndex({ owner_id: 1 }, { unique: true, sparse: true }),
    db.collection('events').createIndex({ owner_id: 1, date: 1 }),
    db.collection('event_tasks').createIndex({ event_id: 1, status: 1 }),
    db.collection('event_guests').createIndex({ event_id: 1 }),
    db.collection('event_portals').createIndex({ event_id: 1 }),
    db.collection('event_staff_assignments').createIndex({ event_id: 1, staff_id: 1 }),
    db.collection('run_of_show_cues').createIndex({ event_id: 1, time: 1 }),
    db.collection('contracts').createIndex({ event_id: 1 }),
    db.collection('documents').createIndex({ event_id: 1 }),
    db.collection('invoices').createIndex({ event_id: 1 }),
    db.collection('ledger_items').createIndex({ event_id: 1 }),
    db.collection('payments').createIndex({ event_id: 1 }),
    db.collection('music_requests').createIndex({ event_id: 1 }),
    db.collection('dj_setlists').createIndex({ event_id: 1 }),
    db.collection('dj_tracks').createIndex({ setlist_id: 1 }),
    db.collection('staff').createIndex({ agency_id: 1 }),
    db.collection('vendors').createIndex({ agency_id: 1 }),
    db.collection('vendor_reviews').createIndex({ vendor_id: 1 }),
    db.collection('vendor_splits').createIndex({ event_id: 1 }),
    db.collection('ique_memory').createIndex({ agency_id: 1, user_id: 1, created_at: -1 }),
    db.collection('activity_log').createIndex({ agency_id: 1, created_at: -1 }),
  ]);

  // Ensure Atlas Vector Search index exists idempotently (no-op if non-Atlas or already matching)
  try {
    const memCol = db.collection('ique_memory');
    const existingSearch = await memCol.listSearchIndexes(MONGODB_VECTOR_INDEX).toArray();
    const desiredFields = [
      { type: 'vector', path: 'embedding', numDimensions: 768, similarity: 'cosine' },
      { type: 'filter', path: 'agency_id' },
      { type: 'filter', path: 'role_visibility' },
      { type: 'filter', path: 'event_id' },
      { type: 'filter', path: 'role' },
      { type: 'filter', path: 'user_id' },
      { type: 'filter', path: 'category' },
    ];
    if (existingSearch.length === 0) {
      await memCol.createSearchIndex({
        name: MONGODB_VECTOR_INDEX,
        type: 'vectorSearch',
        definition: { fields: desiredFields },
      });
    } else {
      const firstIx = existingSearch[0] as
        | { name: string; latestDefinition?: { fields?: Array<{ path?: string }> } }
        | undefined;
      const currentPaths = new Set((firstIx?.latestDefinition?.fields ?? []).map((f) => f.path));
      if (desiredFields.some((f) => !currentPaths.has(f.path))) {
        await memCol.updateSearchIndex(MONGODB_VECTOR_INDEX, { fields: desiredFields });
      }
    }
  } catch {
    // Non-Atlas deployments or clusters without search management permissions ignore cleanly
  }

  return { createdCollections, totalCollections: UPQUE_COLLECTIONS.length };
}

globalThis.__upqueMongoBridge = {
  isMongoConfigured,
  executeMongoBridgeOperation,
};
