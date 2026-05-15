/**
 * /auth/callback
 *
 * Supabase PKCE / magic-link callback handler.
 *
 * After a magic link (or OAuth flow) is verified by Supabase, it redirects
 * the browser here with a `code` query parameter. This route exchanges that
 * code for a full server-side session (sets the auth cookies) and then
 * forwards the user on to their intended destination.
 *
 * Without this route, SSR auth never receives a session — the tokens stay
 * locked in the URL hash and the middleware sees an unauthenticated request.
 */

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);

  const code = searchParams.get('code');
  // `next` is set by the dev-login route; falls back to /dashboard
  const next = searchParams.get('next') ?? '/dashboard';

  if (!code) {
    // No code — just send to login so the user isn't stuck
    console.warn('[auth/callback] No code in URL, redirecting to /login');
    return NextResponse.redirect(`${origin}/login`);
  }

  const cookieStore = await cookies();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        },
      },
    }
  );

  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error('[auth/callback] exchangeCodeForSession error:', error.message);
    return NextResponse.redirect(`${origin}/login?error=callback_failed`);
  }

  // Determine absolute redirect URL
  const redirectTo = next.startsWith('http') ? next : `${origin}${next}`;
  return NextResponse.redirect(redirectTo);
}
