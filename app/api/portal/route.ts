import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getMongoDb, isMongoConfigured } from '@/lib/mongodb';
import { isAgencyPlanner, resolveTenantContext } from '@/lib/tenant';

const boardItemSchema = z.object({
  id: z.string().min(1).max(120),
  type: z.enum(['image', 'note', 'swatch', 'tag', 'heading']),
  x: z.number().finite().min(0).max(5000),
  y: z.number().finite().min(0).max(5000),
  w: z.number().finite().min(20).max(2000),
  h: z.number().finite().min(20).max(2000),
  content: z.string().max(4000),
  color: z.string().max(120).optional(),
  textColor: z.string().max(40).optional(),
  fontFamily: z.enum(['sans', 'serif', 'mono', 'script']).optional(),
  fontSize: z.number().min(10).max(72).optional(),
  frameStyle: z.enum(['rounded', 'polaroid', 'arch', 'circle', 'glass']).optional(),
  opacity: z.number().min(0.1).max(1).optional(),
  emoji: z.string().max(16).optional(),
  rotation: z.number().min(-45).max(45).optional(),
  pinned: z.boolean().optional(),
  groupId: z.string().max(120).optional(),
  caption: z.string().max(240).optional(),
  zIndex: z.number().int().min(0).max(10000),
});

const boardSettingsSchema = z.object({
  canvasBg: z.string().max(120).optional(),
  canvasTheme: z.enum(['obsidian', 'ivory', 'linen', 'blush', 'sage', 'custom']).optional(),
  snapToGrid: z.boolean().optional(),
  showGrid: z.boolean().optional(),
  presetName: z.string().max(80).optional(),
});

const approvalSchema = z.object({
  id: z.string().min(1).max(120),
  label: z.string().min(1).max(240),
  status: z.enum(['pending', 'approved', 'revision_requested']),
  requestedBy: z.string().max(120),
  date: z.string().max(60),
  note: z.string().max(500).optional(),
});

const messageSchema = z.object({
  id: z.string().min(1).max(120),
  from: z.string().min(1).max(120),
  role: z.enum(['coordinator', 'client']),
  text: z.string().min(1).max(2000),
  time: z.string().max(60),
  read: z.boolean(),
});

const diaryEntrySchema = z.object({
  id: z.string().min(1).max(120),
  date: z.string().max(60),
  text: z.string().min(1).max(2000),
  mood: z.enum(['😊', '😌', '😍', '🎉', '😅', '🥂', '✨']),
});

const onboardingIntakeSchema = z.object({
  confirmed_event_details: z.boolean(),
  confirmed_name: z.string().max(240),
  confirmed_date: z.string().max(120),
  event_type: z.string().max(120).optional(),
  correction_note: z.string().max(1000).optional(),
  guest_count: z.number().int().min(1).max(50000).optional(),
  venue_status: z.string().max(120).optional(),
  vibe: z.array(z.string().max(80)).max(20).optional(),
  priorities: z.array(z.string().max(80)).max(20).optional(),
  special_notes: z.string().max(2000).optional(),
  submitted_at: z.string().max(60).optional(),
  submitted_by: z.string().max(120).optional(),
});

const portalPatchSchema = z.object({
  eventId: z.string().min(1).max(120),
  portal_theme: z.enum(['indigo_aurora', 'champagne_rose', 'emerald_sage', 'obsidian_gold']).optional(),
  hero_image: z.string().max(2_000_000).nullable().optional(),
  welcome_note: z.string().max(1000).optional(),
  moodboard_draft: z.array(boardItemSchema).max(200).optional(),
  moodboard_showcase: z.array(boardItemSchema).max(200).optional(),
  moodboard_settings: boardSettingsSchema.optional(),
  publish_status: z.enum(['draft', 'published']).optional(),
  approvals: z.array(approvalSchema).max(50).optional(),
  messages: z.array(messageSchema).max(200).optional(),
  diary_entries: z.array(diaryEntrySchema).max(200).optional(),
  onboarding_intake: onboardingIntakeSchema.optional(),
  sign_contract: z
    .object({
      contractId: z.string().min(1).max(120),
      signatureName: z.string().trim().min(2).max(120),
    })
    .optional(),
});

