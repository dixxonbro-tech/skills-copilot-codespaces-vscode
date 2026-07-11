import { NextResponse } from "next/server";
import { getSupabaseAdmin } from '@/lib/supabase';
import { z } from 'zod';
import {
  sendEmail,
  guestInviteTemplate,
  vendorConfirmationTemplate,
} from "@/lib/email";

function getToken(req: Request) {
  return (req.headers.get('authorization') ?? '').replace('Bearer ', '');
}

async function getUser(req: Request) {
  const admin = getSupabaseAdmin();
  const { data: { user }, error } = await admin.auth.getUser(getToken(req));
  if (error || !user) return null;
  return user;
}

const emailSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("guest_invite"),
    guestName: z.string().min(1),
    eventName: z.string().min(1),
    eventDate: z.string().optional(),
    eventLocation: z.string().optional(),
    rsvpUrl: z.string().url(),
    to: z.string().email(),
  }),
  z.object({
    type: z.literal("vendor_confirmation"),
    vendorName: z.string().min(1),
    eventName: z.string().min(1),
    eventDate: z.string().optional(),
    role: z.string().min(1),
    contactEmail: z.string().email().optional(),
    to: z.string().email(),
  }),
]);

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const parsed = emailSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.format() }, { status: 400 });
    }

    const params = parsed.data;

    let html: string;
    let subject: string;

    switch (params.type) {
      case "guest_invite": {
        const { guestName, eventName, eventDate, eventLocation, rsvpUrl, to } = params;
        subject = `You're invited to ${eventName}`;
        html = guestInviteTemplate({
          guestName,
          eventName,
          eventDate: eventDate ?? "TBD",
          eventLocation: eventLocation ?? "TBD",
          rsvpUrl,
        });
        const id = await sendEmail({ to, subject, html });
        return NextResponse.json({ success: true, id });
      }

      case "vendor_confirmation": {
        const { vendorName, eventName, eventDate, role, contactEmail, to } = params;
        
        subject = `Booking Confirmed – ${eventName}`;
        html = vendorConfirmationTemplate({
          vendorName,
          eventName,
          eventDate: eventDate ?? "TBD",
          role,
          contactEmail: contactEmail ?? "support@zyntune.site",
        });
        const id = await sendEmail({ to, subject, html });
        return NextResponse.json({ success: true, id });
      }

    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    console.error("[Zynn Email API]", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
