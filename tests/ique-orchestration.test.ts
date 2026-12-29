import test from 'node:test';
import assert from 'node:assert/strict';
import type { Db } from 'mongodb';
import { NextRequest } from 'next/server';
import { getIQueAtlasContext, resolveIQueTenant } from '@/lib/mongodb';
import { buildIQueSystemPrompt } from '@/lib/ique-knowledge';
import {
  resolveChatMode,
  detectEscalations,
  inferLifecyclePhase,
  isCommandCenterContext,
} from '@/lib/ique-orchestration';
import { executeIQueTool, getToolDeclarationsForRole } from '@/lib/ique-tools';
import { buildICSCalendar } from '@/lib/calendarSync';
import { decodePayPalCustomId, encodePayPalCustomId } from '@/lib/paypal';
import { deriveMailchimpLifecycleTags } from '@/lib/mailchimp';
import { POST as chatPOST } from '@/app/api/ai/chat/route';
import { POST as knowledgePOST } from '@/app/api/ai/knowledge/route';
import { resolveTenantContext } from '@/lib/tenant';
import { POST as dbPOST, GET as dbGET } from '@/app/api/db/route';
import { POST as cascadePOST } from '@/app/api/iQue/cascade-delay/route';
import { GET as entitlementsGET } from '@/app/api/entitlements/route';
import { POST as premiumTemplatePOST } from '@/app/api/templates/premium/route';
import { POST as widgetSubmitPOST } from '@/app/api/widget/submit/route';
import { POST as supportPOST } from '@/app/api/support/route';
import { POST as depositCheckoutPOST } from '@/app/api/checkout_sessions/event-deposit/route';
import {
  buildAgencyAgentId,
  buildAgencyAgentsMd,
  validateWorkspaceFilePath,
  verifyTenantEnvironmentOwnership,
} from '@/lib/ique-managed-agent';
import { POST as managedAgentPOST } from '@/app/api/ai/managed-agent/route';
import { GET as managedAgentFilesGET } from '@/app/api/ai/managed-agent/files/route';
import { escapeHtml, isSafeMongoField, resolveAppOrigin, resolveSafeReturnUrl } from '@/lib/security';
import { buildMongoFilter } from '@/lib/mongodb';
import { GET as templatesGET } from '@/app/api/templates/route';
import { POST as staffInvitePOST } from '@/app/api/staff/invite/route';
import { POST as checkoutPOST } from '@/app/api/checkout_sessions/route';
import { POST as devRolePOST } from '@/app/api/onboarding/dev-role/route';
import { completeOnboarding } from '@/app/actions/onboarding';
import { isDemoHost } from '@/lib/demo-data';
import { proxy } from '@/proxy';
import { generateIQueDemoResponse } from '@/lib/ique-demo';
import { GET as portalGET, PATCH as portalPATCH } from '@/app/api/portal/route';
import { GET as floorPlanGET, PUT as floorPlanPUT } from '@/app/api/floor-plan/route';
import { POST as guestsPOST } from '@/app/api/guests/route';
import { parseGuestUploadText } from '@/lib/guest-import';
import { GET as calendarSyncGET, POST as calendarSyncPOST } from '@/app/api/calendar/sync/route';
import { GET as agencySettingsGET, POST as agencySettingsPOST } from '@/app/api/agency-settings/route';

type Doc = Record<string, unknown>;

function matchesFilter(doc: Doc, filter: Doc): boolean {
  if (!filter || Object.keys(filter).length === 0) return true;
  for (const [k, cond] of Object.entries(filter)) {
    if (k === '$and' && Array.isArray(cond)) {
      if (!cond.every((sub) => matchesFilter(doc, sub as Doc))) return false;
      continue;
    }
    if (k === '$or' && Array.isArray(cond)) {
      if (!cond.some((sub) => matchesFilter(doc, sub as Doc))) return false;
      continue;
    }
    const val = doc[k];
    if (cond instanceof RegExp) {
      if (typeof val !== 'string' || !cond.test(val)) return false;
      continue;
    }
    if (cond && typeof cond === 'object' && !Array.isArray(cond)) {
      const ops = cond as Record<string, unknown>;
      if ('$eq' in ops) {
        if (Array.isArray(val)) {
          if (!val.includes(ops.$eq)) return false;
        } else if (val !== ops.$eq) {
          return false;
        }
      }
      if ('$in' in ops && Array.isArray(ops.$in)) {
        const arrVal = Array.isArray(val) ? val : [val];
        if (!arrVal.some((item) => (ops.$in as unknown[]).includes(item))) return false;
      }
      if ('$ne' in ops && val === ops.$ne) return false;
      if ('$exists' in ops) {
        const exists = val !== undefined;
        if (Boolean(ops.$exists) !== exists) return false;
      }
      continue;
    }
    if (val !== cond) return false;
  }
  return true;
}

function projectDoc(doc: Doc, projection?: Doc): Doc {
  if (!projection || Object.keys(projection).length === 0) return { ...doc };
  const keys = Object.keys(projection);
  const isExclusion = keys.every((k) => projection[k] === 0);
  if (isExclusion) {
    const copy: Doc = { ...doc };
    for (const k of keys) delete copy[k];
    return copy;
  }
  const out: Doc = {};
  for (const k of keys) {
    if (projection[k]) out[k] = doc[k];
  }
  return out;
}

function createMemoryDb(seed: Record<string, Doc[]> = {}) {
  const store = new Map<string, Doc[]>(Object.entries(seed).map(([k, v]) => [k, [...v]]));
  const capturedPipelines: Array<{ collection: string; pipeline: Doc[] }> = [];

  const collection = (name: string) => {
    if (!store.has(name)) store.set(name, []);
    const rows = store.get(name)!;
    return {
      find(filter: Doc = {}, opts?: { projection?: Doc }) {
        let matched = rows.filter((r) => matchesFilter(r, filter)).map((r) => projectDoc(r, opts?.projection));
        const cursor = {
          sort() { return cursor; },
          limit(n: number) { matched = matched.slice(0, n); return cursor; },
          async toArray() { return matched; },
        };
        return cursor;
      },
      async findOne(filter: Doc = {}, opts?: { projection?: Doc }) {
        const found = rows.find((r) => matchesFilter(r, filter));
        return found ? projectDoc(found, opts?.projection) : null;
      },
      async countDocuments(filter: Doc = {}) {
        return rows.filter((r) => matchesFilter(r, filter)).length;
      },
      async insertOne(doc: Doc) {
        rows.push({ _id: `id_${rows.length + 1}`, ...doc });
        return { insertedId: `id_${rows.length}` };
      },
      async insertMany(docs: Doc[]) {
        const insertedIds: Record<number, string> = {};
        docs.forEach((doc, idx) => {
          const newId = `id_${rows.length + 1}`;
          rows.push({ _id: newId, ...doc });
          insertedIds[idx] = newId;
        });
        return { insertedCount: docs.length, insertedIds };
      },
      async updateOne(filter: Doc, update: { $set?: Doc; $setOnInsert?: Doc }, opts?: { upsert?: boolean }) {
        const applyDotSet = (base: Doc, patch: Doc): Doc => {
          const out: Doc = { ...base };
          for (const [k, v] of Object.entries(patch)) {
            if (!k.includes('.')) {
              out[k] = v;
            } else {
              const parts = k.split('.');
              let cur: Doc = out;
              for (let p = 0; p < parts.length - 1; p++) {
                const seg = parts[p];
                const next = cur[seg];
                cur[seg] = next && typeof next === 'object' && !Array.isArray(next) ? { ...(next as Doc) } : {};
                cur = cur[seg] as Doc;
              }
              cur[parts[parts.length - 1]] = v;
            }
          }
          return out;
        };
        const idx = rows.findIndex((r) => matchesFilter(r, filter));
        if (idx >= 0) {
          rows[idx] = applyDotSet(rows[idx], update.$set ?? {});
        } else if (opts?.upsert) {
          const seedRow = applyDotSet({ _id: `id_${rows.length + 1}`, ...filter }, update.$setOnInsert ?? {});
          rows.push(applyDotSet(seedRow, update.$set ?? {}));
        }
        return { modifiedCount: idx >= 0 ? 1 : 0 };
      },
      async updateMany(filter: Doc, update: { $set?: Doc }) {
        let count = 0;
        for (let i = 0; i < rows.length; i++) {
          if (matchesFilter(rows[i], filter)) {
            rows[i] = { ...rows[i], ...(update.$set ?? {}) };
            count += 1;
          }
        }
        return { modifiedCount: count };
      },
      async deleteOne(filter: Doc) {
        const idx = rows.findIndex((r) => matchesFilter(r, filter));
        if (idx >= 0) rows.splice(idx, 1);
        return { deletedCount: idx >= 0 ? 1 : 0 };
      },
      aggregate(pipeline: Doc[]) {
        capturedPipelines.push({ collection: name, pipeline });
        const vs = pipeline[0]?.$vectorSearch as { filter?: Doc; limit?: number } | undefined;
        const proj = pipeline[1]?.$project as Doc | undefined;
        const filtered = rows
          .filter((r) => !vs?.filter || matchesFilter(r, vs.filter))
          .slice(0, vs?.limit ?? 10)
          .map((r) => projectDoc(r, proj));
        return { async toArray() { return filtered; } };
      },
    };
  };

  return {
    db: { collection } as unknown as Db,
    store,
    capturedPipelines,
  };
}

