import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  
  // Get hostname (e.g. plan.upque.app, localhost:3000)
  const hostname = request.headers.get('host') || '';

  // 1. get.upque.app -> Redirect to onboarding (or app store later)
  if (hostname.includes('get.upque.app')) {
    url.hostname = 'upque.app';
    url.pathname = '/onboarding'; // Fallback until App Store link is ready
    url.port = '';
    return NextResponse.redirect(url, 307);
  }

  // 2. plan.upque.app -> Rewrite to /dashboard
  // Only rewrite if we aren't already on an auth or api route
  if (hostname.includes('plan.upque.app')) {
    if (!url.pathname.startsWith('/api') && !url.pathname.startsWith('/auth') && !url.pathname.startsWith('/login')) {
      // Clean up the URL if they explicitly go to /dashboard on the plan subdomain
      if (url.pathname === '/dashboard') {
        return NextResponse.redirect(new URL('/', request.url));
      }
      if (!url.pathname.startsWith('/dashboard')) {
        url.pathname = `/dashboard${url.pathname === '/' ? '' : url.pathname}`;
      }
      return NextResponse.rewrite(url);
    }
  }

  // 3. user.upque.app -> Rewrite to /dashboard/client-portal
  if (hostname.includes('user.upque.app')) {
    if (!url.pathname.startsWith('/api') && !url.pathname.startsWith('/auth') && !url.pathname.startsWith('/login')) {
      // Clean up the URL if they explicitly go to the long paths
      if (url.pathname === '/dashboard/client-portal' || url.pathname === '/dashboard') {
        return NextResponse.redirect(new URL('/', request.url));
      }
      if (!url.pathname.startsWith('/dashboard/client-portal')) {
        url.pathname = `/dashboard/client-portal${url.pathname === '/' ? '' : url.pathname}`;
      }
      return NextResponse.rewrite(url);
    }
  }

  // 4. vc.upque.app -> Vendor Community (public directory)
  if (hostname.includes('vc.upque.app')) {
    if (!url.pathname.startsWith('/api') && !url.pathname.startsWith('/auth')) {
      // Rewrite root to /vc
      if (url.pathname === '/') {
        url.pathname = '/vc';
        return NextResponse.rewrite(url);
      }
      // Already on /vc/* — pass through
      if (url.pathname.startsWith('/vc')) {
        return NextResponse.next();
      }
      // Any other path — prefix with /vc
      url.pathname = `/vc${url.pathname}`;
      return NextResponse.rewrite(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (e.g. .svg, .png)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
