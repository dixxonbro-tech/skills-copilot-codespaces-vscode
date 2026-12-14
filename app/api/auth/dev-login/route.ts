import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { safeTimingEqual } from '@/lib/security';

/**
 * POST /api/auth/dev-login
 *
 * Dedicated developer authentication endpoint for the one-click demo login.
 * Signs in using server-only environment variables (DEV_DEMO_EMAIL, DEV_DEMO_PASSWORD),
 * establishes Supabase SSR session cookies, and returns the target dashboard route.
 *
 * SECURITY GUARDS:
 * 1. Requires ENABLE_DEV_LOGIN === "true".
 * 2. Blocks VERCEL_ENV === "production" (returns 404) unless authenticated with DEV_ACCESS_SECRET.
 * 3. Never leaks credentials or service-role keys to the client.
 * 4. Authenticates as a normal Supabase user respecting Postgres RLS policies.
 */
export async function POST(request: NextRequest) {
  const isEnabled = process.env.ENABLE_DEV_LOGIN === 'true';
  const isProd =
    process.env.NODE_ENV === 'production' || process.env.VERCEL_ENV === 'production';
  const devAccessSecret = process.env.DEV_ACCESS_SECRET;

  const url = new URL(request.url);
  const reqSecret = request.headers.get('x-dev-secret') || '';
  const hasValidSecret = Boolean(
    devAccessSecret && reqSecret && safeTimingEqual(reqSecret, devAccessSecret)
  );

  // Guard 1 & 2: Production safety gate
  if (!isEnabled || (isProd && !hasValidSecret)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const email = process.env.DEV_DEMO_EMAIL || process.env.DEV_LOGIN_EMAIL;
  const password = process.env.DEV_DEMO_PASSWORD;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Determine redirection destination:
  // 1. Explicit env var
  // 2. Query param ?next=... (sanitized to relative path)
  // 3. Subdomain check (user.upque.app -> /dashboard/client-portal)
  // 4. Default: /dashboard
  const host = request.headers.get('host') ?? '';
  let redirectTo = process.env.DEV_DEMO_REDIRECT_PATH;
  if (!redirectTo) {
    const nextParam = url.searchParams.get('next');
    if (nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')) {
      redirectTo = nextParam;
    } else if (host.includes('user.upque.app')) {
      redirectTo = '/dashboard/client-portal';
    } else {
      redirectTo = '/dashboard';
    }
  }

  // Obtain Next.js cookie store safely (handles both runtime request scope & test environments)
  let cookieStore: Awaited<ReturnType<typeof cookies>> | null = null;
  try {
    cookieStore = await cookies();
  } catch {
    // Falls back gracefully if called outside Next.js request scope
  }

  // Support local stub/mock when DEV_BYPASS or Student Pack mode is active with placeholder Supabase URL
  if (
    process.env.NEXT_PUBLIC_DEV_BYPASS === 'true' ||
    process.env.NEXT_PUBLIC_BACKEND_MODE === 'student-pack' ||
    (!supabaseUrl || supabaseUrl.includes('placeholder'))
  ) {
    const res = NextResponse.json({
      success: true,
      redirectTo,
      user: {
        id: 'dev-user-00000000-0000-0000-0000-000000000000',
        email: email || 'planner-dev@upque.app',
      },
    });

    if (cookieStore) {
      try {
        cookieStore.set('sb-dev-demo-token', 'mock-session-active', {
          path: '/',
          httpOnly: true,
          sameSite: 'lax',
          secure: isProd,
          maxAge: 86400,
        });
      } catch {}
    }
    res.cookies.set('sb-dev-demo-token', 'mock-session-active', {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: isProd,
      maxAge: 86400,
    });

    return res;
  }

  if (!email || !password || !supabaseUrl || !supabaseAnonKey) {
    return NextResponse.json(
      {
        error:
          'Developer demo credentials or Supabase config not configured on server (DEV_DEMO_EMAIL, DEV_DEMO_PASSWORD)',
      },
      { status: 500 }
    );
  }

  try {
    const cookiesToApply: Array<{
      name: string;
      value: string;
      options?: Parameters<typeof res.cookies.set>[2];
    }> = [];

    // Temporary placeholder for type reference
    let res = NextResponse.json({ success: true });

    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          if (cookieStore) {
            return cookieStore.getAll();
          }
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookiesToApply.push({ name, value, options });
            if (cookieStore) {
              try {
                cookieStore.set(name, value, options);
              } catch {}
            }
          });
        },
      },
    });

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error('[dev-login] signInWithPassword error:', error.message);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (!data.user) {
      return NextResponse.json(
        { error: 'Authentication failed: No user returned from Supabase Auth' },
        { status: 400 }
      );
    }

    res = NextResponse.json({
      success: true,
      redirectTo,
      user: {
        id: data.user.id,
        email: data.user.email,
      },
    });

    cookiesToApply.forEach(({ name, value, options }) => {
      res.cookies.set(name, value, options);
    });

    return res;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal Server Error';
    console.error('[dev-login] unexpected exception:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
