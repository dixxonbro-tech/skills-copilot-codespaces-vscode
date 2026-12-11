import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { z } from 'zod';

const ticketSchema = z.object({
  subject: z.string().min(1).max(255),
  category: z.enum(['general', 'billing', 'technical', 'feature_request', 'bug']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  description: z.string().optional().nullable(),
}).strict();

const ticketUpdateSchema = z.object({
  id: z.string().uuid(),
  subject: z.string().min(1).max(255).optional(),
  category: z.enum(['general', 'billing', 'technical', 'feature_request', 'bug']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  status: z.enum(['open', 'in_progress', 'waiting', 'resolved', 'closed']).optional(),
  description: z.string().optional().nullable(),
}).strict();

const messageSchema = z.object({
  ticket_id: z.string().uuid(),
  content: z.string().min(1),
}).strict();

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

async function getUser(req: Request) {
  const admin = getSupabaseAdmin();
  const { data: { user }, error } = await admin.auth.getUser(getToken(req));
  if (error || !user) return null;
  return user;
}

// ── GET /api/support ──────────────────────────────────────────────────────────
export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const admin = getSupabaseAdmin();
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');
  const ticketId = searchParams.get('ticket_id');

  // If ticket_id is provided, return ticket + messages
  if (ticketId) {
    const { data: ticket, error: tErr } = await admin
      .from('support_tickets')
      .select('*')
      .eq('id', ticketId)
      .eq('owner_id', user.id)
      .single();

    if (tErr) return NextResponse.json({ error: tErr.message }, { status: 500 });

    const { data: messages, error: mErr } = await admin
      .from('support_messages')
      .select('*')
      .eq('ticket_id', ticketId)
      .order('created_at', { ascending: true });

    if (mErr) return NextResponse.json({ error: mErr.message }, { status: 500 });

    return NextResponse.json({ ticket, messages: messages ?? [] });
  }

  // Otherwise, list all tickets
  let query = admin
    .from('support_tickets')
    .select('*')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: false });

  if (status) query = query.eq('status', status);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ tickets: data ?? [] });
}

// ── POST /api/support ─────────────────────────────────────────────────────────
export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  let parsed;
  if (body.ticket_id) {
    parsed = messageSchema.safeParse(body);
  } else {
    parsed = ticketSchema.safeParse(body);
  }

  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const admin = getSupabaseAdmin();

  // If body has ticket_id, verify ticket ownership before inserting message
  if (body.ticket_id) {
    const msgData = parsed.data as z.infer<typeof messageSchema>;
    const { data: ownedTicket } = await admin
      .from('support_tickets')
      .select('id, owner_id')
      .eq('id', msgData.ticket_id)
      .eq('owner_id', user.id)
      .maybeSingle();

    if (!ownedTicket) {
      return NextResponse.json({ error: 'Ticket not found or access denied' }, { status: 403 });
    }

    const { data, error } = await admin
      .from('support_messages')
      .insert({ ticket_id: msgData.ticket_id, sender_id: user.id, content: msgData.content, is_agent: false })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ message: data }, { status: 201 });
  }

  // Otherwise, create a new ticket
  const ticketData = parsed.data as z.infer<typeof ticketSchema>;
  const { data, error } = await admin
    .from('support_tickets')
    .insert({ ...ticketData, owner_id: user.id })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ticket: data }, { status: 201 });
}

// ── PATCH /api/support ────────────────────────────────────────────────────────
export async function PATCH(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = ticketUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const { id, ...updates } = parsed.data;

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('support_tickets')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('owner_id', user.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ticket: data });
}

// ── DELETE /api/support?id=xxx ────────────────────────────────────────────────
export async function DELETE(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from('support_tickets')
    .delete()
    .eq('id', id)
    .eq('owner_id', user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
