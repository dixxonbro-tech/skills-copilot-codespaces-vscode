import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { getEntitlementsForOwner } from '@/lib/entitlements';
import { featureMapForTier } from '@/lib/plans';
import { isNonProdDevBypassEnabled, resolveTenantContext } from '@/lib/tenant';

/**
 * GET /api/entitlements
 *
 * The client's source of truth for what the signed-in customer's plan includes.
 */
export async function GET(req: Request) {
  const token = (req.headers.get('authorization') ?? '').replace('Bearer ', '');

  if (isNonProdDevBypassEnabled() && (!token || token === 'dev-bypass-token')) {
    return NextResponse.json(
      {
        tier: 'A1',
        planName: 'Agency Plan',
        active: true,
        eventStaffLimit: 100,
        features: featureMapForTier('A1'),
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  const ctx = await resolveTenantContext(req);
  if (!ctx) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = getSupabaseAdmin();
  const entitlements = await getEntitlementsForOwner(admin, ctx.ownerId);

  return NextResponse.json(
    {
      tier: entitlements.tier,
      planName: entitlements.planName,
      active: entitlements.active,
      eventStaffLimit: entitlements.eventStaffLimit,
      features: entitlements.features,
    },
    // Plan state changes rarely but must not be served stale after an upgrade.
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}