test('Tenant A cannot retrieve Tenant B ique_memory or events in getIQueAtlasContext()', async () => {
  const { db, capturedPipelines } = createMemoryDb({
    ique_memory: [
      { agency_id: 'upque_global', user_id: 'sys', event_id: null, role: 'knowledge', role_visibility: ['Mastermind', 'Coordinator'], text: 'Global margin playbook', embedding: [0.1, 0.2], created_at: '2026-01-01' },
      { agency_id: 'agency_A', user_id: 'owner_A', event_id: null, role: 'knowledge', role_visibility: ['Mastermind', 'Coordinator'], text: 'Tenant A luxury ballroom policy', embedding: [0.1, 0.2], created_at: '2026-01-01' },
      { agency_id: 'agency_B', user_id: 'owner_B', event_id: null, role: 'knowledge', role_visibility: ['Mastermind', 'Coordinator'], text: 'Tenant B secret VIP pricing floor $99999', embedding: [0.1, 0.2], created_at: '2026-01-02' },
    ],
    events: [
      { id: 'evt_A', agency_id: 'agency_A', owner_id: 'owner_A', name: 'Alpha Gala', client_name: 'Alice', budget: 50000, pipeline_stage: 'active', date: '2026-09-10' },
      { id: 'evt_B', agency_id: 'agency_B', owner_id: 'owner_B', name: 'Beta TopSecret Gala', client_name: 'Bob', budget: 90000, pipeline_stage: 'day_of', date: '2026-09-11' },
    ],
    tasks: [
      { agency_id: 'agency_B', title: 'Secret Beta Task', status: 'Todo' },
    ],
  });

  const res = await getIQueAtlasContext({
    userId: 'owner_A',
    agencyId: 'agency_A',
    ownerId: 'owner_A',
    mode: 'planner',
    queryText: 'gala',
    queryEmbedding: [0.1, 0.2],
    dbOverride: db,
  });

  assert.ok(res.context.includes('Alpha Gala'));
  assert.ok(res.context.includes('Tenant A luxury ballroom policy'));
  assert.ok(!res.context.includes('Beta TopSecret Gala'), 'Must not leak Tenant B event');
  assert.ok(!res.context.includes('Tenant B secret'), 'Must not leak Tenant B ique_memory');
  assert.ok(!res.context.includes('Secret Beta Task'), 'Must not leak Tenant B task');
  assert.ok(!res.activeStages.includes('day_of'), 'Must not adopt Tenant B event stage');

  // Verify $vectorSearch received mandatory agency_id filter
  assert.equal(capturedPipelines.length, 1);
  const vectorStage = capturedPipelines[0].pipeline[0] as { $vectorSearch?: { filter?: unknown } };
  const vectorFilter = JSON.stringify(vectorStage.$vectorSearch?.filter);
  assert.ok(vectorFilter.includes('agency_A'));
});

test('Vendor and Client roles never receive ledger_items, vendor_splits, or margin fields', async () => {
  const { db } = createMemoryDb({
    events: [
      {
        id: 'evt_1',
        agency_id: 'agency_A',
        owner_id: 'owner_A',
        name: 'Smith Wedding',
        date: '2026-10-15',
        location: 'Grand Estate',
        load_in: '10:00 AM Dock B',
        pipeline_stage: 'active',
        client_name: 'Sarah Smith',
        client_email: 'sarah@example.com',
        client_phone: '555-0199',
        budget: 78500,
      },
    ],
    vendors: [
      {
        id: 'ven_1',
        agency_id: 'agency_A',
        owner_id: 'owner_A',
        name: 'Flora Studio',
        category: 'Florist',
        email: 'florist@example.com',
        contract_status: 'signed',
        event_ids: ['evt_1'],
      },
    ],
    ledger_items: [
      { id: 'led_1', agency_id: 'agency_A', event_id: 'evt_1', category: 'margin', description: 'Internal agency markup 42%', amount: 18500 },
    ],
    vendor_splits: [
      { id: 'sp_1', agency_id: 'agency_A', event_id: 'evt_1', amount: 4200, vendor_name: 'DJ Secret Split' },
    ],
    invoices: [
      { id: 'inv_1', agency_id: 'agency_A', event_id: 'evt_1', invoice_number: 'INV-1001', total_amount: 45000, status: 'partial' },
    ],
    run_of_show_cues: [
      { id: 'cue_1', agency_id: 'agency_A', event_id: 'evt_1', time: '10:00 AM', title: 'Florist Dock Unload' },
    ],
    ique_memory: [
      { agency_id: 'agency_A', user_id: 'owner_A', event_id: 'evt_1', role: 'user', role_visibility: ['Mastermind', 'Coordinator'], text: 'Our internal net margin target is 44% on Smith Wedding', created_at: '2026-05-01' },
      { agency_id: 'agency_A', user_id: 'owner_A', event_id: 'evt_2', role: 'knowledge', role_visibility: ['Client', 'Mastermind', 'Coordinator'], text: 'Other client EVT_2 secret timeline note', created_at: '2026-05-02' },
      { agency_id: 'agency_A', user_id: 'owner_A', event_id: 'evt_1', role: 'knowledge', role_visibility: ['Client', 'Mastermind', 'Coordinator'], text: 'Your Smith Wedding welcome checklist', created_at: '2026-05-03' },
    ],
  });

  const vendorCtx = await getIQueAtlasContext({
    userId: 'vendor_u1',
    userEmail: 'florist@example.com',
    agencyId: 'agency_A',
    ownerId: 'owner_A',
    mode: 'vendor',
    queryText: 'load-in and budget',
    dbOverride: db,
  });

  assert.ok(vendorCtx.context.includes('10:00 AM Dock B'));
  assert.ok(vendorCtx.context.includes('Florist Dock Unload'));
  assert.ok(!vendorCtx.context.includes('78500') && !vendorCtx.context.includes('78,500'), 'Vendor must not see client budget');
  assert.ok(!vendorCtx.context.includes('45000') && !vendorCtx.context.includes('INV-1001'), 'Vendor must not see client invoices');
  assert.ok(!vendorCtx.context.includes('markup') && !vendorCtx.context.includes('Secret Split'), 'Vendor must not see ledger or vendor_splits');
  assert.ok(!vendorCtx.context.includes('555-0199') && !vendorCtx.context.includes('sarah@example.com'), 'Vendor must not see client contact PII');
  assert.ok(!vendorCtx.context.includes('net margin target'), 'Vendor must not see planner-only ique_memory');

  const clientCtx = await getIQueAtlasContext({
    userId: 'client_u1',
    userEmail: 'sarah@example.com',
    agencyId: 'agency_A',
    ownerId: 'owner_A',
    mode: 'client',
    callerRole: 'Client',
    eventId: 'evt_1',
    queryText: 'my invoice',
    dbOverride: db,
  });

  assert.ok(clientCtx.context.includes('Smith Wedding'));
  assert.ok(clientCtx.context.includes('INV-1001'));
  assert.ok(clientCtx.context.includes('Your Smith Wedding welcome checklist'));
  assert.ok(!clientCtx.context.includes('EVT_2 secret timeline note'), 'Client locked to eventId must not see evt_2 memory');
  assert.ok(!clientCtx.context.includes('Internal agency markup'), 'Client must not see ledger_items');
  assert.ok(!clientCtx.context.includes('DJ Secret Split'), 'Client must not see vendor_splits');
  assert.ok(!clientCtx.context.includes('net margin target'), 'Client must not see planner margins');

  // Verify non-planner prompt omits internal margin benchmarks
  const clientPrompt = buildIQueSystemPrompt({
    agencyId: 'agency_A',
    userRole: 'Client',
    mode: 'client',
    atlasContext: clientCtx.context,
    allowedToolNames: getToolDeclarationsForRole('client', 'view_only').map((t) => t.name),
  });
  assert.ok(clientPrompt.includes('You are iQ,'));
  assert.ok(!clientPrompt.includes('Margin Benchmarks'));
});

test('POST /api/ai/chat ignores spoofed role fields in request body and blocks unconfigured dev bypass', async () => {
  const originalBypass = process.env.NEXT_PUBLIC_DEV_BYPASS;
  const originalGemini = process.env.GEMINI_API_KEY;
  const originalFetch = globalThis.fetch;

  try {
    // 1. Ensure bare dev-bypass-token is rejected when NEXT_PUBLIC_DEV_BYPASS !== 'true'
    process.env.NEXT_PUBLIC_DEV_BYPASS = 'false';
    const { db } = createMemoryDb({
      profiles: [{ id: 'vendor_user_1', role: 'Vendor' }],
      vendors: [{ id: 'v1', agency_id: 'agency_A', owner_id: 'owner_A', name: 'SoundCo', email: 'sound@co.com', event_ids: ['e1'] }],
      agencies: [{ id: 'agency_A', owner_id: 'owner_A', name: 'Prime Events' }],
    });
    globalThis.__upqueTestDb = db;

    const unauthReq = new NextRequest('http://localhost/api/ai/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer dev-bypass-token',
      },
      body: JSON.stringify({ message: 'hi', role: 'Mastermind' }),
    });
    const unauthRes = await chatPOST(unauthReq);
    assert.equal(unauthRes.status, 401, 'dev-bypass-token must be rejected when NEXT_PUBLIC_DEV_BYPASS is false');

    // 2. Spoofed role='Mastermind' by an authenticated Vendor resolves to vendor mode + Staff knowledge forbidden (403)
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          $id: 'vendor_user_1',
          email: 'sound@co.com',
          name: 'SoundCo Rep',
          $createdAt: '2026-01-01T00:00:00.000Z',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch;

    const tenant = await resolveIQueTenant({ id: 'vendor_user_1', email: 'sound@co.com' });
    assert.equal(tenant.userRole, 'Vendor');
    assert.equal(
      resolveChatMode({
        userRole: tenant.userRole,
        profileRole: tenant.profileRole,
        isTenantOwner: tenant.isOwner,
        requestedMode: 'planner',
      }),
      'vendor'
    );

    // /api/ai/knowledge must reject a Vendor with 403 even if they try to seed docs
    const kReq = new Request('http://localhost/api/ai/knowledge', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-appwrite-jwt',
      },
      body: JSON.stringify({ action: 'seed-defaults' }),
    });
    const kRes = await knowledgePOST(kReq);
    assert.equal(kRes.status, 403);

    // 3. When Gemini is disabled or stubbed, POST /api/ai/chat succeeds cleanly without trusting client role
    process.env.GEMINI_API_KEY = '';
    const spoofReq = new NextRequest('http://localhost/api/ai/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-appwrite-jwt',
      },
      body: JSON.stringify({
        message: 'Where is load-in?',
        role: 'Mastermind', // spoof attempt!
        mode: 'planner',   // preview escalation attempt!
      }),
    });
    const spoofRes = await chatPOST(spoofReq);
    assert.equal(spoofRes.status, 200);
  } finally {
    process.env.NEXT_PUBLIC_DEV_BYPASS = originalBypass;
    process.env.GEMINI_API_KEY = originalGemini;
    globalThis.fetch = originalFetch;
    globalThis.__upqueTestDb = undefined;
  }
});

