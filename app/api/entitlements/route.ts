import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { getEntitlementsForOwner } from '@/lib/entitlements';

/**
 * GET /api/entitlements
 *
 * The client's source of truth for what the signed-in customer's plan includes.
 * `agencies.subscription_tier` is server-side only, and the client store had a
 * `subscriptionTier` field that nothing ever populated, so every UI gate was
 * previously impossible to render correctly. This endpoint closes that gap.
 *
 * This is a convenience for rendering (hiding locked UI, showing upgrade
 * prompts) and is NOT the enforcement boundary — every gated write is checked
 * again server-side in the route that performs it.
 */
export async function GET(req: Request) {
  const admin = getSupabaseAdmin();
  const token = (req.headers.get('authorization') ?? '').replace('Bearer ', '');

  const {
    data: { user },
    error,
  } = await admin.auth.getUser(token);

  if (error || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const entitlements = await getEntitlementsForOwner(admin, user.id);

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
