import { NextResponse } from "next/server";
import {
  sendEmail,
  guestInviteTemplate,
  vendorConfirmationTemplate,
} from "@/lib/email";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { type, ...params } = body;

    if (!type) {
      return NextResponse.json(
        { error: "Missing email type" },
        { status: 400 }
      );
    }

    let html: string;
    let subject: string;

    switch (type) {
      case "guest_invite": {
        const { guestName, eventName, eventDate, eventLocation, rsvpUrl, to } =
          params;
        if (!to || !guestName || !eventName || !rsvpUrl) {
          return NextResponse.json(
            { error: "Missing required fields for guest_invite" },
            { status: 400 }
          );
        }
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
        const { vendorName, eventName, eventDate, role, contactEmail, to } =
          params;
        if (!to || !vendorName || !eventName || !role) {
          return NextResponse.json(
            { error: "Missing required fields for vendor_confirmation" },
            { status: 400 }
          );
        }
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

      default:
        return NextResponse.json(
          { error: `Unknown email type: ${type}` },
          { status: 400 }
        );
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    console.error("[Zynn Email API]", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