test('Orchestration helpers, tool approval gates, PayPal, ICS & Mailchimp tags', async () => {
  const esc = detectEscalations('Can we waive the fee or modify the liability clause? Also ambulance needed!');
  assert.ok(esc.includes('legal_redline') && esc.includes('safety_emergency'));
  assert.equal(inferLifecyclePhase('/dashboard/financials'), 9);
  assert.equal(isCommandCenterContext('/dashboard', ['day_of']), true);

  // External ROS cascade broadcast without plannerApproved returns PENDING_PLANNER_APPROVAL
  const { db } = createMemoryDb();
  const res = await executeIQueTool({
    name: 'trigger_cascade_delay',
    args: { event_id: 'e1', cue_ids: ['c1', 'c2'], delay_minutes: 15, broadcast_external: true },
    ctx: {
      agencyId: 'agency_A',
      ownerId: 'owner_A',
      userId: 'u1',
      userRole: 'Mastermind',
      staffPermission: 'event_editor',
      mode: 'planner',
      plannerApproved: false,
      dbOverride: db,
    },
  });
  assert.equal(res.status, 'PENDING_PLANNER_APPROVAL');

  // PayPal custom_id roundtrip
  const cid = encodePayPalCustomId({ paymentType: 'event_deposit', agencyId: 'ag_1', eventId: 'ev_1' });
  const decoded = decodePayPalCustomId(cid);
  assert.equal(decoded.paymentType, 'event_deposit');
  assert.equal(decoded.agencyId, 'ag_1');
  assert.equal(decoded.eventId, 'ev_1');

  // ICS calendar feed formatting
  const ics = buildICSCalendar({
    calendarName: 'Apex Events',
    events: [{ id: 'e1', name: 'Summit, Live', date: '2026-10-15T18:00:00Z', location: 'Chicago, IL' }],
  });
  assert.ok(ics.includes('BEGIN:VCALENDAR') && ics.includes('SUMMARY:Summit\\, Live'));

  // Mailchimp lifecycle tags
  const tags = deriveMailchimpLifecycleTags({ stage: 'completed', promoter_review: true });
  assert.ok(tags.includes('completed') && tags.includes('promoter_review'));

  // Zod tool validation rejects malformed inputs before execution
  const badToolRes = await executeIQueTool({
    name: 'upsert_booking_lead',
    args: { first_name: 'Sam', email: 'not-an-email', event_type: 'wedding' },
    ctx: {
      agencyId: 'agency_A',
      ownerId: 'owner_A',
      userId: 'u1',
      userRole: 'Mastermind',
      staffPermission: 'event_editor',
      mode: 'planner',
      dbOverride: db,
    },
  });
  assert.equal(badToolRes.ok, false);
  assert.match(String(badToolRes.error), /Invalid tool arguments/);
});

test('Audited /api/db, /api/entitlements, and /api/iQue/cascade-delay block cross-tenant & bare dev tokens', async () => {
  const originalBypass = process.env.NEXT_PUBLIC_DEV_BYPASS;
  const originalFetch = globalThis.fetch;

  try {
    process.env.NEXT_PUBLIC_DEV_BYPASS = 'false';
    const { db } = createMemoryDb({
      profiles: [{ id: 'vendor_user_1', role: 'Vendor' }],
      vendors: [{ id: 'v1', agency_id: 'agency_A', owner_id: 'owner_A', email: 'sound@co.com', event_ids: ['e1'] }],
      agencies: [{ id: 'agency_A', owner_id: 'owner_A', name: 'Prime Events' }],
    });
    globalThis.__upqueTestDb = db;

    const entRes = await entitlementsGET(
      new Request('http://localhost/api/entitlements', {
        headers: { Authorization: 'Bearer dev-bypass-token' },
      })
    );
    assert.equal(entRes.status, 401);

    const casTokenRes = await cascadePOST(
      new Request('http://localhost/api/iQue/cascade-delay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer dev-bypass-token' },
        body: JSON.stringify({ cueIds: ['c1'], delayMinutes: 15 }),
      })
    );
    assert.equal(casTokenRes.status, 401);

    // Authenticated Vendor cannot query planner-only ledger_items via /api/db
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          $id: 'vendor_user_1',
          email: 'sound@co.com',
          name: 'SoundCo',
          $createdAt: '2026-01-01T00:00:00.000Z',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch;

    const dbRes = await dbPOST(
      new Request('http://localhost/api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-appwrite-jwt' },
        body: JSON.stringify({ collection: 'ledger_items', operation: 'select', filters: [] }),
      })
    );
    assert.equal(dbRes.status, 403);

    // GET /api/db requires Mastermind auth (401 unauthenticated, 403 Vendor)
    const dbGetUnauth = await dbGET(new Request('http://localhost/api/db'));
    assert.equal(dbGetUnauth.status, 401);
    const dbGetVendor = await dbGET(
      new Request('http://localhost/api/db', {
        headers: { Authorization: 'Bearer valid-appwrite-jwt' },
      })
    );
    assert.equal(dbGetVendor.status, 403);

    // POST /api/templates/premium rejects unauthenticated requests with 401
    const premUnauth = await premiumTemplatePOST(
      new Request('http://localhost/api/templates/premium', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ templateId: 't1', businessName: 'Acme' }),
      })
    );
    assert.equal(premUnauth.status, 401);

    // POST /api/widget/submit rejects invalid / unknown agency_id with 400 (no placeholder orphan insert)
    const widgetBad = await widgetSubmitPOST(
      new Request('http://localhost/api/widget/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agency_id: 'your-agency-id', first_name: 'Sam', email: 'sam@example.com' }),
      })
    );
    assert.equal(widgetBad.status, 400);
  } finally {
    process.env.NEXT_PUBLIC_DEV_BYPASS = originalBypass;
    globalThis.fetch = originalFetch;
    globalThis.__upqueTestDb = undefined;
  }
});

test('IDOR protection on support_messages, cascade-delay, event-deposit & A1 team resolveTenantContext', async () => {
  const originalBypass = process.env.NEXT_PUBLIC_DEV_BYPASS;
  const originalFetch = globalThis.fetch;

  try {
    process.env.NEXT_PUBLIC_DEV_BYPASS = 'false';
    const { db } = createMemoryDb({
      agencies: [{ id: 'agency_A', owner_id: 'owner_A', name: 'Alpha Events' }],
      staff: [{ id: 's_1', user_id: 'coord_A', agency_id: 'agency_A', owner_id: 'owner_A', role: 'Coordinator', permission: 'event_editor' }],
      events: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          agency_id: 'agency_B',
          owner_id: 'owner_B',
          name: 'Beta Gala',
          deposit_amount: 5000,
          client_email: 'vip@beta.com',
        },
      ],
      support_tickets: [
        { id: '22222222-2222-4222-8222-222222222222', owner_id: 'owner_B', subject: 'Other Agency Ticket' },
      ],
    });
    globalThis.__upqueTestDb = db;

    // Authenticated as Coordinator in agency_A
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          $id: 'coord_A',
          email: 'coord@alpha.com',
          name: 'Coord A',
          $createdAt: '2026-01-01T00:00:00.000Z',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch;

    const ctx = await resolveTenantContext(
      new Request('http://localhost/api/events', {
        headers: { Authorization: 'Bearer coord-jwt' },
      })
    );
    assert.ok(ctx);
    assert.equal(ctx.agencyId, 'agency_A');
    assert.equal(ctx.ownerId, 'owner_A');
    assert.equal(ctx.role, 'Coordinator');

    // Coordinator in agency_A cannot inject a message into owner_B support ticket
    const supportRes = await supportPOST(
      new Request('http://localhost/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer coord-jwt' },
        body: JSON.stringify({
          ticket_id: '22222222-2222-4222-8222-222222222222',
          content: 'Injected cross-tenant message',
        }),
      })
    );
    assert.equal(supportRes.status, 403);

    // Coordinator in agency_A cannot cascade delay on agency_B event
    const cascadeRes = await cascadePOST(
      new Request('http://localhost/api/iQue/cascade-delay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer coord-jwt' },
        body: JSON.stringify({
          cueIds: ['cue_1'],
          delayMinutes: 15,
          eventId: '11111111-1111-4111-8111-111111111111',
        }),
      })
    );
    assert.equal(cascadeRes.status, 403);

    // Coordinator in agency_A cannot initiate deposit checkout for agency_B event (even with $1.00 spoofed)
    const depositRes = await depositCheckoutPOST(
      new Request('http://localhost/api/checkout_sessions/event-deposit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer coord-jwt' },
        body: JSON.stringify({
          eventId: '11111111-1111-4111-8111-111111111111',
          depositAmount: 100,
        }),
      })
    );
    assert.equal(depositRes.status, 403);
  } finally {
    process.env.NEXT_PUBLIC_DEV_BYPASS = originalBypass;
    globalThis.fetch = originalFetch;
    globalThis.__upqueTestDb = undefined;
  }
});

