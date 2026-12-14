import '@/lib/mongodb';
import { NextResponse } from 'next/server';
import { getMongoDb, isMongoConfigured } from '@/lib/mongodb';
import { sendEmail } from '@/lib/email';

function isAutomationEnabled(
  automations: Record<string, unknown> | undefined | null,
  sectionKey: string,
  itemId: string
): boolean {
  if (!automations || typeof automations !== 'object') return true;
  // Support both flat map ({ vendor_confirm: true }) and nested DEFAULT_AUTOMATIONS structure
  if (itemId in automations && typeof automations[itemId] === 'boolean') {
    return Boolean(automations[itemId]);
  }
  const sec = automations[sectionKey] as
    | { enabled?: boolean; automations?: Array<{ id: string; enabled: boolean }> }
    | undefined;
  if (!sec || typeof sec !== 'object') return true;
  if (sec.enabled === false) return false;
  const item = sec.automations?.find((a) => a.id === itemId);
  return item ? item.enabled : true;
}

/**
 * GET /api/cron/lifecycle-automations
 *
 * Scheduled multi-tenant lifecycle sweeper driven by each tenant's `iQue_automations`:
 *  1. T-72h vendor & staff shift confirmations
 *  2. Missing COI / W-9 compliance chasers
 *  3. Overdue installment nudges
 *  4. Venue courtesy hold expiration alerts (within 48h)
 *  5. T+2d sentiment pulse & T+9m annual rebooking nudges
 */
