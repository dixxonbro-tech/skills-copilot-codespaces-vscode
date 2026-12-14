/**
 * app/api/stripe/connect/callback/route.ts
 *
 * GET /api/stripe/connect/callback?code=...&state=...
 *
 * Handles the OAuth redirect from Stripe Connect.
 * Exchanges the authorization code for an access token,
 * saves the connected account ID to the agency record,
 * and redirects to the settings page.
 */

import { NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { getStripeServer } from '@/lib/stripe';
import { getSupabaseAdmin } from '@/lib/supabase';
import { resolveAppOrigin } from '@/lib/security';

function stripeStateSecret(): string {
  const secret = process.env.STRIPE_SECRET_KEY || process.env.ADMIN_VC_JWT_SECRET;
  if (!secret || secret.includes('placeholder')) {
    throw new Error('Stripe Connect OAuth state secret is not configured');
  }
  return secret;
}

function verifyStripeConnectState(state: string): string | null {
  const [payload, sig] = state.split('.');
  if (!payload || !sig) return null;
  const expected = createHmac('sha256', stripeStateSecret()).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      userId?: string;
      ts?: number;
    };
    if (!decoded.userId || !decoded.ts || Date.now() - decoded.ts > 30 * 60_000) return null;
    return decoded.userId;
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const appUrl = resolveAppOrigin(req);
  const { searchParams } = new URL(req.url);
  const code  = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');

  // User denied access
  if (error) {
    return NextResponse.redirect(`${appUrl}/dashboard/settings/stripe?error=denied`);
  }

  if (!code || !state) {
    return NextResponse.redirect(`${appUrl}/dashboard/settings/stripe?error=invalid`);
  }

  try {
    const userId = verifyStripeConnectState(state);
    if (!userId) throw new Error('Invalid or expired OAuth state');

    // Exchange authorization code for access token
    const stripe = getStripeServer();
    const response = await stripe.oauth.token({
      grant_type: 'authorization_code',
      code,
    });

    const stripeAccountId = response.stripe_user_id;
    if (!stripeAccountId) throw new Error('No account ID in response');

    // Save Stripe Connect account ID to the agency
    const admin = getSupabaseAdmin();
    const { error: dbError } = await admin
      .from('agencies')
      .update({
        stripe_connect_account_id: stripeAccountId,
        stripe_connect_enabled: true,
      })
      .eq('owner_id', userId);

    if (dbError) throw new Error(dbError.message);

    return NextResponse.redirect(`${appUrl}/dashboard/settings/stripe?connected=1`);
  } catch (err) {
    console.error('[Stripe Connect Callback]', err);
    return NextResponse.redirect(`${appUrl}/dashboard/settings/stripe?error=failed`);
  }
}