test('Managed Agent workspace guards paths, isolates tenant environments, and gates roles', async () => {
  assert.equal(validateWorkspaceFilePath('run-of-show.pdf'), 'workspace/run-of-show.pdf');
  assert.equal(validateWorkspaceFilePath('workspace/charts/budget.png'), 'workspace/charts/budget.png');
  assert.equal(
    validateWorkspaceFilePath('workspace', { allowRootDirectory: true }),
    'workspace'
  );
  assert.throws(() => validateWorkspaceFilePath('../secrets.env'));
  assert.throws(() => validateWorkspaceFilePath('/etc/passwd'));
  assert.throws(() => validateWorkspaceFilePath('workspace\0/bad.txt'));

  const agentId = buildAgencyAgentId('agency_alpha');
  assert.match(agentId, /^upque-iq-[a-f0-9]{16}$/);

  const agentsMd = buildAgencyAgentsMd({
    agencyName: 'Alpha Events',
    role: 'Mastermind',
    knowledgePack: {
      min_budget: 15000,
      service_regions: ['Austin, TX'],
      specialties: ['Luxury Weddings'],
      payment_terms_summary: '30% deposit',
      cancellation_summary: 'Non-refundable retainer',
      reply_sla: '4 business hours',
    },
  });
  assert.match(agentsMd, /Alpha Events/);
  assert.match(agentsMd, /\$15,000/);

  const { db } = createMemoryDb({
    agencies: [
      { id: 'agency_A', owner_id: 'owner_A', name: 'Agency A' },
      { id: 'agency_B', owner_id: 'owner_B', name: 'Agency B' },
    ],
    vendors: [{ id: 'v_B', email: 'vendor@beta.com', agency_id: 'agency_B', owner_id: 'owner_B' }],
    ique_environments: [
      { id: 'env_A', environment_id: 'env_A', agency_id: 'agency_A', owner_id: 'owner_A', user_id: 'owner_A' },
      { id: 'env_B', environment_id: 'env_B', agency_id: 'agency_B', owner_id: 'owner_B', user_id: 'owner_B' },
    ],
  });

  assert.equal(await verifyTenantEnvironmentOwnership('env_A', 'agency_A', null, db as unknown as Db), true);
  assert.equal(await verifyTenantEnvironmentOwnership('env_B', 'agency_A', null, db as unknown as Db), false);

  const originalFetch = globalThis.fetch;
  const originalBypass = process.env.NEXT_PUBLIC_DEV_BYPASS;
  globalThis.__upqueTestDb = db as unknown as Db;
  process.env.NEXT_PUBLIC_DEV_BYPASS = 'false';

  try {
    // 1. Unauthenticated POST is rejected
    const unauthRes = await managedAgentPOST(
      new NextRequest('http://localhost/api/ai/managed-agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Build ROS PDF' }),
      })
    );
    assert.equal(unauthRes.status, 401);

    // 2. Owner A cannot resume Agency B's environment_id
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ $id: 'owner_A', email: 'owner@alpha.com' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const crossEnvRes = await managedAgentPOST(
      new NextRequest('http://localhost/api/ai/managed-agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner-a-jwt' },
        body: JSON.stringify({ message: 'List files', environmentId: 'env_B' }),
      })
    );
    assert.equal(crossEnvRes.status, 403);

    const crossFilesRes = await managedAgentFilesGET(
      new NextRequest('http://localhost/api/ai/managed-agent/files?environmentId=env_B', {
        headers: { Authorization: 'Bearer owner-a-jwt' },
      })
    );
    assert.equal(crossFilesRes.status, 403);

    // 3. External Vendor role cannot launch Managed Workspace even for its own agency
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ $id: 'user_vendor', email: 'vendor@beta.com' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const vendorRes = await managedAgentPOST(
      new NextRequest('http://localhost/api/ai/managed-agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer vendor-jwt' },
        body: JSON.stringify({ message: 'Run python' }),
      })
    );
    assert.equal(vendorRes.status, 403);
  } finally {
    process.env.NEXT_PUBLIC_DEV_BYPASS = originalBypass;
    globalThis.fetch = originalFetch;
    globalThis.__upqueTestDb = undefined;
  }
});

test('Security helpers & Batch 1 route hardening prevent injection, open redirects, and tenant leaks', async () => {
  assert.equal(
    escapeHtml('<script>alert("x&\'y")</script>'),
    '&lt;script&gt;alert(&quot;x&amp;&#39;y&quot;)&lt;/script&gt;'
  );

  assert.equal(isSafeMongoField('agency_id'), true);
  assert.equal(isSafeMongoField('meta.source'), true);
  assert.equal(isSafeMongoField('$where'), false);
  assert.equal(isSafeMongoField('a.__proto__.polluted'), false);
  assert.equal(isSafeMongoField('constructor.prototype'), false);

  assert.equal(
    resolveSafeReturnUrl('https://evil.com/phish', 'https://upque.app/fallback', 'https://upque.app'),
    'https://upque.app/fallback'
  );
  assert.equal(
    resolveSafeReturnUrl('//evil.com/phish', 'https://upque.app/fallback', 'https://upque.app'),
    'https://upque.app/fallback'
  );
  assert.equal(
    resolveSafeReturnUrl('/dashboard/events/evt_1', 'https://upque.app/fallback', 'https://upque.app'),
    'https://upque.app/dashboard/events/evt_1'
  );

  assert.throws(() => buildMongoFilter([{ field: '$where', op: 'eq', value: '1==1' }]));
  const compoundFilter = buildMongoFilter([
    {
      field: '$or',
      op: 'or',
      value: [
        { field: 'owner_id', op: 'eq', value: 'owner_A' },
        { field: 'is_public', op: 'eq', value: true },
      ],
    },
    { field: 'deleted_at', op: 'is', value: null },
  ]);
  assert.deepEqual(compoundFilter, {
    $and: [
      { $or: [{ owner_id: 'owner_A' }, { is_public: true }] },
      { deleted_at: { $in: [null] } },
    ],
  });

  const { db } = createMemoryDb({
    agencies: [
      {
        id: 'agency_sp1',
        owner_id: 'owner_sp1',
        name: 'Solo Studio',
        subscription_tier: 'SP1',
        subscription_status: 'active',
      },
      {
        id: 'agency_A',
        owner_id: 'owner_A',
        name: 'Alpha Events',
        subscription_tier: 'A1',
        subscription_status: 'active',
      },
    ],
    templates: [
      { id: 'tpl_a', owner_id: 'owner_A', agency_id: 'agency_A', is_public: false, usage_count: 10 },
      { id: 'tpl_b', owner_id: 'owner_B', agency_id: 'agency_B', is_public: false, usage_count: 20 },
      { id: 'tpl_pub', owner_id: 'owner_B', agency_id: 'agency_B', is_public: true, usage_count: 5 },
    ],
  });

  const originalFetch = globalThis.fetch;
  const originalBypass = process.env.NEXT_PUBLIC_DEV_BYPASS;
  globalThis.__upqueTestDb = db as unknown as Db;
  process.env.NEXT_PUBLIC_DEV_BYPASS = 'false';

  try {
    // 1. GET /api/templates requires auth
    const unauthTpl = await templatesGET(new NextRequest('http://localhost/api/templates'));
    assert.equal(unauthTpl.status, 401);

    // 2. GET /api/templates returns only own/agency/public templates (never another agency's private template)
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ $id: 'owner_A', email: 'owner@alpha.com' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const scopedTplRes = await templatesGET(
      new NextRequest('http://localhost/api/templates', {
        headers: { Authorization: 'Bearer owner-a-jwt' },
      })
    );
    assert.equal(scopedTplRes.status, 200);
    const scopedTplBody = (await scopedTplRes.json()) as { templates: Array<{ id: string }> };
    const returnedIds = new Set(scopedTplBody.templates.map((t) => t.id));
    assert.equal(returnedIds.has('tpl_a'), true);
    assert.equal(returnedIds.has('tpl_pub'), true);
    assert.equal(returnedIds.has('tpl_b'), false);

    // 3. POST /api/staff/invite blocks SP1 tier with 402 Payment Required
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ $id: 'owner_sp1', email: 'solo@studio.com' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const inviteRes = await staffInvitePOST(
      new NextRequest('http://localhost/api/staff/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer sp1-jwt' },
        body: JSON.stringify({ email: 'helper@studio.com', role: 'Coordinator' }),
      })
    );
    assert.equal(inviteRes.status, 402);
  } finally {
    process.env.NEXT_PUBLIC_DEV_BYPASS = originalBypass;
    globalThis.fetch = originalFetch;
    globalThis.__upqueTestDb = undefined;
  }
});

