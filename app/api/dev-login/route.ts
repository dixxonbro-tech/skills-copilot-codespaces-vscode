/**
 * /api/dev-login
 *
 * Development-only route that generates a Supabase magic-link token for the
 * DEV_LOGIN_EMAIL and redirects through /auth/callback to establish a real
 * server-side session, landing the developer on /dashboard.
 *
 * SAFETY GUARDS:
 *   1. Returns 404 unless NEXT_PUBLIC_DEV_BYPASS === 'true'
 *   2. Only works with the email set in DEV_LOGIN_EMAIL (.env.local)
 *   3. Uses the service-role key — only callable server-side
 *
 * Flow:
 *   browser → /api/dev-login
 *     → Supabase verify URL (validates token, exchanges PKCE code)
 *       → /auth/callback?code=...&next=/dashboard
 *         → /dashboard  ✓ (with full SSR session cookies)
 */

import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function GET(request: Request) {
  // ── Guard: production safety ───────────────────────────────────────────────
  if (process.env.NEXT_PUBLIC_DEV_BYPASS !== 'true') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const devEmail = process.env.DEV_LOGIN_EMAIL;
  if (!devEmail) {
    return NextResponse.json(
      {
        error:
          'DEV_LOGIN_EMAIL is not set. Add DEV_LOGIN_EMAIL="you@email.com" to .env.local and redeploy.',
      },
      { status: 500 }
    );
  }

  try {
    const admin = getSupabaseAdmin();
    const origin = new URL(request.url).origin;

    // After Supabase verifies the magic link it will redirect here.
    // /auth/callback exchanges the PKCE code for real SSR session cookies.
    const callbackUrl = `${origin}/auth/callback?next=/dashboard`;

    const { data, error } = await admin.auth.admin.generateLink({
      type: 'magiclink',
      email: devEmail,
      options: {
        redirectTo: callbackUrl,
      },
    });

    // `action_link` is on data.properties in @supabase/auth-js ≥ 0.6
    const actionLink = data?.properties?.action_link;

    if (error || !actionLink) {
      console.error('[dev-login] generateLink error:', error);
      return NextResponse.json(
        { error: error?.message ?? 'Failed to generate magic link' },
        { status: 500 }
      );
    }

    // Redirect the browser through Supabase's verify URL.
    // Supabase verifies the token, then forwards to callbackUrl above.
    return NextResponse.redirect(actionLink);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[dev-login] unexpected error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
