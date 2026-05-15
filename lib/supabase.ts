import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Lazily-initialized browser client.
 *
 * We intentionally do NOT create the client at module-evaluation time because
 * `createClient` validates the URL immediately (calls `new URL(url)`) and will
 * throw `ERR_INVALID_URL` during the Next.js production build when
 * NEXT_PUBLIC_SUPABASE_URL is not yet available in the build environment.
 *
 * Instead, we expose a `getSupabase()` factory that is only called at
 * runtime (inside event handlers, useEffect, etc.) when the env vars are
 * guaranteed to be present.
 */
let _client: SupabaseClient | null = null;

/** Browser / client-side Supabase client (lazy singleton). */
export function getSupabase(): SupabaseClient {
  if (!_client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) {
      throw new Error(
        'Missing Supabase env vars: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set.'
      );
    }
    _client = createClient(url, key);
  }
  return _client;
}

/**
 * Convenience re-export for backwards compatibility.
 * Prefer calling `getSupabase()` directly in new code.
 *
 * @deprecated Use `getSupabase()` to avoid build-time URL validation errors.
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