test('resolveAppOrigin strips retired zyntune.site env URLs and checkout auto-provisions starter workspace before info entry', async () => {
  const originalAppUrl = process.env.NEXT_PUBLIC_APP_URL;
  const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const originalNodeEnv = process.env.NODE_ENV;
  const originalStripeKey = process.env.STRIPE_SECRET_KEY;
  const originalBypass = process.env.NEXT_PUBLIC_DEV_BYPASS;
  const originalFetch = globalThis.fetch;

  try {
    process.env.NEXT_PUBLIC_APP_URL = 'https://zyntune.site';
    delete process.env.NEXT_PUBLIC_SITE_URL;

    assert.equal(resolveAppOrigin(), 'https://upque.app');
    assert.equal(
      resolveAppOrigin(new NextRequest('https://user.upque.app/api/checkout_sessions')),
      'https://upque.app'
    );
    assert.equal(
      resolveAppOrigin(new NextRequest('http://localhost:3000/api/checkout_sessions')),
      'http://localhost:3000'
    );
    assert.equal(
      resolveSafeReturnUrl('https://zyntune.site/onboarding/success', 'https://upque.app/onboarding/success'),
      'https://upque.app/onboarding/success'
    );

    const { db } = createMemoryDb({
      agencies: [],
      profiles: [],
    });
    globalThis.__upqueTestDb = db as unknown as Db;
    process.env.NEXT_PUBLIC_DEV_BYPASS = 'false';
    delete process.env.STRIPE_SECRET_KEY;

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ $id: 'new_user_1', email: 'newplanner@example.com' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const checkoutRes = await checkoutPOST(
      new NextRequest('https://upque.app/api/checkout_sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer new-user-jwt' },
        body: JSON.stringify({ plan: 'sp1', interval: 'monthly', workspaceType: 'solo_planner' }),
      })
    );
    assert.equal(checkoutRes.status, 200);
    const checkoutBody = (await checkoutRes.json()) as { url: string };
    assert.equal(checkoutBody.url.includes('zyntune.site'), false);
    assert.equal(checkoutBody.url.startsWith('https://upque.app/onboarding/success'), true);

    const createdAgency = await db.collection('agencies').findOne({ owner_id: 'new_user_1' });
    assert.equal(Boolean(createdAgency), true);
    assert.equal(createdAgency?.workspace_type, 'solo_planner');
  } finally {
    if (originalAppUrl === undefined) delete process.env.NEXT_PUBLIC_APP_URL;
    else process.env.NEXT_PUBLIC_APP_URL = originalAppUrl;
    if (originalSiteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
    if (originalStripeKey === undefined) delete process.env.STRIPE_SECRET_KEY;
    else process.env.STRIPE_SECRET_KEY = originalStripeKey;
    void originalNodeEnv;
    process.env.NEXT_PUBLIC_DEV_BYPASS = originalBypass;
    globalThis.fetch = originalFetch;
    globalThis.__upqueTestDb = undefined;
  }
});

test('Multi-use developer invite code UQ-DEV-8472-HUB allows multiple users to join dev sandbox and switch profile roles', async () => {
  const { db } = createMemoryDb({
    agencies: [
      { id: 'agency_cust', owner_id: 'cust_owner_1', name: 'Real Customer Agency', subscription_tier: 'A1', subscription_status: 'active' },
    ],
    profiles: [
      { id: 'cust_user_1', email: 'cust@example.com', role: 'Mastermind', agency_id: 'agency_cust' },
    ],
    staff: [],
    events: [],
  });

  const originalFetch = globalThis.fetch;
  const originalBypass = process.env.NEXT_PUBLIC_DEV_BYPASS;
  globalThis.__upqueTestDb = db as unknown as Db;
  process.env.NEXT_PUBLIC_DEV_BYPASS = 'false';

  try {
    // 1. First developer redeems UQ-DEV-8472-HUB as Mastermind
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ $id: 'dev_u1', email: 'ian@upque.app' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const join1 = await completeOnboarding('staff', 'jwt-dev-1', 'Mastermind', 'UQ-DEV-8472-HUB');
    assert.equal(join1.success, true);
    assert.equal(join1.isDevSandbox, true);
    assert.equal(join1.agencyId, 'dev-sandbox-upque');
    assert.equal(join1.role, 'Mastermind');

    // 2. Second developer (or same code reused) redeems UQ-DEV-8472-HUB as DJ
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ $id: 'dev_u2', email: 'agent@upque.app' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const join2 = await completeOnboarding('staff', 'jwt-dev-2', 'DJ', 'uq-dev-8472-hub');
    assert.equal(join2.success, true);
    assert.equal(join2.isDevSandbox, true);
    assert.equal(join2.agencyId, 'dev-sandbox-upque');
    assert.equal(join2.role, 'DJ');

    // 3. Sandbox member can switch profile views via /api/onboarding/dev-role and resolveIQueTenant respects it
    const switchRes = await devRolePOST(
      new NextRequest('https://upque.app/api/onboarding/dev-role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer jwt-dev-2' },
        body: JSON.stringify({ role: 'Client' }),
      })
    );
    assert.equal(switchRes.status, 200);
    const tenantAfter = await resolveIQueTenant({ id: 'dev_u2', email: 'agent@upque.app' }, null, db as unknown as Db);
    assert.equal(tenantAfter.agencyId, 'dev-sandbox-upque');
    assert.equal(tenantAfter.userRole, 'Client');

    // 4. Non-sandbox customer account cannot use /api/onboarding/dev-role (403 Forbidden)
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ $id: 'cust_user_1', email: 'cust@example.com' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const blockedSwitch = await devRolePOST(
      new NextRequest('https://upque.app/api/onboarding/dev-role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer cust-jwt' },
        body: JSON.stringify({ role: 'Coordinator' }),
      })
    );
    assert.equal(blockedSwitch.status, 403);
  } finally {
    process.env.NEXT_PUBLIC_DEV_BYPASS = originalBypass;
    globalThis.fetch = originalFetch;
    globalThis.__upqueTestDb = undefined;
  }
});

