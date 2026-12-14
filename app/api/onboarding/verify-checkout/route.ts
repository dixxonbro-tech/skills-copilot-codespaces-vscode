import { NextResponse } from 'next/server';
import { getStripeServer } from '@/lib/stripe';
import { getSupabaseAdmin } from '@/lib/supabase';
import { planByCode, normalizeTier } from '@/lib/plans';

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

/**
 * POST /api/onboarding/verify-checkout
 *
 * Called from /onboarding/success after returning from Stripe Checkout.
 * Confirms payment server-side via Stripe session lookup (or dev mock when not
 * in production), activates the starter agency subscription immediately so
 * onboarding doesn't race the Stripe webhook, and returns the user's next
 * onboarding step ('profile' vs '/dashboard').
 */
export async function POST(req: Request) {
  const token = getToken(req);
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = getSupabaseAdmin();
  const { data: { user }, error: authErr } = await admin.auth.getUser(token);
  if (authErr || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: { sessionId?: string; plan?: string; workspace?: string } = {};
  try {
    body = (await req.json()) as { sessionId?: string; plan?: string; workspace?: string };
  } catch {
    // allow empty JSON body when checking status
  }

  const sessionId = (body.sessionId ?? '').trim();
  const isMockAllowed =
    process.env.NODE_ENV !== 'production' && sessionId === 'mock_session_dev';

  let verifiedPaid = isMockAllowed;
  let planCode: 'SP1' | 'A1' = body.plan?.toUpperCase() === 'A1' ? 'A1' : 'SP1';
  let workspaceType: 'solo_planner' | 'agency' =
    body.workspace === 'solo_planner' || (body.workspace !== 'agency' && planCode === 'SP1')
      ? 'solo_planner'
      : 'agency';

  if (!verifiedPaid && sessionId && process.env.STRIPE_SECRET_KEY && !process.env.STRIPE_SECRET_KEY.includes('placeholder')) {
    try {
      const session = await getStripeServer().checkout.sessions.retrieve(sessionId);
      const belongsToUser =
        !session.customer_email ||
        session.customer_email.toLowerCase() === (user.email ?? '').toLowerCase();

      const paidStatus =
        session.payment_status === 'paid' ||
        session.status === 'complete' ||
        session.payment_status === 'no_payment_required';

      if (paidStatus && belongsToUser) {
        verifiedPaid = true;
        const metaPlan = planByCode(session.metadata?.plan_code);
        if (metaPlan) planCode = metaPlan.code;
        if (session.metadata?.workspace_type === 'solo_planner' || session.metadata?.workspace_type === 'agency') {
          workspaceType = session.metadata.workspace_type;
        } else {
          workspaceType = planCode === 'SP1' ? 'solo_planner' : 'agency';
        }

        const now = new Date().toISOString();
        const customerId = typeof session.customer === 'string' ? session.customer : session.customer?.id;
        const subscriptionId =
          typeof session.subscription === 'string' ? session.subscription : session.subscription?.id;

        await admin
          .from('agencies')
          .upsert(
            {
              owner_id: user.id,
              ...(customerId ? { stripe_customer_id: customerId } : {}),
              ...(subscriptionId ? { stripe_subscription_id: subscriptionId } : {}),
              subscription_tier: planCode,
              subscription_status: 'active',
              workspace_type: workspaceType,
              updated_at: now,
            },
            { onConflict: 'owner_id' }
          );
      }
    } catch (err) {
      console.error('[verify-checkout] Stripe retrieve failed:', err instanceof Error ? err.message : err);
    }
  } else if (isMockAllowed) {
    const now = new Date().toISOString();
    await admin
      .from('agencies')
      .upsert(
        {
          owner_id: user.id,
          name: user.email ? `${user.email.split('@')[0]}'s Workspace` : 'My Event Workspace',
          subscription_tier: planCode,
          subscription_status: 'active',
          workspace_type: workspaceType,
          updated_at: now,
        },
        { onConflict: 'owner_id' }
      );
  }

  const [{ data: profile }, { data: agency }] = await Promise.all([
    admin.from('profiles').select('role, onboarding_completed, workspace_type').eq('id', user.id).maybeSingle(),
    admin.from('agencies').select('id, subscription_tier, subscription_status, workspace_type').eq('owner_id', user.id).maybeSingle(),
  ]);

  const effectiveTier = normalizeTier(agency?.subscription_tier);
  const hasPaidAgency =
    verifiedPaid ||
    (effectiveTier !== 'none' &&
      (agency?.subscription_status === 'active' || agency?.subscription_status === 'trialing'));

  if (hasPaidAgency && agency?.id) {
    await admin
      .from('profiles')
      .upsert(
        {
          id: user.id,
          email: user.email ?? null,
          role: profile?.role ?? 'Mastermind',
          agency_id: agency.id,
          workspace_type: workspaceType,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );
  }

  return NextResponse.json({
    verified: hasPaidAgency,
    plan: planCode,
    workspaceType,
    onboardingCompleted: Boolean(profile?.onboarding_completed),
  });
}
