/**
 * Test script to verify /api/auth/dev-login route logic and security guards
 */
import { POST } from '@/app/api/auth/dev-login/route';
import { NextRequest } from 'next/server';

async function runTests() {
  console.log('🧪 Starting Dev Demo Login Route Guard & Logic Tests...\n');
  let passed = 0;
  let total = 0;

  function assert(condition: boolean, desc: string) {
    total++;
    if (condition) {
      console.log(`✅ [PASS] ${desc}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${desc}`);
    }
  }

  // ── Test 1: Disabled state (ENABLE_DEV_LOGIN != true) ─────────────
  {
    process.env.ENABLE_DEV_LOGIN = 'false';
    process.env.VERCEL_ENV = 'development';
    const req = new NextRequest('http://localhost:3000/api/auth/dev-login', { method: 'POST' });
    const res = await POST(req);
    assert(res.status === 404, 'Returns 404 when ENABLE_DEV_LOGIN is false');
  }

  // ── Test 2: Production safety gate without secret ──────────────────
  {
    process.env.ENABLE_DEV_LOGIN = 'true';
    process.env.VERCEL_ENV = 'production';
    process.env.DEV_ACCESS_SECRET = 'secret123';
    const req = new NextRequest('http://localhost:3000/api/auth/dev-login', { method: 'POST' });
    const res = await POST(req);
    assert(res.status === 404, 'Returns 404 when VERCEL_ENV is production without secret');
  }

  // ── Test 3: Production safety gate WITH valid secret in query ──────
  {
    process.env.ENABLE_DEV_LOGIN = 'true';
    process.env.VERCEL_ENV = 'production';
    process.env.DEV_ACCESS_SECRET = 'secret123';
    process.env.NEXT_PUBLIC_DEV_BYPASS = 'true';
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://placeholder.supabase.co';
    const req = new NextRequest('http://localhost:3000/api/auth/dev-login?dev_key=secret123', { method: 'POST' });
    const res = await POST(req);
    const body = await res.json();
    assert(res.status === 200 && body.success === true, 'Succeeds in production when valid secret is provided');
  }

  // ── Test 4: Default redirect on user.upque.app subdomain ──────────
  {
    process.env.ENABLE_DEV_LOGIN = 'true';
    process.env.VERCEL_ENV = 'development';
    process.env.NEXT_PUBLIC_DEV_BYPASS = 'true';
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://placeholder.supabase.co';
    delete process.env.DEV_DEMO_REDIRECT_PATH;

    const req = new NextRequest('https://user.upque.app/api/auth/dev-login', {
      method: 'POST',
      headers: { host: 'user.upque.app' },
    });
    const res = await POST(req);
    const body = await res.json();
    assert(
      res.status === 200 && body.redirectTo === '/dashboard/client-portal',
      'Auto-routes to /dashboard/client-portal when accessed from user.upque.app'
    );
  }

  // ── Test 5: Default redirect on plan.upque.app / localhost ────────
  {
    process.env.ENABLE_DEV_LOGIN = 'true';
    process.env.VERCEL_ENV = 'development';
    delete process.env.DEV_DEMO_REDIRECT_PATH;

    const req = new NextRequest('https://plan.upque.app/api/auth/dev-login', {
      method: 'POST',
      headers: { host: 'plan.upque.app' },
    });
    const res = await POST(req);
    const body = await res.json();
    assert(
      res.status === 200 && body.redirectTo === '/dashboard',
      'Auto-routes to /dashboard when accessed from plan.upque.app or localhost'
    );
  }

  // ── Test 6: Custom ?next parameter preservation ────────────────────
  {
    process.env.ENABLE_DEV_LOGIN = 'true';
    process.env.VERCEL_ENV = 'development';

    const req = new NextRequest('https://localhost:3000/api/auth/dev-login?next=/dashboard/events/123', {
      method: 'POST',
    });
    const res = await POST(req);
    const body = await res.json();
    assert(
      res.status === 200 && body.redirectTo === '/dashboard/events/123',
      'Preserves custom relative ?next redirect path'
    );
  }

  console.log(`\n🎉 Test Summary: ${passed}/${total} passed.\n`);
  if (passed !== total) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Test runner failure:', err);
  process.exit(1);
});
