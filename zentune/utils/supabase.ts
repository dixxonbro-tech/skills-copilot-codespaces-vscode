import { createClient } from '@supabase/supabase-js';

// The '!' tells TypeScript we are absolutely certain these variables exist in our .env.local file
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// This is the universal client your Next.js frontend will use to fetch data
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
