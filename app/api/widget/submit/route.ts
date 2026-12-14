/**
 * app/api/widget/submit/route.ts
 *
 * POST /api/widget/submit
 *
 * Receives inquiry submissions from the embedded booking widget and
 * creates a lead record scoped strictly to a verified agency.
 */

import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { sendEmail, widgetLeadConfirmationTemplate } from '@/lib/email';
import { z } from 'zod';

const widgetSubmitSchema = z.object({
  agency_id: z.string().min(1, 'Valid agency_id is required.').max(120),
  first_name: z.string().trim().min(1, 'Name and email are required.').max(100),
  last_name: z.string().trim().max(100).optional(),
  email: z.string().trim().email('Valid email is required.'),
  phone: z.string().trim().max(40).optional(),
  event_type: z.string().trim().max(80).optional(),
  event_date: z.string().trim().max(40).optional(),
  guest_count: z.union([z.string(), z.number()]).optional(),
  notes: z.string().trim().max(2000).optional(),
});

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
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON payload.' },
        { status: 400, headers: CORS }
      );
    }

    const parsed = widgetSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Validation failed.' },
        { status: 400, headers: CORS }
      );
    }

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
    } = parsed.data;

    let isoDate: string | null = null;
    if (event_date) {
      const parsedDate = new Date(event_date);
      if (Number.isNaN(parsedDate.getTime())) {
        return NextResponse.json(
          { error: 'Invalid event_date format.' },
          { status: 400, headers: CORS }
        );
      }
      isoDate = parsedDate.toISOString();
    }

    if (agency_id === 'your-agency-id') {
      return NextResponse.json(
        { error: 'Valid agency_id is required.' },
        { status: 400, headers: CORS }
      );
    }

    const admin = getSupabaseAdmin();

    // Verify agency_id exists before creating any lead; never create orphaned placeholder rows
    const { data: agency } = await admin
      .from('agencies')
      .select('id, owner_id, name')
      .eq('id', agency_id)
      .maybeSingle();

    if (!agency?.owner_id) {
      return NextResponse.json(
        { error: 'Unknown or invalid agency_id.' },
        { status: 400, headers: CORS }
      );
    }

    const ownerId = String(agency.owner_id);
    const agencyName = agency.name ? String(agency.name) : undefined;
    const normalizedEmail = email.trim().toLowerCase();
    const clientName = [first_name.trim(), last_name?.trim()].filter(Boolean).join(' ');
    const guestCount = guest_count ? parseInt(String(guest_count), 10) : 0;

    const { data: event, error } = await admin
      .from('events')
      .insert({
        owner_id: ownerId,
        agency_id: String(agency.id ?? agency_id),
        name: `${clientName} — ${event_type ?? 'Inquiry'}`,
        event_type: (event_type ?? 'other').toLowerCase().replace(/[^a-z]/g, '_'),
        date: isoDate,
        client_name: clientName,
        client_email: normalizedEmail,
        client_phone: phone ?? null,
        guest_count: Number.isNaN(guestCount) ? 0 : guestCount,
        notes: notes ?? null,
        pipeline_stage: 'prospect',
        deposit_status: 'pending',
      })
      .select('id')
      .single();

    if (error) {
      console.error('[Widget Submit] DB error:', error.message);
      return NextResponse.json(
        { error: 'Could not save your inquiry. Please try again.' },
        { status: 500, headers: CORS }
      );
    }

    try {
      await admin.from('activity_log').insert({
        agency_id: String(agency.id ?? agency_id),
        user_id: ownerId,
        entity_type: 'event',
        entity_id: event?.id,
        action: 'widget_lead_created',
        metadata: { source: 'booking_widget', email: normalizedEmail },
      });
    } catch {
      // non-blocking
    }

    try {
      await sendEmail({
        to: normalizedEmail,
        subject: `We received your inquiry${agencyName ? ` — ${agencyName}` : ''}!`,
        html: widgetLeadConfirmationTemplate({
          firstName: first_name.trim() || 'there',
          eventType: event_type ?? 'event',
          agencyName,
        }),
      });
    } catch (emailErr) {
      console.warn(
        '[Widget Submit] Confirmation email failed:',
        emailErr instanceof Error ? emailErr.message : emailErr
      );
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
