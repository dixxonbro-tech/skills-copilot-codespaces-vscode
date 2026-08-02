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
 * Convenience proxy for backwards compatibility.
 * All existing `import { supabase } from '@/lib/supabase'` calls continue to work.
 */
export const supabase = new Proxy({} as SupabaseClient, {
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
