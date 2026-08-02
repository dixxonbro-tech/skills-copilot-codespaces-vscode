/**
 * utils/supabase/client.ts
 * Browser-side Supabase client (uses NEXT_PUBLIC_ keys — safe to expose).
 * Import this in Client Components and client-side hooks.
 */
import { createBrowserClient } from '@supabase/ssr';

export const createClient = () =>
  createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
