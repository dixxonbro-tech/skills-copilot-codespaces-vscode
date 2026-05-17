/**
 * /api/dev-login
 *
 * Development-only route that generates a Supabase magic-link token for the
 * DEV_LOGIN_EMAIL and redirects through /auth/callback to establish a real
 * server-side session, landing the developer on /dashboard.
 *
 * SAFETY GUARDS:
 *   1. Returns 404 unless NEXT_PUBLIC_DEV_BYPASS === 'true'
 *   2. Only works with the email set in DEV_LOGIN_EMAIL (.env.local / Vercel)
 *   3. Uses the service-role key — only callable server-side
 *
 * Flow:
 *   browser → /api/dev-login
 *     → Supabase verify URL (validates token, exchanges PKCE code)
 *       → /auth/callback?code=...&next=/dashboard
 *         → /dashboard  ✓ (with full SSR session cookies)
 */

import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function GET(request: Request) {
  // ── Guard: production safety ───────────────────────────────────────────────
  if (process.env.NEXT_PUBLIC_DEV_BYPASS !== 'true') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  // ── Collect and validate env vars with clear error messages ───────────────
  const devEmail = process.env.DEV_LOGIN_EMAIL;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const missing: string[] = [];
  if (!devEmail) missing.push('DEV_LOGIN_EMAIL');
  if (!supabaseUrl) missing.push('NEXT_PUBLIC_SUPABASE_URL');
  if (!serviceRoleKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');

  if (missing.length > 0) {
    return NextResponse.json(
      { error: `Missing env vars: ${missing.join(', ')}` },
      { status: 500 }
    );
  }

  try {
    // Build admin client directly (avoids the singleton cache which can
    // hold a stale client if env vars were changed between requests).
    const admin = createClient(supabaseUrl!, serviceRoleKey!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const origin = new URL(request.url).origin;
    const callbackUrl = `${origin}/auth/callback?next=/dashboard`;

    const { data, error } = await admin.auth.admin.generateLink({
      type: 'magiclink',
      email: devEmail!,
      options: { redirectTo: callbackUrl },
    });

    if (error) {
      console.error('[dev-login] generateLink error:', error.message, error.status);
      return NextResponse.json(
        { error: `Supabase error: ${error.message}`, status: error.status },
        { status: 500 }
      );
    }

    // action_link lives on data.properties in @supabase/auth-js ≥ 0.6
    const actionLink = data?.properties?.action_link;

    if (!actionLink) {
      console.error('[dev-login] no action_link in response:', JSON.stringify(data));
      return NextResponse.json(
        { error: 'generateLink returned no action_link — check Supabase project status' },
        { status: 500 }
      );
    }

    // Redirect the browser through Supabase's verify URL.
    return NextResponse.redirect(actionLink);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    const cause = err instanceof Error && err.cause ? String(err.cause) : undefined;
    console.error('[dev-login] unexpected error:', message, cause);
    return NextResponse.json(
      { error: message, cause },
      { status: 500 }
    );
  }
}
