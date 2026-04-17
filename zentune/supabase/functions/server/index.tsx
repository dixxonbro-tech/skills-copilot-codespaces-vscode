import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-f4dd0d41/health", (c) => {
  return c.json({ status: "ok" });
});

// Save onboarding data
app.post("/make-server-f4dd0d41/onboarding", async (c) => {
  try {
    const body = await c.req.json();
    const { agencyName, ownerName, specialty, workspace } = body;

    if (!agencyName || !ownerName || !specialty || !workspace) {
      return c.json({ error: "Missing required fields" }, 400);
    }

    // Generate a unique ID for this onboarding session
    const onboardingId = crypto.randomUUID();
    const timestamp = new Date().toISOString();

    // Store onboarding data
    await kv.set(`onboarding:${onboardingId}`, {
      id: onboardingId,
      agencyName,
      ownerName,
      specialty,
      workspace,
      createdAt: timestamp,
    });

    // Also store a reference by agency name for easy lookup
    await kv.set(`agency:${agencyName.toLowerCase().replace(/\s+/g, '-')}`, onboardingId);

    console.log(`Onboarding saved for agency: ${agencyName}`);

    return c.json({
      success: true,
      onboardingId,
      message: "Onboarding data saved successfully"
    });

  } catch (error) {
    console.error("Error saving onboarding data:", error);
    return c.json({ error: "Failed to save onboarding data: " + error.message }, 500);
  }
});

// Get onboarding data by ID
app.get("/make-server-f4dd0d41/onboarding/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const data = await kv.get(`onboarding:${id}`);

    if (!data) {
      return c.json({ error: "Onboarding data not found" }, 404);
    }

    return c.json({ success: true, data });

  } catch (error) {
    console.error("Error retrieving onboarding data:", error);
    return c.json({ error: "Failed to retrieve onboarding data: " + error.message }, 500);
  }
});

// Upload brand logo
app.post("/make-server-f4dd0d41/upload-logo", async (c) => {
  try {
    const body = await c.req.json();
    const { onboardingId, logoData, filename } = body;

    if (!onboardingId || !logoData) {
      return c.json({ error: "Missing onboarding ID or logo data" }, 400);
    }

    // Store logo data (base64 encoded)
    await kv.set(`logo:${onboardingId}`, {
      filename: filename || 'logo.png',
      data: logoData,
      uploadedAt: new Date().toISOString(),
    });

    console.log(`Logo uploaded for onboarding: ${onboardingId}`);

    return c.json({
      success: true,
      message: "Logo uploaded successfully"
    });

  } catch (error) {
    console.error("Error uploading logo:", error);
    return c.json({ error: "Failed to upload logo: " + error.message }, 500);
  }
});

// Generate Vendor Magic Link
app.post("/make-server-f4dd0d41/generate-vendor-link", async (c) => {
  try {
    const body = await c.req.json();
    const { eventId, vendorId, plannerId, vendorName, vendorRole } = body;

    if (!eventId || !vendorId || !plannerId) {
      return c.json({ error: "Missing required parameters: eventId, vendorId, plannerId" }, 400);
    }

    // 1. Check if an active token already exists for this vendor/event combo
    const existingTokenKey = `magic_link:${eventId}:${vendorId}`;
    const existingLink = await kv.get(existingTokenKey);

    let tokenToReturn;

    if (existingLink && existingLink.expiresAt > new Date().toISOString()) {
      // Return the existing active token
      tokenToReturn = existingLink.token;
      console.log(`Reusing existing magic link token for vendor ${vendorId} at event ${eventId}`);
    } else {
      // 2. Generate a new secure token
      tokenToReturn = crypto.randomUUID();

      const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(); // 14 days

      const linkData = {
        token: tokenToReturn,
        eventId,
        vendorId,
        vendorName: vendorName || "Vendor",
        vendorRole: vendorRole || "Service Provider",
        createdBy: plannerId,
        createdAt: new Date().toISOString(),
        expiresAt,
      };

      // Store the magic link data with both the composite key and the token as separate keys
      await kv.set(existingTokenKey, linkData);
      await kv.set(`magic_link_token:${tokenToReturn}`, linkData);

      console.log(`Generated new magic link token for vendor ${vendorId} at event ${eventId}`);
    }

    // 3. Construct the secure URL
    const baseUrl = Deno.env.get("SITE_URL") || "http://localhost:5173";
    const magicLinkUrl = `${baseUrl}/vendor?token=${tokenToReturn}`;

    return c.json({
      success: true,
      magicLink: magicLinkUrl,
      token: tokenToReturn,
      expiresAt: existingLink?.expiresAt || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    });

  } catch (error) {
    console.error("Error generating magic link:", error);
    return c.json({ error: "Failed to generate magic link: " + error.message }, 500);
  }
});

// Validate Vendor Magic Link Token
app.get("/make-server-f4dd0d41/validate-vendor-token/:token", async (c) => {
  try {
    const token = c.req.param("token");

    if (!token) {
      return c.json({ error: "Missing token parameter" }, 400);
    }

    // Retrieve the magic link data by token
    const linkData = await kv.get(`magic_link_token:${token}`);

    if (!linkData) {
      return c.json({ error: "Invalid token" }, 404);
    }

    // Check if the token has expired
    if (linkData.expiresAt < new Date().toISOString()) {
      return c.json({ error: "Token has expired" }, 403);
    }

    // Return the vendor and event information
    return c.json({
      success: true,
      eventId: linkData.eventId,
      vendorId: linkData.vendorId,
      vendorName: linkData.vendorName,
      vendorRole: linkData.vendorRole,
    });

  } catch (error) {
    console.error("Error validating magic link token:", error);
    return c.json({ error: "Failed to validate token: " + error.message }, 500);
  }
});

// Get Vendor Timeline Data
app.get("/make-server-f4dd0d41/vendor-timeline/:eventId/:vendorId", async (c) => {
  try {
    const eventId = c.req.param("eventId");
    const vendorId = c.req.param("vendorId");

    if (!eventId || !vendorId) {
      return c.json({ error: "Missing eventId or vendorId" }, 400);
    }

    // Retrieve event data
    const eventData = await kv.get(`event:${eventId}`);

    if (!eventData) {
      return c.json({ error: "Event not found" }, 404);
    }

    // Get vendor-specific timeline items
    // In a real implementation, you'd filter timeline items by vendorId
    // For now, we'll return sample data
    const vendorTimeline = {
      eventName: eventData.name || "The Miller Wedding",
      eventDate: eventData.date || "Saturday, October 14, 2026",
      eventVenue: eventData.venue || "Rosewood Manor Estate",
      vendorName: eventData.vendorName || "Mike Torres",
      vendorRole: eventData.vendorRole || "DJ Services",
      contractStatus: eventData.contractStatus || "paid",
      contractAmount: eventData.contractAmount || "$1,800",
      tasks: eventData.vendorTasks || []
    };

    return c.json({
      success: true,
      data: vendorTimeline
    });

  } catch (error) {
    console.error("Error retrieving vendor timeline:", error);
    return c.json({ error: "Failed to retrieve vendor timeline: " + error.message }, 500);
  }
});

Deno.serve(app.fetch);