import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyAdminCredentials, createSessionToken, makeSessionCookieHeader } from '@/lib/adminVCAuth';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, password } = body as { username?: string; password?: string };

    if (!username || !password) {
      return NextResponse.json({ error: 'Username and password are required.' }, { status: 400 });
    }

    // Validate credentials against env vars — constant-time comparison
    const valid = await verifyAdminCredentials(username.trim(), password);

    if (!valid) {
      // Uniform error — never reveal which field was wrong
      return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
    }

    // Issue signed session cookie
    const token = await createSessionToken(username.trim());
    const cookieHeader = makeSessionCookieHeader(token);

    return NextResponse.json(
      { success: true },
      {
        status: 200,
        headers: { 'Set-Cookie': cookieHeader },
      }
    );
  } catch {
    return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
  }
}
