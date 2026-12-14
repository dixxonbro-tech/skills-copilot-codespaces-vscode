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
import { resolveTenantContext } from '@/lib/tenant';
import { resolveAppOrigin } from '@/lib/security';

const STRIPE_CLIENT_ID = process.env.STRIPE_CONNECT_CLIENT_ID ?? '';

function stripeStateSecret(): string | null {
  const secret = process.env.STRIPE_SECRET_KEY || process.env.ADMIN_VC_JWT_SECRET;
  if (!secret || secret.includes('placeholder')) return null;
  return secret;
}

async function buildStripeConnectUrl(req: Request) {
  const ctx = await resolveTenantContext(req);
  if (!ctx) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  if (!ctx.isOwner && ctx.role !== 'Mastermind') {
    return { error: NextResponse.json({ error: 'Forbidden — Agency owner required' }, { status: 403 }) };
  }

  const secret = stripeStateSecret();
  if (!secret || !STRIPE_CLIENT_ID || STRIPE_CLIENT_ID.includes('placeholder')) {
    return {
      error: NextResponse.json(
        { error: 'Stripe Connect is not configured for this environment' },
        { status: 503 }
      ),
    };
  }

  // Build HMAC-signed state param so callback cannot spoof userId
  const payload = Buffer.from(JSON.stringify({ userId: ctx.ownerId, ts: Date.now() })).toString('base64url');
  const sig = createHmac('sha256', secret).update(payload).digest('base64url');
  const state = `${payload}.${sig}`;

  const appUrl = resolveAppOrigin(req);
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: STRIPE_CLIENT_ID,
    scope: 'read_write',
    redirect_uri: `${appUrl}/api/stripe/connect/callback`,
    state,
    'suggested_capabilities[]': 'transfers',
  });

  return { url: `https://connect.stripe.com/oauth/authorize?${params}` };
}

export async function POST(req: Request) {
  const result = await buildStripeConnectUrl(req);
  if (result.error) return result.error;
  return NextResponse.json({ url: result.url });
}

export async function GET(req: Request) {
  const result = await buildStripeConnectUrl(req);
  if (result.error) return result.error;
  return NextResponse.redirect(result.url!);
}