function canAccessClientPortal(
  ev: Record<string, unknown>,
  ctx: NonNullable<Awaited<ReturnType<typeof resolveTenantContext>>>
): boolean {
  const sameAgency = ev.agency_id === ctx.agencyId || ev.owner_id === ctx.ownerId;
  if (isAgencyPlanner(ctx)) {
    return sameAgency;
  }
  if (ctx.role === 'Client') {
    const evEmail = String(ev.client_email ?? '').trim().toLowerCase();
    const userEmail = String(ctx.userEmail ?? '').trim().toLowerCase();
    return Boolean(sameAgency || (evEmail && userEmail && evEmail === userEmail));
  }
  return false;
}

export async function GET(req: NextRequest) {
  const ctx = await resolveTenantContext(req, req.nextUrl.searchParams.get('eventId'));
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const eventId = req.nextUrl.searchParams.get('eventId')?.trim();
  if (!eventId) {
    return NextResponse.json({ error: 'eventId query parameter is required' }, { status: 400 });
  }

  if (!isMongoConfigured()) {
    return NextResponse.json({ portal: null, event: null });
  }

  try {
    const db = await getMongoDb();
    const ev = await db.collection('events').findOne({ id: eventId });
    if (!ev) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }
    if (!canAccessClientPortal(ev as Record<string, unknown>, ctx)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const scope = { $or: [{ agency_id: String(ev.agency_id ?? ctx.agencyId) }, { owner_id: String(ev.owner_id ?? ctx.ownerId) }] };

    const [portalDoc, invoices, contracts, rosCues, cues, guests, musicRequests, agencyDoc, settingsDoc] = await Promise.all([
      db.collection('event_portals').findOne({ event_id: eventId }),
      db.collection('invoices').find({ event_id: eventId, ...scope }).limit(50).toArray(),
      db.collection('contracts').find({ event_id: eventId, ...scope }).limit(30).toArray(),
      db.collection('run_of_show_cues').find({ event_id: eventId, ...scope }).limit(80).toArray(),
      db.collection('cues').find({ event_id: eventId, ...scope }).limit(80).toArray(),
      db.collection('event_guests').find({ event_id: eventId, ...scope }).limit(500).toArray(),
      db.collection('music_requests').find({ event_id: eventId, ...scope }).limit(100).toArray(),
      db.collection('agencies').findOne({ $or: [{ id: String(ev.agency_id ?? '') }, { owner_id: String(ev.owner_id ?? '') }] }),
      db.collection('agency_settings').findOne({ owner_id: String(ev.owner_id ?? ctx.ownerId) }),
    ]);

    const companyProfile = (settingsDoc?.company_profile ?? null) as Record<string, unknown> | null;
    const companyName = String(
      companyProfile?.dba_name ||
        companyProfile?.legal_name ||
        agencyDoc?.name ||
        'upQue Event Studio'
    );

    const safeEvent = {
      id: ev.id,
      name: ev.name,
      event_type: ev.event_type ?? 'Event',
      date: ev.date ?? null,
      time: ev.time ?? null,
      location: ev.location ?? 'TBD',
      guest_count: Number(ev.guest_count ?? 0),
      budget: Number(ev.budget ?? 0),
      deposit_amount: Number(ev.deposit_amount ?? 0),
      deposit_status: ev.deposit_status ?? 'pending',
      pipeline_stage: ev.pipeline_stage ?? 'prospect',
      client_name: ev.client_name ?? null,
      client_email: ev.client_email ?? null,
      company_name: companyName,
      coordinator_name: ev.coordinator_name ?? 'Lead Coordinator',
      coordinator_email: ev.coordinator_email ?? null,
      portal_enabled: Boolean(ev.portal_enabled ?? true),
    };

    const timeline = [...rosCues, ...cues].map((c) => ({
      id: String(c.id ?? c._id ?? ''),
      time: String(c.start_time ?? c.time ?? 'TBD'),
      title: String(c.title ?? c.name ?? c.cue ?? 'Program Cue'),
      owner: String(c.assignee ?? c.department ?? 'Production Team'),
      notes: String(c.notes ?? c.location ?? ''),
    }));

    return NextResponse.json({
      event: safeEvent,
      portal: portalDoc ?? null,
      invoices: invoices.map((inv) => ({
        id: String(inv.id ?? inv._id ?? ''),
        label: String(inv.title ?? inv.label ?? inv.description ?? 'Installment'),
        amount: Number(inv.amount ?? inv.total ?? 0),
        status: String(inv.status ?? 'pending'),
        date: String(inv.due_date ?? inv.date ?? ''),
      })),
      contracts: contracts.map((c) => ({
        id: String(c.id ?? c._id ?? ''),
        name: String(c.title ?? c.name ?? 'Service Agreement'),
        status: String(c.status ?? 'pending'),
        date: String(c.signed_at ?? c.date ?? c.created_at ?? ''),
        signedBy: c.signed_by ? String(c.signed_by) : null,
      })),
      timeline,
      guestsSummary: {
        total: guests.length,
        confirmed: guests.filter((g) => String(g.rsvp_status ?? '').toLowerCase() === 'confirmed').length,
        pending: guests.filter((g) => !g.rsvp_status || String(g.rsvp_status).toLowerCase() === 'pending').length,
        declined: guests.filter((g) => String(g.rsvp_status ?? '').toLowerCase() === 'declined').length,
        dietaryCount: guests.filter((g) => Boolean(g.dietary_notes || g.dietary_restrictions)).length,
      },
      musicRequests: musicRequests.map((m) => ({
        id: String(m.id ?? m._id ?? ''),
        song: String(m.song ?? ''),
        artist: String(m.artist ?? ''),
        category: String(m.category ?? 'If Possible'),
        votes: Number(m.votes ?? 0),
      })),
    });
  } catch (err) {
    console.error('[GET /api/portal]', err);
    return NextResponse.json({ error: 'Failed to load client portal' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = portalPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.format() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const ctx = await resolveTenantContext(req, data.eventId);
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  if (!isMongoConfigured()) {
    return NextResponse.json({ ok: true, localOnly: true });
  }

  try {
    const db = await getMongoDb();
    const ev = await db.collection('events').findOne({ id: data.eventId });
    if (!ev) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }
    if (!canAccessClientPortal(ev as Record<string, unknown>, ctx)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const now = new Date().toISOString();
    const updateSet: Record<string, unknown> = {
      updated_at: now,
      updated_by: ctx.userId,
    };

    if (data.portal_theme !== undefined) updateSet.portal_theme = data.portal_theme;
    if (data.hero_image !== undefined) updateSet.hero_image = data.hero_image;
    if (data.welcome_note !== undefined) updateSet.welcome_note = data.welcome_note;
    if (data.moodboard_draft !== undefined) updateSet.moodboard_draft = data.moodboard_draft;
    if (data.moodboard_showcase !== undefined) updateSet.moodboard_showcase = data.moodboard_showcase;
    if (data.moodboard_settings !== undefined) updateSet.moodboard_settings = data.moodboard_settings;
    if (data.publish_status !== undefined) updateSet.publish_status = data.publish_status;
    if (data.approvals !== undefined) updateSet.approvals = data.approvals;
    if (data.messages !== undefined) updateSet.messages = data.messages;
    if (data.diary_entries !== undefined) updateSet.diary_entries = data.diary_entries;
    if (data.onboarding_intake !== undefined) {
      updateSet.onboarding_intake = {
        ...data.onboarding_intake,
        submitted_at: data.onboarding_intake.submitted_at || now,
        submitted_by: data.onboarding_intake.submitted_by || ctx.userEmail || ctx.userId,
      };
    }

    await db.collection('event_portals').updateOne(
      { event_id: data.eventId },
      {
        $set: updateSet,
        $setOnInsert: {
          id: crypto.randomUUID(),
          event_id: data.eventId,
          agency_id: String(ev.agency_id ?? ctx.agencyId),
          owner_id: String(ev.owner_id ?? ctx.ownerId),
          created_at: now,
        },
      },
      { upsert: true }
    );

    if (data.onboarding_intake) {
      await db.collection('activity_log').insertOne({
        id: crypto.randomUUID(),
        agency_id: String(ev.agency_id ?? ctx.agencyId),
        owner_id: String(ev.owner_id ?? ctx.ownerId),
        event_id: data.eventId,
        type: 'client_intake_submitted',
        title: data.onboarding_intake.confirmed_event_details
          ? `Client confirmed "${data.onboarding_intake.confirmed_name}" details & sent planning preferences`
          : `Client flagged correction for "${ev.name}": ${data.onboarding_intake.correction_note ?? 'See intake'}`,
        created_at: now,
      });
    }

    if (data.sign_contract) {
      await db.collection('contracts').updateOne(
        {
          id: data.sign_contract.contractId,
          event_id: data.eventId,
        },
        {
          $set: {
            status: 'signed',
            signed_by: data.sign_contract.signatureName,
            signed_at: now,
          },
        }
      );
    }

    const updated = await db.collection('event_portals').findOne({ event_id: data.eventId });
    return NextResponse.json({ ok: true, portal: updated });
  } catch (err) {
    console.error('[PATCH /api/portal]', err);
    return NextResponse.json({ error: 'Failed to save portal updates' }, { status: 500 });
  }
}
