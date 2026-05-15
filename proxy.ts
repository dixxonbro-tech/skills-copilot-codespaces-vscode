import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Zyntune Auth Proxy (Next.js 16 — renamed from "middleware")
 * - Unauthenticated users hitting /dashboard/* → redirected to /login
 * - Authenticated users hitting /login → redirected to their home
 * - Public routes (landing, /login, /api/*) pass through
 *
 * DEV NOTE: Set NEXT_PUBLIC_DEV_BYPASS=true in .env.local to skip auth
 * entirely during pre-production development. Remove before final build.
 */
export async function proxy(request: NextRequest) {
  // ── Dev bypass — skip all auth checks ──────────────────────────────
  if (process.env.NEXT_PUBLIC_DEV_BYPASS === 'true') {
    return NextResponse.next({ request: { headers: request.headers } });
  }

  const { pathname } = request.nextUrl;

  // Guard: if Supabase isn't configured yet, pass everything through
  // rather than crashing the proxy with a URL validation error.
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.next({ request: { headers: request.headers } });
  }

  // Build a response we can mutate (cookie refresh)
  let response = NextResponse.next({
    request: { headers: request.headers },
  });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // Refresh session — IMPORTANT: do not remove
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isProtected = pathname.startsWith('/dashboard');
  const isLoginPage = pathname === '/login';

  // If not authenticated and trying to access a protected route → login
  if (isProtected && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    return NextResponse.redirect(loginUrl);
  }

  // If already authenticated and hitting /login → send to dashboard
  if (isLoginPage && user) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = '/dashboard';
    return NextResponse.redirect(dashboardUrl);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all paths EXCEPT:
     *  - _next/static (static files)
     *  - _next/image (image optimization)
     *  - favicon.ico, public assets
     *  - /api/* (webhook handlers, Stripe, etc.)
     *  - /dev-login and /auth/callback (dev shortcuts, no auth loop)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$|api/|dev-login|auth/callback).*)',
  ],
};
