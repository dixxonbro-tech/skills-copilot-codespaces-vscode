import { NextResponse } from "next/server";
import { getStripeServer } from "@/lib/stripe";
import { getSupabaseAdmin } from '@/lib/supabase';
import {
  getPlan,
  priceIdFor,
  isValidBillingDay,
  BILLING_DAY_MIN,
  BILLING_DAY_MAX,
  type BillingInterval,
} from '@/lib/plans';
import { createPlanCheckoutSession } from '@/lib/planCheckout';
import { resolveAppOrigin } from '@/lib/security';

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

async function getUser(req: Request) {
  const admin = getSupabaseAdmin();
  const { data: { user }, error } = await admin.auth.getUser(getToken(req));
  if (error || !user) return null;
  return user;
}

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const appUrl = resolveAppOrigin(req);

  try {
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const {
      plan: planInput,
      tier,
      interval: intervalInput,
      billingDay,
      workspaceType: workspaceInput,
    } = body as {
      plan?: string;
      tier?: string;
      interval?: string;
      billingDay?: number | null;
      workspaceType?: string;
    };

    // `tier` is the legacy field name (Z1/Z3); getPlan() maps it forward.
    const requested = planInput ?? tier;
    if (!requested) {
      return NextResponse.json({ error: 'No plan selected' }, { status: 400 });
    }

    const plan = getPlan(requested);
    const interval: BillingInterval = intervalInput === 'annual' ? 'annual' : 'monthly';
    const priceId = priceIdFor(plan.code, interval);
    const workspaceType: 'solo_planner' | 'agency' =
      workspaceInput === 'solo_planner' || (workspaceInput !== 'agency' && plan.code === 'SP1')
        ? 'solo_planner'
        : 'agency';

    // Monthly subscribers may pick their recurring date; annual anchors to the
    // signup anniversary, so a billing day is meaningless there.
    let anchorDay: number | undefined;
    if (interval === 'monthly' && billingDay !== undefined && billingDay !== null) {
      if (!isValidBillingDay(billingDay)) {
        return NextResponse.json(
          { error: `billingDay must be an integer between ${BILLING_DAY_MIN} and ${BILLING_DAY_MAX}` },
          { status: 400 }
        );
      }
      anchorDay = billingDay;
    }

    const admin = getSupabaseAdmin();
    let { data: agency } = await admin
      .from('agencies')
      .select('id, stripe_customer_id')
      .eq('owner_id', user.id)
      .maybeSingle();

    // Auto-create a starter workspace/agency record when payment happens before profile/company info
    if (!agency) {
      const now = new Date().toISOString();
      const defaultName =
        (typeof user.user_metadata?.full_name === 'string' && user.user_metadata.full_name.trim()) ||
        (user.email ? `${user.email.split('@')[0]}'s Workspace` : 'My Event Workspace');

      const { data: createdAgency, error: createAgencyErr } = await admin
        .from('agencies')
        .upsert(
          {
            owner_id: user.id,
            name: defaultName,
            workspace_type: workspaceType,
            subscription_tier: 'none',
            subscription_status: 'inactive',
            created_at: now,
            updated_at: now,
          },
          { onConflict: 'owner_id' }
        )
        .select('id, stripe_customer_id')
        .maybeSingle();

      if (createAgencyErr || !createdAgency) {
        return NextResponse.json(
          { error: 'Unable to initialize billing workspace' },
          { status: 500 }
        );
      }
      agency = createdAgency;

      // Ensure starter profile exists with Mastermind role before payment redirect
      await admin
        .from('profiles')
        .upsert(
          {
            id: user.id,
            email: user.email ?? null,
            role: 'Mastermind',
            agency_id: agency.id,
            workspace_type: workspaceType,
            updated_at: now,
          },
          { onConflict: 'id' }
        );
    }

    // Dev bypass — allows testing the onboarding flow locally without real Stripe keys
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeKey || stripeKey.includes('placeholder')) {
      if (process.env.NODE_ENV === 'production') {
        return NextResponse.json(
          { error: 'Stripe billing is not configured for this environment' },
          { status: 503 }
        );
      }
      console.warn(
        `[Checkout] Missing Stripe key for ${plan.code}/${interval} — returning mock URL for dev`
      );
      return NextResponse.json({
        url: `${appUrl}/onboarding/success?session_id=mock_session_dev&plan=${encodeURIComponent(plan.id)}&workspace=${encodeURIComponent(workspaceType)}`,
      });
    }

    const session = await createPlanCheckoutSession(getStripeServer(), {
      plan,
      interval,
      priceId,
      agencyId: agency.id,
      customerId: agency.stripe_customer_id,
      customerEmail: user.email ?? null,
      billingDay: anchorDay ?? null,
      workspaceType,
      successUrl: `${appUrl}/onboarding/success?session_id={CHECKOUT_SESSION_ID}&plan=${encodeURIComponent(plan.id)}&workspace=${encodeURIComponent(workspaceType)}`,
      cancelUrl: `${appUrl}/onboarding?plan=${encodeURIComponent(plan.id)}&canceled=1`,
    });

    return NextResponse.json({
      url: session.url,
      plan: plan.code,
      interval,
      billingDay: anchorDay ?? null,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Internal server error";
    console.error("[Checkout] Error creating session:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
