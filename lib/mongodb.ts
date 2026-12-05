import { MongoClient, ObjectId, type Db, type Collection, type Document, type Filter } from 'mongodb';

/**
 * upQue — MongoDB Atlas ($50 Student Pack Credit + Free Cluster + Atlas Vector Search)
 *
 * Handles:
 *  1. Core Operational Collections:
 *     - agencies, events, vendors, tasks, cues, staff, activity_log
 *  2. iQue AI Vector Memory & Semantic Search (`ique_memory` collection + `$vectorSearch`)
 *  3. Financial & Pipeline Aggregation Rollups
 */

export type UpQueCollectionName =
  | 'agencies'
  | 'events'
  | 'vendors'
  | 'tasks'
  | 'cues'
  | 'staff'
  | 'activity_log'
  | 'ique_memory'
  | 'profiles';

export interface IQueMemoryDocument {
  id?: string;
  agency_id: string;
  user_id: string;
  role: 'user' | 'iQue' | 'knowledge';
  title?: string;
  category?: string;
  text: string;
  topic?: string;
  embedding?: number[];
  created_at: string;
}

const MONGODB_URI = process.env.MONGODB_URI || '';
const MONGODB_DB_NAME = process.env.MONGODB_DB_NAME || 'upque';
const MONGODB_VECTOR_INDEX = process.env.MONGODB_VECTOR_INDEX || 'ique_vector_index';

export function isMongoConfigured(): boolean {
  return Boolean(
    MONGODB_URI &&
      (MONGODB_URI.startsWith('mongodb://') || MONGODB_URI.startsWith('mongodb+srv://')) &&
      !MONGODB_URI.includes('placeholder')
  );
}

declare global {
  var __upqueMongoClientPromise: Promise<MongoClient> | undefined;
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
    globalThis.__upqueMongoClientPromise = client.connect();
  }

  return globalThis.__upqueMongoClientPromise;
}

export async function getMongoDb(): Promise<Db> {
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
  op: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'ilike';
  value: unknown;
}

