/**
 * utils/supabase/middleware.ts
 * Session-refresh helper called by the root middleware.ts on every request.
 *
 * WHY THIS EXISTS
 * ───────────────
 * Supabase auth tokens are short-lived JWTs. Without this, a user who navigates
 * between pages after their token expires sees a broken session — Next.js has no
 * way to refresh the cookie without server-side middleware running first.
 *
 * This helper:
 *  1. Reads the current session cookie
 *  2. Calls supabase.auth.getUser() which transparently refreshes the token
 *  3. Writes the updated cookie back to the response
 *  4. Returns both the updated response and the authenticated user (or null)
 */
import { createServerClient } from '@supabase/ssr';
import { type NextRequest, NextResponse } from 'next/server';

export const updateSession = async (request: NextRequest) => {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          // Write cookies to both the request (for this request) and
          // the response (so the browser stores the refreshed token).
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // IMPORTANT: Do NOT add code between createServerClient and getUser().
  // A mistake here could make it hard to debug session issues.
  const { data: { user } } = await supabase.auth.getUser();

  return { supabaseResponse, user };
};