export async function GET(req: Request) {
  const expected = process.env.CRON_SECRET;
  const authHeader = req.headers.get('authorization') ?? '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const secret = bearer || req.headers.get('x-cron-secret') || '';

  if (!expected || secret !== expected) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!isMongoConfigured()) {
    return NextResponse.json({ success: true, mode: 'dev-mock', processedAgencies: 0 });
  }

  const db = await getMongoDb();
  const now = new Date();
  const nowMs = now.getTime();
  const t48h = new Date(nowMs + 48 * 3600_000).toISOString();
  const t84h = new Date(nowMs + 84 * 3600_000).toISOString();
  const t30d = new Date(nowMs + 30 * 86_400_000).toISOString();

  const agencies = await db.collection('agency_settings').find({}).limit(200).toArray();
  const summary = {
    agencies: agencies.length,
    shiftPings: 0,
    complianceAlerts: 0,
    overdueNudges: 0,
    holdAlerts: 0,
    sentimentPulses: 0,
    rebookingNudges: 0,
  };

  for (const cfg of agencies) {
    const ownerId = String(cfg.owner_id ?? '');
    const agencyId = String(cfg.agency_id ?? ownerId);
    if (!ownerId && !agencyId) continue;

    const tenantScope = { $or: [{ agency_id: agencyId }, { owner_id: ownerId }] };
    const automations = (cfg.iQue_automations ?? null) as Record<string, unknown> | null;
    const reviewUrl = typeof cfg.review_url === 'string' ? cfg.review_url : '';
    const canEmail = Boolean(process.env.RESEND_API_KEY);

    // 1. T-72h confirmation sweep (48h..84h window)
    if (isAutomationEnabled(automations, 'staff', 'shift_reminders')) {
      const soonEvents = await db
        .collection('events')
        .find({ ...tenantScope, date: { $gte: t48h, $lte: t84h }, pipeline_stage: { $in: ['engaged', 'active'] } })
        .limit(20)
        .toArray();
      for (const ev of soonEvents) {
        const evId = String(ev.id ?? ev._id);
        const already = await db.collection('activity_log').findOne({
          agency_id: agencyId,
          event_id: evId,
          type: 'cron_t72_sweep',
        });
        if (already) continue;
        await db.collection('activity_log').insertOne({
          id: crypto.randomUUID(),
          agency_id: agencyId,
          event_id: evId,
          type: 'cron_t72_sweep',
          message: `T-72h confirmation sweep queued for ${String(ev.name ?? 'Event')}`,
          created_at: now.toISOString(),
        });
        summary.shiftPings += 1;
      }
    }

    const dayKey = now.toISOString().slice(0, 10);

    // 2. Missing COI / W-9 compliance chaser inside T-30d
    if (isAutomationEnabled(automations, 'communications', 'vendor_reminder')) {
      const upcoming = await db
        .collection('events')
        .find({ ...tenantScope, date: { $gte: now.toISOString(), $lte: t30d }, pipeline_stage: 'active' })
        .limit(20)
        .toArray();
      for (const ev of upcoming) {
        const evId = String(ev.id ?? ev._id);
        const docs = await db.collection('documents').find({ ...tenantScope, event_id: evId }).toArray();
        const types = new Set(docs.map((d) => String(d.type ?? '').toLowerCase()));
        if (!types.has('coi') || !types.has('w9')) {
          const already = await db.collection('activity_log').findOne({
            agency_id: agencyId,
            event_id: evId,
            type: 'cron_missing_compliance',
            day_key: dayKey,
          });
          if (already) continue;
          summary.complianceAlerts += 1;
          await db.collection('activity_log').insertOne({
            id: crypto.randomUUID(),
            agency_id: agencyId,
            event_id: evId,
            type: 'cron_missing_compliance',
            day_key: dayKey,
            message: `Missing vendor compliance docs for ${String(ev.name ?? 'Event')}`,
            created_at: now.toISOString(),
          });
        }
      }
    }

    // 3. Overdue installment nudges
    if (isAutomationEnabled(automations, 'financials', 'overdue_escalation')) {
      const overdue = await db
        .collection('invoices')
        .find({
          ...tenantScope,
          status: { $in: ['pending', 'partial', 'sent'] },
          due_date: { $lt: now.toISOString() },
        })
        .limit(25)
        .toArray();
      for (const inv of overdue) {
        const invId = String(inv.id ?? inv._id);
        const already = await db.collection('activity_log').findOne({
          agency_id: agencyId,
          invoice_id: invId,
          type: 'cron_overdue_invoice',
          day_key: dayKey,
        });
        if (already) continue;
        summary.overdueNudges += 1;
        await db.collection('activity_log').insertOne({
          id: crypto.randomUUID(),
          agency_id: agencyId,
          event_id: inv.event_id ? String(inv.event_id) : null,
          type: 'cron_overdue_invoice',
          invoice_id: invId,
          day_key: dayKey,
          created_at: now.toISOString(),
        });
      }
    }

    // 4. Venue courtesy hold expiration alerts (within 48h)
    const expiringHolds = await db
      .collection('events')
      .find({
        ...tenantScope,
        pipeline_stage: { $in: ['prospect', 'engaged'] },
        hold_expires_at: { $gte: now.toISOString(), $lte: t48h },
      })
      .limit(20)
      .toArray();
    for (const ev of expiringHolds) {
      const evId = String(ev.id ?? ev._id);
      const already = await db.collection('activity_log').findOne({
        agency_id: agencyId,
        event_id: evId,
        type: 'cron_hold_expiring',
        day_key: dayKey,
      });
      if (already) continue;
      summary.holdAlerts += 1;
      await db.collection('activity_log').insertOne({
        id: crypto.randomUUID(),
        agency_id: agencyId,
        event_id: evId,
        type: 'cron_hold_expiring',
        day_key: dayKey,
        message: `Venue hold expiring within 48h for ${String(ev.name ?? 'Event')}`,
        created_at: now.toISOString(),
      });
    }

    // 5. Post-event T+2d sentiment pulse & T+9m rebooking nudges
    if (isAutomationEnabled(automations, 'events', 'post_event_followup')) {
      const tMinus3d = new Date(nowMs - 3 * 86_400_000).toISOString();
      const tMinus1d = new Date(nowMs - 1 * 86_400_000).toISOString();
      const completedRecent = await db
        .collection('events')
        .find({ ...tenantScope, pipeline_stage: 'completed', date: { $gte: tMinus3d, $lte: tMinus1d } })
        .limit(15)
        .toArray();
      for (const ev of completedRecent) {
        const evId = String(ev.id ?? ev._id);
        const sent = await db.collection('activity_log').findOne({
          agency_id: agencyId,
          event_id: evId,
          type: 'cron_sentiment_pulse',
        });
        if (sent) continue;
        if (canEmail && ev.client_email) {
          await sendEmail({
            to: String(ev.client_email),
            subject: `Thank you from ${String((cfg.voice_config as { agencyName?: string } | undefined)?.agencyName || 'your event team')}!`,
            html: `<p>Hi ${String(ev.client_name || 'there')}, thank you for celebrating ${String(ev.name || 'your event')} with us! How did everything feel?${reviewUrl ? ` If you loved the experience, feel free to share a quick note.` : ''}</p>`,
          }).catch(() => {});
        }
        await db.collection('activity_log').insertOne({
          id: crypto.randomUUID(),
          agency_id: agencyId,
          event_id: evId,
          type: 'cron_sentiment_pulse',
          created_at: now.toISOString(),
        });
        summary.sentimentPulses += 1;
      }

      const tMinus280d = new Date(nowMs - 280 * 86_400_000).toISOString();
      const tMinus260d = new Date(nowMs - 260 * 86_400_000).toISOString();
      const anniversaryEvents = await db
        .collection('events')
        .find({ ...tenantScope, pipeline_stage: 'completed', date: { $gte: tMinus280d, $lte: tMinus260d } })
        .limit(15)
        .toArray();
      for (const ev of anniversaryEvents) {
        const evId = String(ev.id ?? ev._id);
        const already = await db.collection('activity_log').findOne({
          agency_id: agencyId,
          event_id: evId,
          type: 'cron_rebook_t9m',
        });
        if (already) continue;
        await db.collection('activity_log').insertOne({
          id: crypto.randomUUID(),
          agency_id: agencyId,
          event_id: evId,
          type: 'cron_rebook_t9m',
          message: `T+9m rebooking nudge ready for ${String(ev.client_name ?? ev.name ?? 'Client')}`,
          created_at: now.toISOString(),
        });
        summary.rebookingNudges += 1;
      }
    }
  }

  return NextResponse.json({ success: true, summary });
}
