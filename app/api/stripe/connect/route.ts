/**
 * app/api/stripe/connect/route.ts
 *
 * GET /api/stripe/connect
 *   Initiates Stripe Connect OAuth flow for the authenticated agency.
 *   Redirects to Stripe's OAuth authorization URL.
 *
 * Stripe Connect allows agencies to receive direct payouts from client payments
 * processed through Zyntune.
 */

import { NextResponse } from 'next/server';
import { getStripeServer } from '@/lib/stripe';
import { getSupabaseAdmin } from '@/lib/supabase';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://zyntune.site';
const STRIPE_CLIENT_ID = process.env.STRIPE_CONNECT_CLIENT_ID ?? '';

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

  // Build state param (encode user ID for verification in callback)
  const state = Buffer.from(JSON.stringify({ userId: user.id, ts: Date.now() })).toString('base64url');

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
