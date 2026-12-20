import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { verifySessionToken, SESSION_COOKIE } from '@/lib/adminVCAuth';
import { isDemoHost } from '@/lib/demo-data';

/**
 * upQue Proxy (Next.js 16 — the single routing/auth file)
 *
 * Handles in order:
 *  1. Subdomain & secondary domain routing:
 *     - upque.dev / *.upque.dev → Live Developer Demo Dashboard (/dashboard)
 *     - vc.upque.app → Vendor Community public directory
 *     - admin-dev.upque.app → VC Admin session-protected portal
 *     - plan.upque.app → /dashboard
 *     - user.upque.app → /dashboard/client-portal
 *  2. Supabase session refresh + dashboard auth guard (main app)
 */
export async function proxy(request: NextRequest) {
  const url      = request.nextUrl.clone();
  const fwdHost  = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const rawHost  = fwdHost || request.headers.get('host') || '';
  const hostname = rawHost.toLowerCase();
  const { pathname } = url;

  // ── 0. upque.dev (and *.upque.dev) → Live Developer & Public Demo Dashboard ─
  if (isDemoHost(hostname)) {
    const passthrough =
      pathname.startsWith('/api') ||
      pathname.startsWith('/auth') ||
      pathname.startsWith('/login') ||
      pathname.startsWith('/onboarding') ||
      pathname.startsWith('/vc') ||
      pathname === '/manifest.json' ||
      pathname === '/sw.js' ||
      pathname === '/robots.txt' ||
      pathname === '/sitemap.xml';

    if (!passthrough && !pathname.startsWith('/dashboard')) {
      url.pathname = `/dashboard${pathname === '/' ? '' : pathname}`;
      const res = NextResponse.rewrite(url);
      res.headers.set('x-upque-demo-host', '1');
      return res;
    }

    const res = NextResponse.next({ request: { headers: request.headers } });
    res.headers.set('x-upque-demo-host', '1');
    return res;
  }

  // ── 1. vc.upque.app → Vendor Community public directory ──────────────────
  if (hostname.includes('vc.upque.app')) {
    if (pathname === '/') { url.pathname = '/vc'; return NextResponse.rewrite(url); }
    if (!pathname.startsWith('/vc') && !pathname.startsWith('/api') && !pathname.startsWith('/auth')) {
      url.pathname = `/vc${pathname}`;
      return NextResponse.rewrite(url);
    }
    return NextResponse.next();
  }

  // ── 2. /admin-vc OR admin-dev.upque.app → VC Admin portal (session-protected) ─
  if (hostname.includes('admin-dev.upque.app') || pathname.startsWith('/admin-vc')) {
    if (pathname.startsWith('/api/admin-vc')) return NextResponse.next();

    const isAuthPage   = pathname.startsWith('/admin-vc/login');
    const internalPath = pathname === '/'
      ? '/admin-vc'
      : pathname.startsWith('/admin-vc') ? pathname : `/admin-vc${pathname}`;

    const sessionToken = request.cookies.get(SESSION_COOKIE)?.value;
    const session      = sessionToken ? await verifySessionToken(sessionToken) : null;

    if (!session && !isAuthPage) {
      const loginUrl = new URL('/admin-vc/login', request.url);
      if (pathname !== '/' && pathname !== '/admin-vc') {
        loginUrl.searchParams.set('return', internalPath);
      }
      return NextResponse.redirect(loginUrl);
    }

    if (session && isAuthPage) {
      return NextResponse.redirect(new URL('/admin-vc', request.url));
    }

    url.pathname = internalPath;
    return NextResponse.rewrite(url);
  }

  // ── 3. plan.upque.app → /dashboard ───────────────────────────────────────
  if (hostname.includes('plan.upque.app')) {
    if (!pathname.startsWith('/api') && !pathname.startsWith('/auth') && !pathname.startsWith('/login')) {
      if (!pathname.startsWith('/dashboard')) {
        url.pathname = `/dashboard${pathname === '/' ? '' : pathname}`;
      }
      return NextResponse.rewrite(url);
    }
  }

  // ── 4. user.upque.app → /dashboard/client-portal ─────────────────────────
  if (hostname.includes('user.upque.app')) {
    if (!pathname.startsWith('/api') && !pathname.startsWith('/auth') && !pathname.startsWith('/login')) {
      if (!pathname.startsWith('/dashboard/client-portal')) {
        url.pathname = `/dashboard/client-portal${pathname === '/' ? '' : pathname}`;
      }
      return NextResponse.rewrite(url);
    }
  }

  // ── 5. Main app — Supabase session refresh + dashboard auth guard ─────────

  // DEV BYPASS or Student Pack (Appwrite + MongoDB Atlas) mode:
  // skip legacy @supabase/ssr cookie session check so placeholder/stale URLs never loop to /login
  const backendMode     = process.env.NEXT_PUBLIC_BACKEND_MODE || 'student-pack';
  const supabaseUrl     = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (
    process.env.NEXT_PUBLIC_DEV_BYPASS === 'true' ||
    backendMode !== 'supabase' ||
    !supabaseUrl ||
    !supabaseAnonKey ||
    supabaseUrl.includes('placeholder')
  ) {
    return NextResponse.next({ request: { headers: request.headers } });
  }

  let response = NextResponse.next({ request: { headers: request.headers } });

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() { return request.cookies.getAll(); },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // Refresh session — IMPORTANT: do not remove
  const { data: { user } } = await supabase.auth.getUser();

  const isProtected = pathname.startsWith('/dashboard');
  const isLoginPage = pathname === '/login';

  if (isProtected && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    return NextResponse.redirect(loginUrl);
  }

  if (isLoginPage && user) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = '/dashboard';
    return NextResponse.redirect(dashboardUrl);
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$|api/|auth/callback).*)',
  ],
};
