import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { verifyAdminCredentials, createSessionToken, makeSessionCookieHeader } from '@/lib/adminVCAuth';

const loginSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const raw = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Username and password are required.' }, { status: 400 });
    }
    const { username, password } = parsed.data;

    // Validate credentials against env vars — constant-time comparison
    const valid = await verifyAdminCredentials(username, password);

    if (!valid) {
      // Uniform error — never reveal which field was wrong
      return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
    }

    // Issue signed session cookie
    const token = await createSessionToken(username);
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
