import '@/lib/mongodb';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { z } from 'zod';

const agencySettingsSchema = z.object({
  automations: z.record(z.string(), z.any()).optional().nullable(),
  voice_config: z
    .object({
      agencyName: z.string().max(120),
      signature: z.string().max(120),
      tone: z.string().max(60),
    })
    .optional()
    .nullable(),
}).strict();

/**
 * GET /api/agency-settings
 * Returns the current agency_settings row for the authenticated user.
 */
export async function GET(req: Request) {
  const admin = getSupabaseAdmin();
  const authHeader = req.headers.get('authorization') ?? '';
  const token = authHeader.replace('Bearer ', '');

  const { data: { user }, error: authErr } = await admin.auth.getUser(token);
  if (authErr || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data, error } = await admin
    .from('agency_settings')
    .select('*')
    .eq('owner_id', user.id)
    .single();

  if (error && error.code !== 'PGRST116') { // PGRST116 = no rows
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ settings: data ?? null });
}

/**
 * POST /api/agency-settings
 * Upserts agency_settings for the authenticated user.
 * Body: { automations: Record<string, any> }
 */
export async function POST(req: Request) {
  const admin = getSupabaseAdmin();
  const authHeader = req.headers.get('authorization') ?? '';
  const token = authHeader.replace('Bearer ', '');

  const { data: { user }, error: authErr } = await admin.auth.getUser(token);
  if (authErr || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = agencySettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
  }

  const upsertPayload: Record<string, unknown> = {
    owner_id: user.id,
    updated_at: new Date().toISOString(),
  };
  if (parsed.data.automations !== undefined) {
    upsertPayload.iQue_automations = parsed.data.automations;
  }
  if (parsed.data.voice_config !== undefined) {
    upsertPayload.voice_config = parsed.data.voice_config;
  }

  const { error } = await admin
    .from('agency_settings')
    .upsert(upsertPayload, { onConflict: 'owner_id' });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
