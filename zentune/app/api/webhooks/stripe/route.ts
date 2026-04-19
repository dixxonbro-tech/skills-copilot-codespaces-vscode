import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { createClient } from '@supabase/supabase-js';

// Initialize admin Supabase client to bypass RLS for webhook
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  const body = await req.text();
  const signature = req.headers.get('stripe-signature') as string;

  let event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err: any) {
    console.error('Webhook signature verification failed.', err.message);
    return NextResponse.json({ error: err.message }, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as any;
        const userId = session.client_reference_id;
        const customerEmail = session.customer_details?.email || session.customer_email;
        
        if (!userId) {
          console.error('No client_reference_id found in checkout session.');
          break;
        }

        // 1. Fetch user data to get the company name from full_name or email
        const { data: userProfile } = await supabaseAdmin
          .from('user_profiles')
          .select('full_name, agency_name')
          .eq('id', userId)
          .single();

        const companyName = userProfile?.agency_name || (userProfile?.full_name ? `${userProfile.full_name}'s Agency` : 'My Zyntune Agency');

        // 2. Create an Agency record
        const { data: agency, error: agencyError } = await supabaseAdmin
          .from('agencies')
          .insert({
            name: companyName,
          })
          .select()
          .single();

        if (agencyError) throw agencyError;

        // 3. Link user to agency as owner
        const { error: memberError } = await supabaseAdmin
          .from('agency_members')
          .insert({
            agency_id: agency.id,
            user_id: userId,
            agency_role: 'owner',
          });

        if (memberError) throw memberError;

        console.log(`Successfully onboarded agency: ${agency.id} for user: ${userId}`);
        break;
      }
      
      // Handle invoice creation, payments, etc. later if needed
      default:
        console.log(`Unhandled event type ${event.type}`);
    }
    
    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error('Error processing webhook:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
