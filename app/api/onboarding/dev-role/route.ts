import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { isNonProdDevBypassEnabled } from '@/lib/tenant';
import { z } from 'zod';

const roleSchema = z.object({
  role: z.enum(['Mastermind', 'Coordinator', 'DJ', 'Client', 'Vendor']),
});

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
}

/**
 * POST /api/onboarding/dev-role
 *
 * Persists the active profile perspective (`Mastermind | Coordinator | DJ | Client | Vendor`)
 * for accounts that joined the isolated Developer Sandbox (`dev_sandbox: true`),
 * so both the UI and server-side RBAC / iQ AI chat stay in sync across reloads.
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = roleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
  }

  const token = getToken(req);
  if (!token) {
    if (isNonProdDevBypassEnabled()) {
      return NextResponse.json({ success: true, role: parsed.data.role });
    }
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = getSupabaseAdmin();
  const { data: { user }, error: authErr } = await admin.auth.getUser(token);
  if (authErr || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: profile } = await admin
    .from('profiles')
    .select('id, dev_sandbox, agency_id')
    .eq('id', user.id)
    .maybeSingle();

  const isAllowed =
    isNonProdDevBypassEnabled() ||
    (profile?.dev_sandbox === true && profile?.agency_id === 'dev-sandbox-upque');

  if (!isAllowed) {
    return NextResponse.json(
      { error: 'Forbidden — role switching is restricted to Developer Sandbox accounts' },
      { status: 403 }
    );
  }

  const now = new Date().toISOString();
  const nextRole = parsed.data.role;
  const permission =
    nextRole === 'Mastermind' || nextRole === 'Coordinator' ? 'event_editor' : 'view_only';

  await admin
    .from('profiles')
    .update({ role: nextRole, updated_at: now })
    .eq('id', user.id);

  if (profile?.agency_id === 'dev-sandbox-upque') {
    await admin
      .from('staff')
      .update({ role: nextRole, permission, updated_at: now })
      .eq('agency_id', 'dev-sandbox-upque')
      .eq('user_id', user.id);
  }

  return NextResponse.json({ success: true, role: nextRole });
}