export function buildMongoFilter(filters: MongoBridgeFilter[] = []): Filter<Document> {
  const query: Record<string, unknown> = {};
  for (const f of filters) {
    switch (f.op) {
      case 'eq':
        if (f.field === 'id' && typeof f.value === 'string' && ObjectId.isValid(f.value)) {
          const orCondition = { $or: [{ id: f.value }, { _id: new ObjectId(f.value) }] };
          if (query.$or) {
            const existingAnd = Array.isArray(query.$and) ? query.$and : [];
            query.$and = [...existingAnd, orCondition];
          } else {
            query.$or = orCondition.$or;
          }
        } else {
          query[f.field] = f.value;
        }
        break;
      case 'neq':
        query[f.field] = { $ne: f.value };
        break;
      case 'gt':
        query[f.field] = { ...(query[f.field] as object), $gt: f.value };
        break;
      case 'gte':
        query[f.field] = { ...(query[f.field] as object), $gte: f.value };
        break;
      case 'lt':
        query[f.field] = { ...(query[f.field] as object), $lt: f.value };
        break;
      case 'lte':
        query[f.field] = { ...(query[f.field] as object), $lte: f.value };
        break;
      case 'in':
        query[f.field] = { $in: Array.isArray(f.value) ? f.value : [f.value] };
        break;
      case 'ilike':
        query[f.field] = {
          $regex: String(f.value).replace(/%/g, '.*'),
          $options: 'i',
        };
        break;
    }
  }
  return query;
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
  single?: boolean;
  countOnly?: boolean;
}): Promise<{ data: unknown; error: null | { message: string }; count?: number }> {
  try {
    const col = await getMongoCollection(params.collection);
    const filter = buildMongoFilter(params.filters);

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
          id: (item.id as string) || crypto.randomUUID(),
          created_at: (item.created_at as string) || now,
          ...item,
        }));
        await col.insertMany(rows);
        return { data: params.single ? rows[0] : rows, error: null };
      } else if (payload) {
        const row = {
          id: (payload.id as string) || crypto.randomUUID(),
          created_at: (payload.created_at as string) || now,
          ...payload,
        };
        await col.insertOne(row);
        return { data: params.single ? normalizeMongoDoc(row) : [normalizeMongoDoc(row)], error: null };
      }
    }

    if (params.operation === 'update' || params.operation === 'upsert') {
      const payload = (Array.isArray(params.data) ? params.data[0] : params.data) ?? {};
      const cleanUpdate = { ...payload, updated_at: new Date().toISOString() };
      delete (cleanUpdate as Record<string, unknown>)._id;

      await col.updateMany(
        filter,
        { $set: cleanUpdate },
        { upsert: params.operation === 'upsert' }
      );
      const updated = params.single
        ? normalizeMongoDoc(await col.findOne(filter))
        : (await col.find(filter).toArray()).map((d) => normalizeMongoDoc(d));
      return { data: updated, error: null };
    }

    if (params.operation === 'delete') {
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
 * Retrieve relevant iQue AI memory & live agency context from MongoDB Atlas.
 * Supports Atlas Vector Search ($vectorSearch) when a query embedding is provided,
 * with automatic keyword + recent-event fallback.
 */
export async function getIQueAtlasContext(params: {
  userId: string;
  queryText: string;
  queryEmbedding?: number[];
  limit?: number;
}): Promise<string> {
  if (!isMongoConfigured()) return '';

  try {
    const db = await getMongoDb();
    const memoryCol = db.collection<IQueMemoryDocument>('ique_memory');
    const eventsCol = db.collection('events');
    const maxItems = params.limit ?? 5;

    let memories: IQueMemoryDocument[] = [];

    // 1. Try MongoDB Atlas $vectorSearch if an embedding vector was generated
    if (params.queryEmbedding && params.queryEmbedding.length > 0) {
      try {
        memories = (await memoryCol
          .aggregate([
            {
              $vectorSearch: {
                index: MONGODB_VECTOR_INDEX,
                path: 'embedding',
                queryVector: params.queryEmbedding,
                numCandidates: 40,
                limit: maxItems,
              },
            },
            {
              $project: {
                _id: 0,
                role: 1,
                text: 1,
                topic: 1,
                created_at: 1,
              },
            },
          ])
          .toArray()) as IQueMemoryDocument[];
      } catch {
        // Fallback to recent memory query if vector search index isn't provisioned yet
      }
    }

    // 2. Fallback to recent conversation & knowledge documents in MongoDB Atlas
    if (memories.length === 0) {
      memories = await memoryCol
        .find({ $or: [{ user_id: params.userId }, { role: 'knowledge' }] })
        .sort({ created_at: -1 })
        .limit(maxItems)
        .toArray();
    }

    // 3. Pull active upcoming events, open tasks & active vendors from MongoDB Atlas
    const [upcomingEvents, openTasks, activeVendors] = await Promise.all([
      eventsCol.find({}).sort({ date: 1 }).limit(5).toArray(),
      db.collection('tasks').find({ status: { $ne: 'Done' } }).limit(5).toArray(),
      db.collection('vendors').find({}).limit(5).toArray(),
    ]);

    const sections: string[] = [];

    if (upcomingEvents.length > 0) {
      const eventLines = upcomingEvents.map(
        (e) =>
          `- ${String(e.name ?? 'Untitled Event')} (${String(e.pipeline_stage ?? 'active')}): Client ${String(
            e.client_name ?? 'N/A'
          )}, Budget $${Number(e.budget ?? e.deposit_amount ?? 0).toLocaleString()}`
      );
      sections.push(`Live Events in MongoDB Atlas:\n${eventLines.join('\n')}`);
    }

    if (openTasks.length > 0) {
      const taskLines = openTasks.map(
        (t) => `- [${String(t.status ?? 'Todo')}] ${String(t.title ?? 'Task')} (Due: ${String(t.dueDate ?? t.due_date ?? 'TBD')})`
      );
      sections.push(`Open Tasks in MongoDB Atlas:\n${taskLines.join('\n')}`);
    }

    if (activeVendors.length > 0) {
      const vendorLines = activeVendors.map(
        (v) => `- ${String(v.name ?? 'Vendor')} (${String(v.category ?? 'Partner')})`
      );
      sections.push(`Vendor Roster in MongoDB Atlas:\n${vendorLines.join('\n')}`);
    }

    if (memories.length > 0) {
      const memoryLines = memories.map(
        (m) => `- [${m.role}${m.title ? `: ${m.title}` : ''}] ${m.text.slice(0, 320)}`
      );
      sections.push(`iQue Atlas Vector Memory & Knowledge:\n${memoryLines.join('\n')}`);
    }

    return sections.join('\n\n');
  } catch {
    return '';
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

globalThis.__upqueMongoBridge = {
  isMongoConfigured,
  executeMongoBridgeOperation,
};
