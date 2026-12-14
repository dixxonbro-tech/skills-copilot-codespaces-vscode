import '@/lib/mongodb';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { getMongoDb, isMongoConfigured, resolveIQueTenant } from '@/lib/mongodb';
import {
  buildQuickBooksAuthUrl,
  exchangeQuickBooksCode,
  getQuickBooksAppCreds,
  signQuickBooksState,
  verifyQuickBooksState,
} from '@/lib/quickbooks';
import { resolveAppOrigin } from '@/lib/security';

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

/**
 * GET /api/integrations/quickbooks/oauth
 *
 * Mode A (OAuth Callback): `?code=...&realmId=...&state=...` -> stores encrypted/scoped tokens in `agency_settings.integrations.quickbooks`.
 * Mode B (Start Connect): Authenticated call returns `{ authUrl }` for Intuit consent screen.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  const realmId = searchParams.get('realmId');
  const state = searchParams.get('state');

  const creds = getQuickBooksAppCreds();

  if (code && realmId && state) {
    if (!creds) {
      return NextResponse.json({ error: 'QuickBooks OAuth credentials not configured' }, { status: 503 });
    }
    const verified = verifyQuickBooksState(state);
    if (!verified) {
      return NextResponse.json({ error: 'Invalid or expired QuickBooks OAuth state' }, { status: 400 });
    }
    try {
      const tokens = await exchangeQuickBooksCode(creds, code);
      const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString();
      if (isMongoConfigured()) {
        const db = await getMongoDb();
        await db.collection('agency_settings').updateOne(
          { owner_id: verified.ownerId },
          {
            $set: {
              owner_id: verified.ownerId,
              agency_id: verified.agencyId,
              'integrations.quickbooks': {
                enabled: true,
                realm_id: realmId,
                access_token: tokens.access_token,
                refresh_token: tokens.refresh_token,
                token_expires_at: expiresAt,
                sandbox: creds.sandbox,
              },
              updated_at: new Date().toISOString(),
            },
          },
          { upsert: true }
        );
      }
      const appUrl = resolveAppOrigin(req);
      return NextResponse.redirect(`${appUrl}/dashboard/financials?qbo=connected`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'QuickBooks OAuth failed';
      return NextResponse.json({ error: msg }, { status: 500 });
    }
  }

  // Authenticated start of OAuth flow
  const admin = getSupabaseAdmin();
  const { data: { user }, error } = await admin.auth.getUser(getToken(req));
  if (error || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!creds) {
    return NextResponse.json(
      { error: 'QUICKBOOKS_CLIENT_ID / QUICKBOOKS_CLIENT_SECRET not configured' },
      { status: 503 }
    );
  }

  const tenant = await resolveIQueTenant({ id: user.id, email: user.email });
  if (!tenant.isOwner) {
    return NextResponse.json({ error: 'Only agency owner can connect QuickBooks' }, { status: 403 });
  }

  const signedState = signQuickBooksState({ ownerId: tenant.ownerId, agencyId: tenant.agencyId });
  const authUrl = buildQuickBooksAuthUrl(creds, signedState);
  return NextResponse.json({ authUrl });
}