test('iQ Workspace artifact tools create downloadable PDF, Word, PowerPoint, Chart SVG, Flyer, and Printable ROS with tenant isolation', async () => {
  const { db } = createMemoryDb({
    agencies: [
      { id: 'ag_alpha', owner_id: 'own_alpha', name: 'Alpha Events Co', subscription_tier: 'A1', subscription_status: 'active' },
      { id: 'ag_beta', owner_id: 'own_beta', name: 'Beta Events Co', subscription_tier: 'A1', subscription_status: 'active' },
    ],
    profiles: [
      { id: 'own_alpha', email: 'alpha@events.co', role: 'Mastermind', agency_id: 'ag_alpha' },
      { id: 'own_beta', email: 'beta@events.co', role: 'Mastermind', agency_id: 'ag_beta' },
    ],
    events: [
      {
        id: 'evt_alpha_1',
        agency_id: 'ag_alpha',
        owner_id: 'own_alpha',
        name: 'Horizon Gala 2026',
        date: '2026-11-12',
        time: '6:00 PM',
        location: 'Grand Glass Pavilion',
        client_name: 'Aria Chen',
        guest_count: 220,
        pipeline_stage: 'active',
      },
    ],
    run_of_show_cues: [
      {
        id: 'cue_1',
        event_id: 'evt_alpha_1',
        agency_id: 'ag_alpha',
        owner_id: 'own_alpha',
        start_time: '17:00',
        duration_minutes: 60,
        title: 'AV & Stage Doors Open',
        assignee: 'Lead Producer',
        notes: 'Check wireless mics',
      },
    ],
  });

  const originalFetch = globalThis.fetch;
  const originalBypass = process.env.NEXT_PUBLIC_DEV_BYPASS;
  const originalGemini = process.env.GEMINI_API_KEY;
  globalThis.__upqueTestDb = db as unknown as Db;
  process.env.NEXT_PUBLIC_DEV_BYPASS = 'false';
  delete process.env.GEMINI_API_KEY;

  const envId = 'env_iq_test_alpha';
  const plannerCtx = {
    agencyId: 'ag_alpha',
    ownerId: 'own_alpha',
    userId: 'own_alpha',
    userRole: 'Mastermind' as const,
    staffPermission: 'event_editor' as const,
    mode: 'planner' as const,
    environmentId: envId,
    agencyName: 'Alpha Events Co',
    dbOverride: db,
  };

  try {
    // 1. Adobe PDF creation
    const pdfRes = await executeIQueTool({
      name: 'create_pdf_document',
      args: {
        title: 'Horizon Gala ROS Packet',
        subtitle: 'Production Guide',
        event_id: 'evt_alpha_1',
        sections: [{ heading: 'Overview', body: 'All vendors check in at Dock B.' }],
      },
      ctx: plannerCtx,
    });
    assert.equal(pdfRes.ok, true);
    const pdfArtifact = pdfRes.artifact as { path: string; mimeType: string };
    assert.equal(pdfArtifact.mimeType, 'application/pdf');
    assert.ok(pdfArtifact.path.endsWith('.pdf'));

    // 2. Word Processor (.docx) creation
    const docxRes = await executeIQueTool({
      name: 'create_word_document',
      args: {
        title: 'Client Service Agreement',
        sections: [{ heading: 'Scope', bullets: ['Full planning', 'Day-of coordination'] }],
      },
      ctx: plannerCtx,
    });
    assert.equal(docxRes.ok, true);
    assert.ok((docxRes.artifact as { path: string }).path.endsWith('.docx'));

    // 3. PowerPoint (.pptx) slides creation
    const pptxRes = await executeIQueTool({
      name: 'create_powerpoint_deck',
      args: {
        title: 'Gala Creative Pitch',
        slides: [
          { title: 'Theme & Palette', bullets: ['Midnight indigo', 'Brushed brass'] },
          { title: 'Timeline Highlights', bullets: ['5:30 PM VIP Doors', '7:00 PM Keynote'] },
        ],
      },
      ctx: plannerCtx,
    });
    assert.equal(pptxRes.ok, true);
    assert.ok((pptxRes.artifact as { path: string }).path.endsWith('.pptx'));

    // 4. Chart & Graph SVG creation
    const chartRes = await executeIQueTool({
      name: 'create_chart_graph',
      args: {
        title: 'Budget Allocation',
        chart_type: 'bar',
        data: [
          { label: 'Venue', value: 22000 },
          { label: 'Catering', value: 18500 },
        ],
      },
      ctx: plannerCtx,
    });
    assert.equal(chartRes.ok, true);
    const chartArtifact = chartRes.artifact as { path: string };
    assert.ok(chartArtifact.path.endsWith('.svg'));

    // 5. Event Flyer (.html) creation with XSS escaping
    const flyerRes = await executeIQueTool({
      name: 'create_event_flyer',
      args: {
        event_id: 'evt_alpha_1',
        title: 'Horizon Gala <VIP>',
        highlights: ['Live Jazz Quartet', '3-Course Tasting'],
        theme: 'midnight_gold',
      },
      ctx: plannerCtx,
    });
    assert.equal(flyerRes.ok, true);
    const flyerArtifact = flyerRes.artifact as { path: string };
    assert.ok(flyerArtifact.path.endsWith('.html'));

    // 6. Printable ROS sheet auto-hydrated from Mongo event + cues
    const printRes = await executeIQueTool({
      name: 'create_printable_page',
      args: {
        title: 'Master Run of Show',
        document_type: 'ros',
        event_id: 'evt_alpha_1',
      },
      ctx: plannerCtx,
    });
    assert.equal(printRes.ok, true);
    const printArtifact = printRes.artifact as { path: string };

    // 7. Authorization: Client and Vendor roles cannot invoke artifact creation tools
    const clientAttempt = await executeIQueTool({
      name: 'create_pdf_document',
      args: { title: 'Unauthorized', sections: [{ body: 'Nope' }] },
      ctx: {
        ...plannerCtx,
        userRole: 'Client',
        staffPermission: 'view_only',
        mode: 'client',
      },
    });
    assert.equal(clientAttempt.ok, false);
    assert.match(String(clientAttempt.error), /not authorized/);

    // 8. Files endpoint serves valid binary headers for Alpha even without GEMINI_API_KEY
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ $id: 'own_alpha', email: 'alpha@events.co' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const listRes = await managedAgentFilesGET(
      new NextRequest(`https://upque.app/api/ai/managed-agent/files?environmentId=${envId}`, {
        headers: { Authorization: 'Bearer alpha-jwt' },
      })
    );
    assert.equal(listRes.status, 200);
    const listBody = (await listRes.json()) as { files: Array<{ path: string }> };
    assert.equal(listBody.files.length, 6);

    const pdfDownload = await managedAgentFilesGET(
      new NextRequest(
        `https://upque.app/api/ai/managed-agent/files?environmentId=${envId}&path=${encodeURIComponent(pdfArtifact.path)}&download=1`,
        { headers: { Authorization: 'Bearer alpha-jwt' } }
      )
    );
    assert.equal(pdfDownload.status, 200);
    const pdfText = new TextDecoder().decode(await pdfDownload.arrayBuffer());
    assert.ok(pdfText.startsWith('%PDF-1.4'));

    const docxDownload = await managedAgentFilesGET(
      new NextRequest(
        `https://upque.app/api/ai/managed-agent/files?environmentId=${envId}&path=${encodeURIComponent((docxRes.artifact as { path: string }).path)}&download=1`,
        { headers: { Authorization: 'Bearer alpha-jwt' } }
      )
    );
    assert.equal(docxDownload.status, 200);
    const docxBytes = new Uint8Array(await docxDownload.arrayBuffer());
    assert.equal(docxBytes[0], 0x50); // 'P'
    assert.equal(docxBytes[1], 0x4b); // 'K'

    const printDownload = await managedAgentFilesGET(
      new NextRequest(
        `https://upque.app/api/ai/managed-agent/files?environmentId=${envId}&path=${encodeURIComponent(printArtifact.path)}&download=1`,
        { headers: { Authorization: 'Bearer alpha-jwt' } }
      )
    );
    const printHtml = await printDownload.text();
    assert.ok(printHtml.includes('Horizon Gala 2026'));
    assert.ok(printHtml.includes('AV &amp; Stage Doors Open'));

    // 9. Cross-tenant isolation: Agency Beta receives 403 on Alpha's files
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ $id: 'own_beta', email: 'beta@events.co' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const betaForbidden = await managedAgentFilesGET(
      new NextRequest(`https://upque.app/api/ai/managed-agent/files?environmentId=${envId}`, {
        headers: { Authorization: 'Bearer beta-jwt' },
      })
    );
    assert.equal(betaForbidden.status, 403);

    // 10. POST /api/ai/managed-agent responds cleanly with SSE stream (even when Gemini key absent)
    const wsRes = await managedAgentPOST(
      new NextRequest('https://upque.app/api/ai/managed-agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer beta-jwt' },
        body: JSON.stringify({ message: 'Create a PDF budget summary' }),
      })
    );
    assert.equal(wsRes.status, 200);
    assert.match(wsRes.headers.get('content-type') ?? '', /text\/event-stream/);
  } finally {
    if (originalGemini === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalGemini;
    process.env.NEXT_PUBLIC_DEV_BYPASS = originalBypass;
    globalThis.fetch = originalFetch;
    globalThis.__upqueTestDb = undefined;
  }
});

test('upque.dev routes directly to developer demo dashboard without open-redirect or spoofed host bypass', async () => {
  assert.equal(isDemoHost('upque.dev'), true);
  assert.equal(isDemoHost('www.upque.dev'), true);
  assert.equal(isDemoHost('upque.dev:3000'), true);
  assert.equal(isDemoHost('upque.app'), false);
  assert.equal(isDemoHost('evil-upque.dev'), false);
  assert.equal(isDemoHost('upque.dev.attacker.com'), false);

  assert.equal(
    resolveAppOrigin(new NextRequest('https://upque.dev/events')),
    'https://upque.dev'
  );
  assert.equal(
    resolveSafeReturnUrl('https://upque.dev/events', 'https://upque.app'),
    'https://upque.dev/events'
  );

  // Proxy rewrites upque.dev/ -> /dashboard
  const rootRes = await proxy(
    new NextRequest('https://upque.dev/', { headers: { host: 'upque.dev' } })
  );
  assert.equal(rootRes.headers.get('x-upque-demo-host'), '1');
  assert.match(rootRes.headers.get('x-middleware-rewrite') ?? '', /\/dashboard$/);

  // Proxy rewrites upque.dev/events -> /dashboard/events
  const subRes = await proxy(
    new NextRequest('https://upque.dev/events', { headers: { host: 'upque.dev' } })
  );
  assert.match(subRes.headers.get('x-middleware-rewrite') ?? '', /\/dashboard\/events$/);

  // Proxy leaves /dashboard/vendors and /api/events untouched on upque.dev
  const dashRes = await proxy(
    new NextRequest('https://upque.dev/dashboard/vendors', { headers: { host: 'upque.dev' } })
  );
  assert.equal(dashRes.headers.get('x-upque-demo-host'), '1');
  assert.equal(dashRes.headers.get('x-middleware-rewrite'), null);

  const apiRes = await proxy(
    new NextRequest('https://upque.dev/api/events', { headers: { host: 'upque.dev' } })
  );
  assert.equal(apiRes.headers.get('x-middleware-rewrite'), null);
});

test('iQ Demo Mode locks tools and limits responses to explaining paid capabilities', async () => {
  // 1. Server-side tool declaration list is strictly empty in demo mode
  assert.deepEqual(getToolDeclarationsForRole('demo', 'event_editor'), []);

  // 2. Direct tool execution is blocked in demo mode
  const blockedExec = await executeIQueTool({
    name: 'create_pdf_document',
    args: { title: 'Test PDF', sections: [{ body: 'Nope' }] },
    ctx: {
      agencyId: 'dev-sandbox-upque',
      ownerId: 'dev_owner',
      userId: 'dev_user',
      userRole: 'Mastermind',
      staffPermission: 'event_editor',
      mode: 'demo',
    },
  });
  assert.equal(blockedExec.ok, false);
  assert.match(String(blockedExec.error), /not authorized/);

  // 3. Capability guide explains real paid features without executing tools
  const pdfGuide = generateIQueDemoResponse({
    message: 'Create a PowerPoint deck and Adobe PDF',
    role: 'Mastermind',
    engineMode: 'workspace',
  });
  assert.match(pdfGuide, /Demo Mode/i);
  assert.match(pdfGuide, /upque\.app\/onboarding/);
  assert.match(pdfGuide, /Adobe PDF/);

  // 4. Backend /api/ai/chat & /api/ai/managed-agent force Demo Mode when called on upque.dev
  const { db } = createMemoryDb({
    agencies: [{ id: 'ag_1', owner_id: 'own_1', name: 'Live Studio', subscription_tier: 'A1', subscription_status: 'active' }],
    profiles: [{ id: 'own_1', email: 'own@events.co', role: 'Mastermind', agency_id: 'ag_1' }],
  });
  const originalFetch = globalThis.fetch;
  const originalBypass = process.env.NEXT_PUBLIC_DEV_BYPASS;
  const originalGemini = process.env.GEMINI_API_KEY;
  globalThis.__upqueTestDb = db as unknown as Db;
  process.env.NEXT_PUBLIC_DEV_BYPASS = 'false';
  process.env.GEMINI_API_KEY = 'dummy-key';

  try {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ $id: 'own_1', email: 'own@events.co' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const chatDemoRes = await chatPOST(
      new NextRequest('https://upque.dev/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          host: 'upque.dev',
          Authorization: 'Bearer dev-jwt',
        },
        body: JSON.stringify({ message: 'How does Run of Show delay handling work?' }),
      })
    );
    assert.equal(chatDemoRes.status, 200);
    const chatSse = await chatDemoRes.text();
    assert.match(chatSse, /"mode":"demo"/);
    assert.match(chatSse, /cascade delay/i);

    const wsDemoRes = await managedAgentPOST(
      new NextRequest('https://upque.dev/api/ai/managed-agent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          host: 'upque.dev',
          Authorization: 'Bearer dev-jwt',
        },
        body: JSON.stringify({ message: 'Generate a Word doc contract' }),
      })
    );
    assert.equal(wsDemoRes.status, 200);
    const wsSse = await wsDemoRes.text();
    assert.match(wsSse, /"mode":"demo"/);
    assert.match(wsSse, /Demo Mode/);
  } finally {
    if (originalGemini === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalGemini;
    process.env.NEXT_PUBLIC_DEV_BYPASS = originalBypass;
    globalThis.fetch = originalFetch;
    globalThis.__upqueTestDb = undefined;
  }
});

