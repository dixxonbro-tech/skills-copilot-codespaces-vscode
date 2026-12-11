// Ensures the upque.ique_memory Atlas Vector Search index (`ique_vector_index`)
// has 768-dim cosine vectors plus all 6 pre-filter fields (`agency_id`,
// `role_visibility`, `event_id`, `role`, `user_id`, `category`).
// Usage: node scripts/update-ique-vector-index.mjs
import { readFileSync } from 'node:fs';
import { MongoClient } from 'mongodb';

for (const l of readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
  const m = l.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
}

const name = process.env.MONGODB_VECTOR_INDEX || 'ique_vector_index';
const client = new MongoClient(process.env.MONGODB_URI);
await client.connect();
const col = client.db(process.env.MONGODB_DB_NAME || 'upque').collection('ique_memory');

const fields = [
  { type: 'vector', path: 'embedding', numDimensions: 768, similarity: 'cosine' },
  { type: 'filter', path: 'agency_id' },
  { type: 'filter', path: 'role_visibility' },
  { type: 'filter', path: 'event_id' },
  { type: 'filter', path: 'role' },
  { type: 'filter', path: 'user_id' },
  { type: 'filter', path: 'category' },
];

const existing = await col.listSearchIndexes(name).toArray();
if (existing.length === 0) {
  await col.createSearchIndex({ name, type: 'vectorSearch', definition: { fields } });
  console.log('createSearchIndex submitted; waiting for READY...');
} else {
  await col.updateSearchIndex(name, { fields });
  console.log('updateSearchIndex submitted; waiting for READY...');
}

const deadline = Date.now() + 5 * 60_000;
let last;
while (Date.now() < deadline) {
  const [ix] = await col.listSearchIndexes(name).toArray();
  last = ix;
  const paths = (ix?.latestDefinition?.fields ?? []).map((f) => `${f.type}:${f.path}`);
  console.log(`status=${ix?.status} queryable=${ix?.queryable} fields=${paths.join(',')}`);
  if (ix?.status === 'READY' && paths.length === 7) break;
  await new Promise((r) => setTimeout(r, 10_000));
}
console.log(JSON.stringify(last?.latestDefinition, null, 1));
await client.close();
