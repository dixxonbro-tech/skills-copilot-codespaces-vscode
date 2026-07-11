import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { z } from 'zod';

const taskSchema = z.object({
  title: z.string().min(1, "Title is required").max(255),
  status: z.string().min(1).max(50), // Could be mapped to TaskStatus enum
  priority: z.enum(['low', 'medium', 'high']),
  is_ai_generated: z.boolean().optional(),
  description: z.string().optional().nullable(),
  event_id: z.string().uuid().optional().nullable(),
  due_date: z.string().optional().nullable(), // ISO date
}).strict();

const taskUpdateSchema = taskSchema.partial().extend({
  id: z.string().uuid(),
});

const taskPostSchema = z.union([taskSchema, z.array(taskSchema)]);

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

async function getUser(req: Request) {
  const admin = getSupabaseAdmin();
  const { data: { user }, error } = await admin.auth.getUser(getToken(req));
  if (error || !user) return null;
  return user;
}

// ── GET /api/tasks?event_id=xxx ───────────────────────────────────────────────
export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const admin = getSupabaseAdmin();
  const { searchParams } = new URL(req.url);
  const eventId = searchParams.get('event_id');

  let query = admin
    .from('event_tasks')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true });

  if (eventId) query = query.eq('event_id', eventId);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ tasks: data ?? [] });
}

// ── POST /api/tasks ───────────────────────────────────────────────────────────
export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = taskPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const admin = getSupabaseAdmin();

  // Support bulk insert (array) or single task
  const payload = Array.isArray(parsed.data)
    ? parsed.data.map((t: object) => ({ ...t, user_id: user.id }))
    : { ...parsed.data, user_id: user.id };

  const { data, error } = await admin
    .from('event_tasks')
    .insert(payload)
    .select();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ tasks: data }, { status: 201 });
}

// ── PATCH /api/tasks ──────────────────────────────────────────────────────────
export async function PATCH(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = taskUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const { id, ...updates } = parsed.data;

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('event_tasks')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ task: data });
}

// ── DELETE /api/tasks?id=xxx ──────────────────────────────────────────────────
export async function DELETE(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from('event_tasks')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
