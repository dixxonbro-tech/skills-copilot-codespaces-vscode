import '@/lib/mongodb';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import {
  isMongoConfigured,
  getMongoCollection,
  normalizeMongoDoc,
  type IQueMemoryDocument,
} from '@/lib/mongodb';
import {
  DEFAULT_IQUE_KNOWLEDGE,
  generateIQueEmbedding,
  getIQueReadiness,
} from '@/lib/ique-knowledge';
import { z } from 'zod';

const createKnowledgeSchema = z.union([
  z.object({
    action: z.literal('seed-defaults'),
  }),
  z.object({
    title: z.string().min(2).max(160),
    category: z.enum(['platform', 'guidelines', 'faq', 'playbook']).default('guidelines'),
    content: z.string().min(10).max(8000),
  }),
]);

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

async function resolveUserId(req: Request): Promise<string | null> {
  const token = getToken(req);
  if (process.env.NEXT_PUBLIC_DEV_BYPASS === 'true' || token === 'dev-bypass-token') {
    return 'dev-user-00000000-0000-0000-0000-000000000000';
  }
  const admin = getSupabaseAdmin();
  const { data: { user }, error } = await admin.auth.getUser(token);
  if (error || !user) return null;
  return user.id;
}

/**
 * GET /api/ai/knowledge
 * Returns iQue external readiness status + stored knowledge documents from MongoDB Atlas.
 */
export async function GET(req: Request) {
  const userId = await resolveUserId(req);
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const readiness = getIQueReadiness();
  let documents: Array<Record<string, unknown>> = [];

  if (isMongoConfigured()) {
    try {
      const col = await getMongoCollection<IQueMemoryDocument>('ique_memory');
      const docs = await col
        .find({ role: 'knowledge' }, { projection: { embedding: 0 } })
        .sort({ created_at: -1 })
        .limit(50)
        .toArray();
      documents = docs
        .map((d) => normalizeMongoDoc(d as unknown as Record<string, unknown>))
        .filter((d): d is Record<string, unknown> => d !== null);
    } catch {
      documents = [];
    }
  }

  return NextResponse.json({
    readiness,
    documents,
    defaultsAvailable: DEFAULT_IQUE_KNOWLEDGE.length,
  });
}

/**
 * POST /api/ai/knowledge
 * Seeds default Event Expert playbooks or creates a new vector-indexed knowledge doc in MongoDB Atlas.
 */
export async function POST(req: Request) {
  const userId = await resolveUserId(req);
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = createKnowledgeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.format() },
      { status: 400 }
    );
  }

  if (!isMongoConfigured()) {
    return NextResponse.json({
      success: true,
      mode: 'dev-mock',
      seeded: 'action' in parsed.data ? DEFAULT_IQUE_KNOWLEDGE.length : 1,
    });
  }

  const col = await getMongoCollection<IQueMemoryDocument>('ique_memory');
  const now = new Date().toISOString();

  if ('action' in parsed.data && parsed.data.action === 'seed-defaults') {
    let upserted = 0;
    for (const seed of DEFAULT_IQUE_KNOWLEDGE) {
      const embedding = await generateIQueEmbedding(`${seed.title}\n${seed.content}`);
      await col.updateOne(
        { id: seed.id },
        {
          $set: {
            id: seed.id,
            agency_id: 'default',
            user_id: userId,
            role: 'knowledge',
            title: seed.title,
            category: seed.category,
            topic: seed.category,
            text: seed.content,
            ...(embedding ? { embedding } : {}),
            created_at: now,
          },
        },
        { upsert: true }
      );
      upserted += 1;
    }

    return NextResponse.json({
      success: true,
      seeded: upserted,
      embedded: Boolean(await generateIQueEmbedding('health check')),
    });
  }

  if ('title' in parsed.data) {
    const { title, category, content } = parsed.data;
    const id = crypto.randomUUID();
    const embedding = await generateIQueEmbedding(`${title}\n${content}`);
    const doc: IQueMemoryDocument = {
      id,
      agency_id: 'default',
      user_id: userId,
      role: 'knowledge',
      title,
      category,
      topic: category,
      text: content,
      ...(embedding ? { embedding } : {}),
      created_at: now,
    };
    await col.insertOne(doc);

    return NextResponse.json(
      {
        success: true,
        document: { id, title, category, text: content, created_at: now, hasEmbedding: Boolean(embedding) },
      },
      { status: 201 }
    );
  }

  return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
}

/**
 * DELETE /api/ai/knowledge?id=...
 */
export async function DELETE(req: Request) {
  const userId = await resolveUserId(req);
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Knowledge document id required' }, { status: 400 });
  }

  if (isMongoConfigured()) {
    const col = await getMongoCollection<IQueMemoryDocument>('ique_memory');
    await col.deleteOne({ id, role: 'knowledge' });
  }

  return NextResponse.json({ success: true });
}