test('/api/portal supports customizable Mood Board & Client Portal state with strict tenant/client isolation', async () => {
  const { db } = createMemoryDb({
    agencies: [
      { id: 'ag_1', owner_id: 'own_1', name: 'Studio One', subscription_tier: 'A1', subscription_status: 'active' },
      { id: 'ag_2', owner_id: 'own_2', name: 'Studio Two', subscription_tier: 'A1', subscription_status: 'active' },
    ],
    profiles: [
      { id: 'own_1', email: 'own1@studio.com', role: 'Mastermind', agency_id: 'ag_1' },
      { id: 'own_2', email: 'own2@studio.com', role: 'Mastermind', agency_id: 'ag_2' },
      { id: 'cli_1', email: 'sofia@rivera.com', role: 'Client', agency_id: 'ag_1' },
    ],
    events: [
      {
        id: 'evt_portal_1',
        agency_id: 'ag_1',
        owner_id: 'own_1',
        name: 'Rivera Gala',
        event_type: 'Wedding',
        client_name: 'Sofia Rivera',
        client_email: 'sofia@rivera.com',
        guest_count: 150,
        budget: 40000,
        portal_enabled: true,
      },
    ],
    contracts: [
      {
        id: 'con_portal_1',
        event_id: 'evt_portal_1',
        agency_id: 'ag_1',
        owner_id: 'own_1',
        title: 'Planning Agreement',
        status: 'pending',
      },
    ],
    event_portals: [],
  });

  const originalFetch = globalThis.fetch;
  const originalBypass = process.env.NEXT_PUBLIC_DEV_BYPASS;
  globalThis.__upqueTestDb = db as unknown as Db;
  process.env.NEXT_PUBLIC_DEV_BYPASS = 'false';

  try {
    // 1. Authorized client reads portal cleanly
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ $id: 'cli_1', email: 'sofia@rivera.com' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const getRes = await portalGET(
      new NextRequest('https://upque.app/api/portal?eventId=evt_portal_1', {
        headers: { Authorization: 'Bearer client-jwt' },
      })
    );
    assert.equal(getRes.status, 200);
    const getBody = (await getRes.json()) as {
      event: { name: string };
      contracts: Array<{ id: string; status: string }>;
    };
    assert.equal(getBody.event.name, 'Rivera Gala');
    assert.equal(getBody.contracts[0]?.status, 'pending');

    // 2. Client customizes portal theme, mood board items/settings, and signs contract
    const patchRes = await portalPATCH(
      new NextRequest('https://upque.app/api/portal', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer client-jwt' },
        body: JSON.stringify({
          eventId: 'evt_portal_1',
          portal_theme: 'champagne_rose',
          publish_status: 'published',
          moodboard_settings: { canvasTheme: 'ivory', snapToGrid: true, showGrid: true },
          moodboard_draft: [
            {
              id: 'b_1',
              type: 'heading',
              x: 40,
              y: 40,
              w: 320,
              h: 64,
              content: 'Champagne Editorial',
              color: '#d4af37',
              fontFamily: 'serif',
              fontSize: 32,
              opacity: 0.95,
              rotation: -2,
              zIndex: 1,
            },
          ],
          sign_contract: { contractId: 'con_portal_1', signatureName: 'Sofia Rivera' },
        }),
      })
    );
    assert.equal(patchRes.status, 200);
    const patchBody = (await patchRes.json()) as {
      ok: boolean;
      portal: { portal_theme: string; publish_status: string; moodboard_draft: Array<{ fontFamily: string }> };
    };
    assert.equal(patchBody.ok, true);
    assert.equal(patchBody.portal.portal_theme, 'champagne_rose');
    assert.equal(patchBody.portal.publish_status, 'published');
    assert.equal(patchBody.portal.moodboard_draft[0]?.fontFamily, 'serif');

    const updatedContract = await db.collection('contracts').findOne({ id: 'con_portal_1' });
    assert.equal(updatedContract?.status, 'signed');
    assert.equal(updatedContract?.signed_by, 'Sofia Rivera');

    // 3. Cross-tenant isolation: Agency 2 owner receives 403 Forbidden
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ $id: 'own_2', email: 'own2@studio.com' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const forbiddenGet = await portalGET(
      new NextRequest('https://upque.app/api/portal?eventId=evt_portal_1', {
        headers: { Authorization: 'Bearer other-jwt' },
      })
    );
    assert.equal(forbiddenGet.status, 403);
  } finally {
    process.env.NEXT_PUBLIC_DEV_BYPASS = originalBypass;
    globalThis.fetch = originalFetch;
    globalThis.__upqueTestDb = undefined;
  }
});

test('Guest import parser & bulk POST /api/guests + GET/PUT /api/floor-plan isolation', async () => {
  // 1. Parse CSV, TSV (Excel paste), and JSON inputs cleanly
  const csvSample = [
    'Name,Email,Phone,Status,Meal,Table,+1,+1 Name,Group,Notes',
    '"Vance, Evelyn",evelyn@example.com,555-0101,attending,halal,1,Yes,Marcus Vance,VIP,"No tree nuts"',
    'Noah Sterling,noah@example.com,,rsvp yes,gluten free,Table 2,,,Family,',
  ].join('\n');
  const parsedCsv = parseGuestUploadText(csvSample);
  assert.equal(parsedCsv.length, 2);
  assert.equal(parsedCsv[0]?.name, 'Vance, Evelyn');
  assert.equal(parsedCsv[0]?.meal, 'halal');
  assert.equal(parsedCsv[0]?.status, 'confirmed');
  assert.equal(parsedCsv[0]?.plus_one, true);
  assert.equal(parsedCsv[1]?.table_number, 2);
  assert.equal(parsedCsv[1]?.meal, 'gluten-free');

  const tsvRows = parseGuestUploadText('Name\tEmail\tMeal\nHannah Lin\thannah@example.com\tvegan');
  assert.equal(tsvRows[0]?.meal, 'vegan');

  const jsonRows = parseGuestUploadText('[{"name":"Camille","status":"waitlisted","plusOne":true}]');
  assert.equal(jsonRows[0]?.status, 'waitlist');
  assert.equal(jsonRows[0]?.plus_one, true);

  // 2. Database-backed bulk import & floor plan persistence + cross-tenant 403 check
  const originalBypass = process.env.NEXT_PUBLIC_DEV_BYPASS;
  const originalFetch = globalThis.fetch;
  try {
    process.env.NEXT_PUBLIC_DEV_BYPASS = 'false';
    const { db } = createMemoryDb({
      agencies: [
        { id: 'ag_fp_1', owner_id: 'own_fp_1', name: 'Studio One' },
        { id: 'ag_fp_2', owner_id: 'own_fp_2', name: 'Studio Two' },
      ],
      profiles: [
        { id: 'own_fp_1', email: 'own1@studio.com', agency_id: 'ag_fp_1', role: 'Mastermind' },
        { id: 'own_fp_2', email: 'own2@studio.com', agency_id: 'ag_fp_2', role: 'Mastermind' },
      ],
      events: [
        {
          id: 'evt_fp_1',
          agency_id: 'ag_fp_1',
          owner_id: 'own_fp_1',
          name: 'Aurora Gala',
          location: 'Skylight Hall',
          guest_count: 140,
        },
      ],
      event_guests: [
        { id: 'g_existing', event_id: 'evt_fp_1', agency_id: 'ag_fp_1', name: 'Ada Lovelace', status: 'confirmed', meal: 'vegan' },
      ],
    });
    globalThis.__upqueTestDb = db;

    // Unauthenticated bulk guest import returns 401
    const unauthGuests = await guestsPOST(
      new Request('https://upque.app/api/guests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_id: 'evt_fp_1', guests: parsedCsv }),
      })
    );
    assert.equal(unauthGuests.status, 401);

    // Owner 1 bulk imports 2 guests via POST /api/guests
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ $id: 'own_fp_1', email: 'own1@studio.com' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const bulkRes = await guestsPOST(
      new Request('https://upque.app/api/guests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner1-jwt' },
        body: JSON.stringify({ event_id: 'evt_fp_1', guests: parsedCsv }),
      })
    );
    assert.equal(bulkRes.status, 201);
    const bulkBody = (await bulkRes.json()) as { importedCount: number; guests: Array<{ name: string }> };
    assert.equal(bulkBody.importedCount, 2);

    // Owner 1 saves floor plan via PUT /api/floor-plan
    const putFpRes = await floorPlanPUT(
      new NextRequest('https://upque.app/api/floor-plan', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner1-jwt' },
        body: JSON.stringify({
          eventId: 'evt_fp_1',
          roomName: 'Crystal Ballroom',
          roomTheme: 'blueprint',
          roomWidthFt: 90,
          roomLengthFt: 70,
          snapToGrid: true,
          tables: [
            { id: 't1', name: 'VIP 1', shape: 'round', seats: 8, x: 30, y: 40, guests: ['Ada Lovelace'], rotation: 0 },
          ],
          elements: [
            { id: 'e1', type: 'stage', label: 'Keynote Stage', x: 50, y: 12, width: 32, height: 12 },
          ],
        }),
      })
    );
    assert.equal(putFpRes.status, 200);

    // Owner 1 reads back saved floor plan & real event guests via GET /api/floor-plan
    const getFpRes = await floorPlanGET(
      new NextRequest('https://upque.app/api/floor-plan?eventId=evt_fp_1', {
        headers: { Authorization: 'Bearer owner1-jwt' },
      })
    );
    assert.equal(getFpRes.status, 200);
    const getFpBody = (await getFpRes.json()) as {
      floorPlan: { room_name: string; room_theme: string; tables: Array<{ name: string }> };
      guests: Array<{ name: string }>;
    };
    assert.equal(getFpBody.floorPlan.room_name, 'Crystal Ballroom');
    assert.equal(getFpBody.floorPlan.room_theme, 'blueprint');
    assert.equal(getFpBody.floorPlan.tables[0]?.name, 'VIP 1');
    assert.ok(getFpBody.guests.some((g) => g.name === 'Ada Lovelace'));

    // Cross-tenant isolation: Owner 2 cannot view or overwrite Owner 1's floor plan
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ $id: 'own_fp_2', email: 'own2@studio.com' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const forbiddenFpGet = await floorPlanGET(
      new NextRequest('https://upque.app/api/floor-plan?eventId=evt_fp_1', {
        headers: { Authorization: 'Bearer owner2-jwt' },
      })
    );
    assert.equal(forbiddenFpGet.status, 403);
  } finally {
    process.env.NEXT_PUBLIC_DEV_BYPASS = originalBypass;
    globalThis.fetch = originalFetch;
    globalThis.__upqueTestDb = undefined;
  }
});

