/**
 * /auth/callback — Server-side Route Handler (replaces client-side page.tsx)
 *
 * Handles the PKCE OAuth callback from Supabase after Google (or any provider) auth.
 *
 * WHY A ROUTE HANDLER (not a client page):
 *  - With @supabase/ssr, the PKCE code verifier is stored in cookies.
 *  - exchangeCodeForSession must run server-side so it can READ those cookies,
 *    perform the exchange, and then SET the session cookies in the response.
 *  - A client-side page cannot reliably do this — the verifier cookie may not
 *    be readable from JS (SameSite / timing issues), causing "code verifier empty".
 *
 * FLOW:
 *  1. User clicks "Continue with Google" → Supabase OAuth redirect
 *  2. Google authenticates → redirects to: /auth/callback?code=xxx&next=/onboarding
 *  3. This handler exchanges the code for a session (server-side, via cookies)
 *  4. Sets the session in HTTP-only cookies
 *  5. Redirects the user to `next` (default: /dashboard)
 *
 * SUPABASE ALLOWLIST (Auth → URL Configuration in Supabase dashboard):
 *   http://localhost:3000/**
 *   https://upque.app/**
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { resolveAppOrigin } from '@/lib/security';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const origin = resolveAppOrigin(request);
  const code = searchParams.get('code');
  // 'next' can come from the redirectTo query param we embed during signInWithOAuth
  const rawNext = searchParams.get('next') ?? '/dashboard';
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/dashboard';

  // In Student Pack (Appwrite + MongoDB) or Dev Bypass mode, Appwrite manages OAuth2 sessions
  // natively on the client/redirect target without needing a Supabase PKCE exchange.
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (
    process.env.NEXT_PUBLIC_BACKEND_MODE === 'student-pack' ||
    process.env.NEXT_PUBLIC_DEV_BYPASS === 'true' ||
    !supabaseUrl ||
    supabaseUrl.includes('placeholder')
  ) {
    return NextResponse.redirect(`${origin}${next}`);
  }

  if (code) {
    const cookieStore = await cookies();

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
          set(name: string, value: string, options: CookieOptions) {
            try {
              cookieStore.set({ name, value, ...options });
            } catch {
              // Route handlers can set cookies but may throw on certain options
            }
          },
          remove(name: string, options: CookieOptions) {
            try {
              cookieStore.set({ name, value: '', ...options });
            } catch {}
          },
        },
      }
    );

    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      // Session is now in cookies — redirect to the intended destination
      return NextResponse.redirect(`${origin}${next}`);
    }

    console.error('[auth/callback] exchangeCodeForSession failed:', error.message);
  }

  // Failed — redirect to login with error indicator
  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
