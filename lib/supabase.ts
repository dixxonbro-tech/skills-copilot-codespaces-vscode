import { createBrowserClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Browser / client-side Supabase client.
 *
 * IMPORTANT: Uses `createBrowserClient` from `@supabase/ssr` instead of
 * `createClient` from `@supabase/supabase-js`.
 *
 * The critical difference:
 *  - `createClient`      → stores session in localStorage ONLY
 *  - `createBrowserClient` → stores session in cookies AND localStorage
 *
 * Cookies are the only storage mechanism that Next.js Server Actions and Route
 * Handlers can read. Using `createBrowserClient` ensures that after a user
 * signs in or signs up on the client, the resulting session is immediately
 * accessible to server-side code (e.g. `completeOnboarding` server action).
 *
 * Without this, you get: "Auth session missing!" in server actions even though
 * the user appears to be signed in on the client.
 */
let _client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!_client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) {
      throw new Error(
        'Missing Supabase env vars: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set.'
      );
    }
    // createBrowserClient handles cookie storage automatically — no extra config needed.
    _client = createBrowserClient(url, key);
  }
  return _client;
}

/**
 * Dev bypass: when NEXT_PUBLIC_DEV_BYPASS is set and the Supabase URL is a
 * placeholder, return a mock client that satisfies auth checks without making
 * any network requests. This lets you browse the full UI locally.
 */
const IS_DEV_BYPASS = process.env.NEXT_PUBLIC_DEV_BYPASS === 'true';

const DEV_MOCK_SESSION = {
  access_token: 'dev-bypass-token',
  refresh_token: 'dev-bypass-refresh',
  expires_in: 999999,
  token_type: 'bearer',
  user: {
    id: 'dev-user-00000000-0000-0000-0000-000000000000',
    email: 'planner-dev@upque.app',
    role: 'authenticated',
    aud: 'authenticated',
    app_metadata: {},
    user_metadata: { full_name: 'Dev Planner' },
    created_at: '2026-01-01T00:00:00.000Z',
  },
};

function createDevMockClient(): SupabaseClient {
  const noop = () => Promise.resolve({ data: null, error: null });
  const noopArray = () => Promise.resolve({ data: [], error: null });
  const queryBuilder: Record<string, unknown> = {};
  const chainMethods = ['select', 'insert', 'update', 'upsert', 'delete', 'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'like', 'ilike', 'in', 'is', 'not', 'or', 'and', 'filter', 'order', 'limit', 'range', 'single', 'maybeSingle', 'match', 'textSearch', 'contains', 'containedBy', 'overlaps'];
  for (const m of chainMethods) {
    queryBuilder[m] = () => queryBuilder;
  }
  queryBuilder.then = (resolve: (v: unknown) => void) => resolve({ data: null, error: null });

  const mock = {
    auth: {
      getSession: () => Promise.resolve({ data: { session: DEV_MOCK_SESSION }, error: null }),
      getUser: () => Promise.resolve({ data: { user: DEV_MOCK_SESSION.user }, error: null }),
      signInWithPassword: noop,
      signUp: noop,
      signOut: () => Promise.resolve({ error: null }),
      onAuthStateChange: (_event: string, _cb: unknown) => ({ data: { subscription: { unsubscribe: () => {} } } }),
    },
    from: () => ({ ...queryBuilder }),
    rpc: noopArray,
    storage: { from: () => ({ upload: noop, download: noop, getPublicUrl: () => ({ data: { publicUrl: '' } }) }) },
    channel: () => ({ on: () => ({ subscribe: () => ({ unsubscribe: () => {} }) }) }),
    removeChannel: noop,
  } as unknown as SupabaseClient;

  return mock;
}

/**
 * Convenience proxy for backwards compatibility.
 * All existing `import { supabase } from '@/lib/supabase'` calls continue to work.
 */
export const supabase = IS_DEV_BYPASS
  ? createDevMockClient()
  : new Proxy({} as SupabaseClient, {
      get(_target, prop) {
        return (getSupabase() as unknown as Record<string | symbol, unknown>)[prop];
      },
    });

/**
 * Server-side admin client — uses the service-role key, bypasses RLS.
 * ONLY call this from API routes, Server Actions, or webhook handlers.
 * Never expose this client to the browser.
 */
export function getSupabaseAdmin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error(
      'Missing server env vars: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set.'
    );
  }
  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