test('Calendar two-way/one-way/one-time sync, company profile + QuickBooks settings, and pre-populated Client Portal intake', async () => {
  const originalBypass = process.env.NEXT_PUBLIC_DEV_BYPASS;
  const originalFetch = globalThis.fetch;

  try {
    process.env.NEXT_PUBLIC_DEV_BYPASS = 'false';
    const { db } = createMemoryDb({
      agencies: [{ id: 'ag_cal_1', owner_id: 'own_cal_1', name: 'Lumiere Weddings Co.' }],
      profiles: [
        { id: 'own_cal_1', email: 'planner@lumiere.co', agency_id: 'ag_cal_1', role: 'Mastermind' },
        { id: 'cli_cal_1', email: 'bride@lumiere.co', agency_id: 'ag_cal_1', role: 'Client' },
      ],
      events: [
        {
          id: 'evt_cal_1',
          agency_id: 'ag_cal_1',
          owner_id: 'own_cal_1',
          name: 'Aria & Leo Botanical Wedding',
          event_type: 'Wedding',
          date: '2026-11-14',
          location: 'Conservatory Hall',
          guest_count: 140,
          client_email: 'bride@lumiere.co',
          coordinator_name: 'Maya Chen',
        },
      ],
    });
    globalThis.__upqueTestDb = db;

    // Authenticate as agency owner
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ $id: 'own_cal_1', email: 'planner@lumiere.co' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    // 1. Configure Apple (one_time), Microsoft (one_way_push), Google (two_way)
    for (const cfg of [
      { provider: 'apple', syncMode: 'one_time', appleId: 'maya@icloud.com' },
      { provider: 'microsoft', syncMode: 'one_way_push', accountLabel: 'ops@lumiere.onmicrosoft.com' },
      { provider: 'google', syncMode: 'two_way', accountLabel: 'maya@gmail.com' },
    ] as const) {
      const res = await calendarSyncPOST(
        new Request('https://upque.app/api/calendar/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner-jwt' },
          body: JSON.stringify({ action: 'configure', ...cfg }),
        })
      );
      assert.equal(res.status, 200);
    }

    const calGetRes = await calendarSyncGET(
      new Request('https://upque.app/api/calendar/sync', {
        headers: { Authorization: 'Bearer owner-jwt' },
      })
    );
    assert.equal(calGetRes.status, 200);
    const calBody = (await calGetRes.json()) as {
      appleEnabled: boolean;
      icsFeedUrl: string | null;
      providers: { apple: { syncMode: string }; microsoft: { syncMode: string }; google: { syncMode: string } };
    };
    assert.equal(calBody.appleEnabled, true);
    assert.ok(calBody.icsFeedUrl?.includes('/api/calendar/ics/'));
    assert.equal(calBody.providers.apple.syncMode, 'one_time');
    assert.equal(calBody.providers.microsoft.syncMode, 'one_way_push');
    assert.equal(calBody.providers.google.syncMode, 'two_way');

    // 2. Save Company / Solo Planner Profile + QuickBooks & verify secrets redacted on GET
    const saveSettingsRes = await agencySettingsPOST(
      new Request('https://upque.app/api/agency-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner-jwt' },
        body: JSON.stringify({
          company_profile: {
            planner_mode: 'solo',
            legal_name: 'Maya Chen Productions',
            dba_name: 'Lumiere Weddings Co.',
            ein_tax_id: '88-1234567',
            billing_email: 'billing@lumiere.co',
            tax_rate: 7.5,
          },
          integrations: {
            quickbooks: {
              enabled: true,
              realm_id: '9341450001',
              company_name: 'Lumiere Weddings Co.',
              access_token: 'secret-qbo-token',
              sandbox: true,
            },
          },
        }),
      })
    );
    assert.equal(saveSettingsRes.status, 200);

    const getSettingsRes = await agencySettingsGET(
      new Request('https://upque.app/api/agency-settings', {
        headers: { Authorization: 'Bearer owner-jwt' },
      })
    );
    assert.equal(getSettingsRes.status, 200);
    const settingsBody = (await getSettingsRes.json()) as {
      settings: {
        company_profile: { planner_mode: string; legal_name: string };
        integrations: { quickbooks: { realm_id: string; access_token?: string; connected: boolean } };
      };
    };
    assert.equal(settingsBody.settings.company_profile.planner_mode, 'solo');
    assert.equal(settingsBody.settings.integrations.quickbooks.realm_id, '9341450001');
    assert.equal(settingsBody.settings.integrations.quickbooks.connected, true);
    assert.equal(settingsBody.settings.integrations.quickbooks.access_token, undefined);

    // 3. Client opens pre-populated portal, sees company & coordinator, confirms event name/date + sends detail answers
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ $id: 'cli_cal_1', email: 'bride@lumiere.co' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const clientPortalGet = await portalGET(
      new NextRequest('https://upque.app/api/portal?eventId=evt_cal_1', {
        headers: { Authorization: 'Bearer client-jwt' },
      })
    );
    assert.equal(clientPortalGet.status, 200);
    const portalGetBody = (await clientPortalGet.json()) as {
      event: { name: string; event_type: string; date: string; company_name: string; coordinator_name: string };
    };
    assert.equal(portalGetBody.event.name, 'Aria & Leo Botanical Wedding');
    assert.equal(portalGetBody.event.event_type, 'Wedding');
    assert.equal(portalGetBody.event.date, '2026-11-14');
    assert.equal(portalGetBody.event.company_name, 'Lumiere Weddings Co.');
    assert.equal(portalGetBody.event.coordinator_name, 'Maya Chen');

    const intakePatch = await portalPATCH(
      new NextRequest('https://upque.app/api/portal', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer client-jwt' },
        body: JSON.stringify({
          eventId: 'evt_cal_1',
          onboarding_intake: {
            confirmed_event_details: true,
            confirmed_name: 'Aria & Leo Botanical Wedding',
            confirmed_date: '2026-11-14',
            guest_count: 145,
            venue_status: 'booked',
            vibe: ['elegant', 'intimate'],
            priorities: ['food', 'music', 'decor'],
            special_notes: 'Candlelit courtyard ceremony with vegan tasting menu.',
          },
        }),
      })
    );
    assert.equal(intakePatch.status, 200);
    const intakeBody = (await intakePatch.json()) as {
      ok: boolean;
      portal: { onboarding_intake: { confirmed_event_details: boolean; guest_count: number } };
    };
    assert.equal(intakeBody.ok, true);
    assert.equal(intakeBody.portal.onboarding_intake.confirmed_event_details, true);
    assert.equal(intakeBody.portal.onboarding_intake.guest_count, 145);

    const logged = await db.collection('activity_log').findOne({ event_id: 'evt_cal_1', type: 'client_intake_submitted' });
    assert.ok(logged, 'Expected coordinator notification activity_log entry on client intake submission');
  } finally {
    process.env.NEXT_PUBLIC_DEV_BYPASS = originalBypass;
    globalThis.fetch = originalFetch;
    globalThis.__upqueTestDb = undefined;
  }
});
