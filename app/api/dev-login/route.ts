/**
 * /api/dev-login
 *
 * Development-only route that generates a Supabase magic-link token for the
 * DEV_LOGIN_EMAIL and exchanges it for a real session, then redirects to
 * /dashboard.
 *
 * SAFETY GUARDS:
 *   1. Returns 404 unless NEXT_PUBLIC_DEV_BYPASS === 'true'
 *   2. Only works with the email set in DEV_LOGIN_EMAIL
 *   3. Uses the service-role key — never call this from client code
 *
 * Usage: visit /dev-login in the browser (see app/dev-login/page.tsx)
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
          'DEV_LOGIN_EMAIL is not set. Add it to .env.local (e.g. DEV_LOGIN_EMAIL="you@email.com").',
      },
      { status: 500 }
    );
  }

  try {
    const admin = getSupabaseAdmin();

    // Generate a one-time magic link for the dev email
    const { data, error } = await admin.auth.admin.generateLink({
      type: 'magiclink',
      email: devEmail,
    });

    if (error || !data?.properties?.hashed_token) {
      console.error('[dev-login] generateLink error:', error);
      return NextResponse.json(
        { error: error?.message ?? 'Failed to generate magic link' },
        { status: 500 }
      );
    }

    // Build the Supabase confirm URL and redirect via it so the browser gets
    // the proper auth cookies set.
    const { action_link } = data;

    // Swap the Supabase redirect back to our app's dashboard
    const origin = new URL(request.url).origin;
    const confirmUrl = new URL(action_link);
    confirmUrl.searchParams.set('redirect_to', `${origin}/dashboard`);

    return NextResponse.redirect(confirmUrl.toString());
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[dev-login] unexpected error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
