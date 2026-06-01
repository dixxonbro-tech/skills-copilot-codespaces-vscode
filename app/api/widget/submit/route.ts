/**
 * app/api/widget/submit/route.ts
 *
 * POST /api/widget/submit
 *
 * Receives inquiry submissions from the embedded booking widget and
 * creates a lead record in Supabase for the agency's CRM pipeline.
 *
 * Body: {
 *   agency_id:  string   // which agency this inquiry is for
 *   first_name: string
 *   last_name:  string
 *   email:      string
 *   phone?:     string
 *   event_type?: string
 *   event_date?: string   // ISO date
 *   guest_count?: string
 *   notes?:     string
 * }
 */

import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { sendEmail, widgetLeadConfirmationTemplate } from '@/lib/email';

// CORS headers — widget submissions come from any third-party domain
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      agency_id,
      first_name,
      last_name,
      email,
      phone,
      event_type,
      event_date,
      guest_count,
      notes,
    } = body as Record<string, string | undefined>;

    // Basic validation
    if (!email || !first_name) {
      return NextResponse.json(
        { error: 'Name and email are required.' },
        { status: 400, headers: CORS }
      );
    }

    const admin = getSupabaseAdmin();

    // Look up the agency owner_id from agency_id
    let ownerId: string | null = null;
    if (agency_id && agency_id !== 'your-agency-id') {
      const { data: agency } = await admin
        .from('agencies')
        .select('owner_id')
        .eq('id', agency_id)
        .single();
      ownerId = agency?.owner_id ?? null;
    }

    // Insert lead into events table as a new prospect
    // (Alternatively you could have a separate `leads` table)
    const clientName = [first_name, last_name].filter(Boolean).join(' ');
    const guestCount = guest_count ? parseInt(guest_count, 10) : 0;

    const { data: event, error } = await admin.from('events').insert({
      owner_id:       ownerId ?? '00000000-0000-0000-0000-000000000000', // placeholder if no match
      name:           `${clientName} — ${event_type ?? 'Inquiry'}`,
      event_type:     (event_type ?? 'other').toLowerCase().replace(/[^a-z]/g, '_'),
      date:           event_date ? new Date(event_date).toISOString() : null,
      client_name:    clientName,
      client_email:   email,
      client_phone:   phone ?? null,
      guest_count:    isNaN(guestCount) ? 0 : guestCount,
      notes:          notes ?? null,
      pipeline_stage: 'prospect',
      deposit_status: 'pending',
    }).select('id').single();

    if (error) {
      console.error('[Widget Submit] Supabase error:', error.message);
      // Don't expose DB errors to external callers
      return NextResponse.json(
        { error: 'Could not save your inquiry. Please try again.' },
        { status: 500, headers: CORS }
      );
    }

    // Log activity (non-blocking — best effort)
    try {
      await admin.from('activity_log').insert({
        user_id:     ownerId,
        entity_type: 'event',
        entity_id:   event?.id,
        action:      'widget_lead_created',
        metadata:    { source: 'booking_widget', email },
      });
    } catch { /* non-blocking */ }

    // Send confirmation email to prospect (non-blocking)
    try {
      // Look up agency name if we have an owner
      let agencyName: string | undefined;
      if (ownerId) {
        const { data: ag } = await admin.from('agencies').select('name').eq('owner_id', ownerId).single();
        agencyName = ag?.name;
      }
      await sendEmail({
        to: email,
        subject: `We received your inquiry${agencyName ? ` — ${agencyName}` : ''}!`,
        html: widgetLeadConfirmationTemplate({
          firstName: first_name ?? 'there',
          eventType: event_type ?? 'event',
          agencyName,
        }),
      });
    } catch (emailErr) {
      // Non-blocking — don't fail the request if email fails
      console.warn('[Widget Submit] Confirmation email failed:', emailErr instanceof Error ? emailErr.message : emailErr);
    }

    return NextResponse.json(
      { success: true, id: event?.id },
      { status: 201, headers: CORS }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Server error';
    console.error('[Widget Submit]', msg);
    return NextResponse.json(
      { error: 'Server error. Please try again.' },
      { status: 500, headers: CORS }
    );
  }
}
