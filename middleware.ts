import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifySessionToken, SESSION_COOKIE } from '@/lib/adminVCAuth';

export async function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  const hostname = request.headers.get('host') || '';

  // 1. get.upque.app -> Redirect to onboarding
  if (hostname.includes('get.upque.app')) {
    url.hostname = 'upque.app';
    url.pathname = '/onboarding';
    url.port = '';
    return NextResponse.redirect(url, 307);
  }

  // 2. plan.upque.app -> Rewrite to /dashboard
  if (hostname.includes('plan.upque.app')) {
    if (!url.pathname.startsWith('/api') && !url.pathname.startsWith('/auth') && !url.pathname.startsWith('/login')) {
      if (url.pathname === '/dashboard') return NextResponse.redirect(new URL('/', request.url));
      if (!url.pathname.startsWith('/dashboard')) {
        url.pathname = `/dashboard${url.pathname === '/' ? '' : url.pathname}`;
      }
      return NextResponse.rewrite(url);
    }
  }

  // 3. user.upque.app -> Rewrite to /dashboard/client-portal
  if (hostname.includes('user.upque.app')) {
    if (!url.pathname.startsWith('/api') && !url.pathname.startsWith('/auth') && !url.pathname.startsWith('/login')) {
      if (url.pathname === '/dashboard/client-portal' || url.pathname === '/dashboard') {
        return NextResponse.redirect(new URL('/', request.url));
      }
      if (!url.pathname.startsWith('/dashboard/client-portal')) {
        url.pathname = `/dashboard/client-portal${url.pathname === '/' ? '' : url.pathname}`;
      }
      return NextResponse.rewrite(url);
    }
  }

  // 4. vc.upque.app -> Vendor Community public directory
  if (hostname.includes('vc.upque.app')) {
    if (!url.pathname.startsWith('/api') && !url.pathname.startsWith('/auth')) {
      if (url.pathname === '/') { url.pathname = '/vc'; return NextResponse.rewrite(url); }
      if (url.pathname.startsWith('/vc')) return NextResponse.next();
      url.pathname = `/vc${url.pathname}`;
      return NextResponse.rewrite(url);
    }
  }

  // 5. admin-dev.upque.app -> VC Admin portal (auth-protected)
  if (hostname.includes('admin-dev.upque.app')) {
    // Allow API routes to pass through without rewrite
    if (url.pathname.startsWith('/api/admin-vc')) {
      return NextResponse.next();
    }

    // Public auth pages — no session required
    const isAuthPage = url.pathname === '/admin-vc/login' || url.pathname.startsWith('/admin-vc/login');

    // Determine the internal path
    const internalPath = url.pathname === '/'
      ? '/admin-vc'
      : url.pathname.startsWith('/admin-vc')
        ? url.pathname
        : `/admin-vc${url.pathname}`;

    // Check session cookie
    const sessionToken = request.cookies.get(SESSION_COOKIE)?.value;
    const session = sessionToken ? await verifySessionToken(sessionToken) : null;

    if (!session && !isAuthPage) {
      // Not authenticated → redirect to login, preserving intended destination
      const loginUrl = new URL('/admin-vc/login', request.url);
      if (url.pathname !== '/' && url.pathname !== '/admin-vc') {
        loginUrl.searchParams.set('return', internalPath);
      }
      return NextResponse.redirect(loginUrl);
    }

    if (session && isAuthPage) {
      // Already authenticated → redirect to admin home
      return NextResponse.redirect(new URL('/admin-vc', request.url));
    }

    // Rewrite to internal path
    url.pathname = internalPath;
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
