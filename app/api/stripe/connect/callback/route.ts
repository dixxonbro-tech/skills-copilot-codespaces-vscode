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
import { getStripeServer } from '@/lib/stripe';
import { getSupabaseAdmin } from '@/lib/supabase';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://zyntune.site';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code  = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');

  // User denied access
  if (error) {
    return NextResponse.redirect(`${APP_URL}/dashboard/settings/stripe?error=denied`);
  }

  if (!code || !state) {
    return NextResponse.redirect(`${APP_URL}/dashboard/settings/stripe?error=invalid`);
  }

  try {
    // Decode state to get user ID
    const decoded = JSON.parse(Buffer.from(state, 'base64url').toString());
    const userId: string = decoded.userId;
    if (!userId) throw new Error('Invalid state');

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

    return NextResponse.redirect(`${APP_URL}/dashboard/settings/stripe?connected=1`);
  } catch (err) {
    console.error('[Stripe Connect Callback]', err);
    return NextResponse.redirect(`${APP_URL}/dashboard/settings/stripe?error=failed`);
  }
}
