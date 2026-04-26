import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

/** Browser / client-side client — uses the anonymous (public) key */
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Server-side admin client — uses the service-role key, bypasses RLS.
 * ONLY call this from API routes, Server Actions, or webhook handlers.
 * Never expose this client to the browser.
 */
export function getSupabaseAdmin() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set');
  }
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
