/**
 * /api/dev-status
 *
 * Development-only diagnostics endpoint.
 * Reports which env vars are set (without exposing values) and
 * does a lightweight Supabase connectivity ping.
 *
 * Only accessible when NEXT_PUBLIC_DEV_BYPASS=true.
 */

import { NextResponse } from 'next/server';

export async function GET() {
  if (process.env.NEXT_PUBLIC_DEV_BYPASS !== 'true') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const vars = {
    NEXT_PUBLIC_DEV_BYPASS: process.env.NEXT_PUBLIC_DEV_BYPASS || '❌ missing',
    DEV_LOGIN_EMAIL: process.env.DEV_LOGIN_EMAIL ? '✅ set' : '❌ missing',
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL
      ? `✅ ${process.env.NEXT_PUBLIC_SUPABASE_URL.slice(0, 30)}…`
      : '❌ missing',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      ? '✅ set (hidden)'
      : '❌ missing',
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY
      ? '✅ set (hidden)'
      : '❌ missing',
    CRON_SECRET: process.env.CRON_SECRET ? '✅ set (hidden)' : '❌ missing',
    RESEND_API_KEY: process.env.RESEND_API_KEY ? '✅ set (hidden)' : '❌ missing',
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY ? '✅ set (hidden)' : '❌ missing',
  };

  // Lightweight Supabase connectivity check (no auth — just reachability)
  let supabaseReachable = false;
  let supabaseError: string | null = null;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (supabaseUrl) {
    try {
      const res = await fetch(`${supabaseUrl}/rest/v1/`, {
        headers: {
          apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
        },
        signal: AbortSignal.timeout(5000),
      });
      supabaseReachable = res.status < 500;
    } catch (e: unknown) {
      supabaseError = e instanceof Error ? e.message : String(e);
    }
  }

  return NextResponse.json({
    env: vars,
    supabase: {
      reachable: supabaseReachable,
      error: supabaseError,
    },
    runtime: {
      nodeVersion: process.version,
      timestamp: new Date().toISOString(),
    },
  });
}
