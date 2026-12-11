/**
 * app/api/stripe/connect/route.ts
 *
 * GET /api/stripe/connect
 *   Initiates Stripe Connect OAuth flow for the authenticated agency.
 *   Redirects to Stripe's OAuth authorization URL.
 *
 * Stripe Connect allows agencies to receive direct payouts from client payments
 * processed through upQue.
 */

import { NextResponse } from 'next/server';
import { createHmac } from 'node:crypto';
import { getSupabaseAdmin } from '@/lib/supabase';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://upque.app';
const STRIPE_CLIENT_ID = process.env.STRIPE_CONNECT_CLIENT_ID ?? '';

function stripeStateSecret(): string {
  return process.env.STRIPE_SECRET_KEY || process.env.ADMIN_VC_JWT_SECRET || 'upque-stripe-connect-state';
}

export async function GET(req: Request) {
  // Browser navigates to this URL directly, so token comes via query param
  const { searchParams } = new URL(req.url);
  const queryToken = searchParams.get('token');
  const headerToken = (req.headers.get('authorization') ?? '').replace('Bearer ', '');
  const token = queryToken || headerToken;

  if (!token) return NextResponse.redirect(`${APP_URL}/dashboard/settings/stripe?error=unauthorized`);

  const admin = getSupabaseAdmin();
  const { data: { user } } = await admin.auth.getUser(token);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Build HMAC-signed state param so callback cannot spoof userId
  const payload = Buffer.from(JSON.stringify({ userId: user.id, ts: Date.now() })).toString('base64url');
  const sig = createHmac('sha256', stripeStateSecret()).update(payload).digest('base64url');
  const state = `${payload}.${sig}`;

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: STRIPE_CLIENT_ID,
    scope: 'read_write',
    redirect_uri: `${APP_URL}/api/stripe/connect/callback`,
    state,
    'suggested_capabilities[]': 'transfers',
  });

  return NextResponse.redirect(`https://connect.stripe.com/oauth/authorize?${params}`);
}
