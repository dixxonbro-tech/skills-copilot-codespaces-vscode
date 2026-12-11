// Backfills `agency_id`, `role_visibility`, and `event_id` on existing `upque.ique_memory` docs
// so all records are strictly pre-filterable by `ique_vector_index`.
//
// Usage:
//   node scripts/backfill-ique-memory.mjs --dry-run
//   node scripts/backfill-ique-memory.mjs

import { readFileSync } from 'node:fs';
import { MongoClient } from 'mongodb';

for (const l of readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
  const m = l.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
}

const VALID_ROLES = new Set(['Mastermind', 'Coordinator', 'DJ', 'Staff', 'Client', 'Vendor', 'Prospect']);
const GLOBAL_SEED_VISIBILITY = {
  'upque-platform-architecture': ['Mastermind', 'Coordinator'],
  'contracts-deposits-margin-benchmarks': ['Mastermind', 'Coordinator'],
  'event-production-run-of-show-playbook': ['Mastermind', 'Coordinator', 'DJ', 'Staff', 'Vendor'],
  'client-vendor-communication-sops': [
    'Mastermind',
    'Coordinator',
    'Client',
    'Vendor',
    'DJ',
    'Staff',
    'Prospect',
  ],
};

const dryRun = process.argv.includes('--dry-run');
const force = process.argv.includes('--force');

const client = new MongoClient(process.env.MONGODB_URI);
await client.connect();
const db = client.db(process.env.MONGODB_DB_NAME || 'upque');
const memCol = db.collection('ique_memory');

const docs = await memCol.find({}, { projection: { embedding: 0 } }).toArray();
const userAgencyCache = new Map();

async function resolveAgencyForUser(userId) {
  if (!userId) return 'user:unknown';
  if (userAgencyCache.has(userId)) return userAgencyCache.get(userId);
  const owned = await db.collection('agencies').findOne({ owner_id: userId });
  let resolved = owned ? String(owned.id ?? owned._id) : null;
  if (!resolved) {
    const member = await db.collection('staff').findOne({ user_id: userId });
    if (member?.agency_id) resolved = String(member.agency_id);
  }
  resolved = resolved || `user:${userId}`;
  userAgencyCache.set(userId, resolved);
  return resolved;
}

let updated = 0;
let skipped = 0;

for (const doc of docs) {
  const setFields = {};

  if (doc.role === 'knowledge') {
    const seedVis = GLOBAL_SEED_VISIBILITY[doc.id];
    if (seedVis && (!doc.agency_id || doc.agency_id === 'default')) {
      setFields.agency_id = 'upque_global';
    }
    const hasValidVis =
      Array.isArray(doc.role_visibility) &&
      doc.role_visibility.length > 0 &&
      doc.role_visibility.every((r) => VALID_ROLES.has(r));
    if (force || !hasValidVis) {
      setFields.role_visibility = seedVis ?? ['Mastermind', 'Coordinator'];
    }
  } else {
    if (!doc.agency_id || doc.agency_id === 'default') {
      setFields.agency_id = await resolveAgencyForUser(doc.user_id);
    }
    const hasValidVis =
      Array.isArray(doc.role_visibility) &&
      doc.role_visibility.length > 0 &&
      doc.role_visibility.every((r) => VALID_ROLES.has(r));
    if (force || !hasValidVis) {
      setFields.role_visibility = ['Mastermind', 'Coordinator'];
    }
  }

  if (doc.event_id === undefined) {
    setFields.event_id = null;
  }

  if (Object.keys(setFields).length === 0) {
    skipped += 1;
    continue;
  }

  updated += 1;
  console.log(
    `${dryRun ? '[DRY-RUN] ' : ''}Update _id=${doc._id} id=${doc.id ?? '-'} role=${doc.role} -> ${JSON.stringify(setFields)}`
  );

  if (!dryRun) {
    await memCol.updateOne({ _id: doc._id }, { $set: setFields });
  }
}

console.log(`Backfill summary: total=${docs.length}, updated=${updated}, skipped=${skipped}, dryRun=${dryRun}`);
await client.close();
