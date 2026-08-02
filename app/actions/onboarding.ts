'use server';

/**
 * ============================================================================
 * SUPABASE SCHEMA SETUP (Run this in your Supabase SQL Editor if not done yet)
 * ============================================================================
 *
 * CREATE TYPE workspace_role AS ENUM ('solo_planner', 'agency');
 *
 * ALTER TABLE public.profiles
 * ADD COLUMN IF NOT EXISTS workspace_type workspace_role,
 * ADD COLUMN IF NOT EXISTS dashboard_preferences JSONB DEFAULT '{}'::jsonb,
 * ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT false;
 *
 * -- Ensure RLS allows users to update their own profile
 * CREATE POLICY IF NOT EXISTS "Users can update own profile" ON public.profiles
 * FOR UPDATE USING (auth.uid() = id);
 * ============================================================================
 */

import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

export type WorkspaceType = 'solo_planner' | 'agency' | 'staff';

// This defines the structure of our JSONB column in Supabase
export interface DashboardPreferences {
  lite_mode: boolean;
  show_financials: boolean;
  show_ticketing: boolean;
  multi_tenant_access: boolean;
  advanced_vendor_routing: boolean;
}

// Map the user's choice to their optimal starting UI state (The "Contextual Integrity")
const PREFERENCES_MAP: Record<WorkspaceType, DashboardPreferences> = {
  solo_planner: {
    lite_mode: true,
    show_financials: false, // Keep it simple initially, hide complex ledgers
    show_ticketing: false,
    multi_tenant_access: false,
    advanced_vendor_routing: false,
  },
  agency: {
    lite_mode: false,
    show_financials: true,  // Full access for agencies
    show_ticketing: true,
    multi_tenant_access: true,
    advanced_vendor_routing: true,
  },
  staff: {
    lite_mode: false,
    show_financials: false,
    show_ticketing: false,
    multi_tenant_access: false,
    advanced_vendor_routing: false,
  },
};

async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          // Intentionally blank. 
          // Do not mutate cookies here to prevent the server action from 
          // accidentally clearing the client-side session if states get out of sync.
        },
        remove(name: string, options: CookieOptions) {
          // Intentionally blank.
        },
      },
    }
  );
}

/**
 * Call this function from your Client Component when the user clicks
 * "I am a Solo Planner" or "We are an Agency".
 *
 * Key behaviour:
 *  - solo_planner → saves prefs + redirects directly to /dashboard (skips remaining steps)
 *  - agency       → saves prefs + returns { success: true } so the client can advance to
 *                   the next onboarding step (profile → pricing → company → importing)
 *
 * CRITICAL: redirect() throws a special NEXT_REDIRECT error that MUST be called
 * OUTSIDE the try/catch block, otherwise catch intercepts it and the redirect fails.
 */
export async function completeOnboarding(workspaceType: WorkspaceType, accessToken?: string, staffRole?: string) {
  const supabase = await createClient();
  let shouldRedirect = false;

  try {
    // 1. Verify the user is authenticated.
    //
    //    Strategy A — caller passes its client-side access token directly.
    //    getUser(token) validates the JWT with Supabase's auth server without
    //    relying on any cookie or localStorage session. This is the most
    //    reliable path when client-side and server-side storage may differ.
    //
    //    Strategy B — fall back to cookie-based session (works when the browser
    //    client is configured to store sessions in cookies via @supabase/ssr).
    let user;
    if (accessToken) {
      const { data, error: tokenError } = await supabase.auth.getUser(accessToken);
      if (tokenError || !data.user) {
        console.error('Token validation failed:', tokenError);
        return { success: false, message: 'Session expired. Please sign in again.' };
      }
      user = data.user;
    } else {
      const { data: { user: sessionUser }, error: authError } = await supabase.auth.getUser();
      if (authError || !sessionUser) {
        console.error('Auth Error:', authError);
        return { success: false, message: 'No active session. Please sign in again.' };
      }
      user = sessionUser;
    }

    // 2. Fetch the corresponding JSONB preferences based on their selection
    const preferences = PREFERENCES_MAP[workspaceType];

    // 3. Execute the database update
    // NOTE: workspace_type, dashboard_preferences, and onboarding_completed columns
    // must exist in the profiles table. If they don't yet, the update will fail
    // gracefully and we proceed — run supabase/migrations/001_profiles.sql to add them.
    const profileRole = workspaceType === 'staff' ? (staffRole || 'Coordinator') : 'Mastermind'; // Solo planners are also Mastermind of their own workspace
    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        role: profileRole,
        workspace_type: workspaceType,
        dashboard_preferences: preferences,
        onboarding_completed: workspaceType === 'solo_planner' || workspaceType === 'staff',
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id);

    if (updateError) {
      // Error code 42703 = column does not exist (schema not migrated yet).
      // We log it but don't block the user — they can still reach the dashboard.
      if (updateError.code === '42703' || updateError.code === 'PGRST204') {
        console.warn('[onboarding] Missing schema columns — run the SQL migration:', updateError.message);
      } else {
        console.error('Supabase update failed:', updateError);
        throw new Error('Failed to save onboarding preferences.');
      }
    }


    // Solo planners and staff are done — no more steps needed. Mark for redirect.
    if (workspaceType === 'solo_planner' || workspaceType === 'staff') {
      shouldRedirect = true;
    }

  } catch (error) {
    // Log securely on the server and return a generic message to the client
    console.error('Onboarding Error:', error);
    return { success: false, message: 'An error occurred during onboarding. Please try again.' };
  }

  // 4. CRITICAL: redirect() must be OUTSIDE the try/catch.
  //    It throws a NEXT_REDIRECT that catch() would otherwise swallow.
  if (shouldRedirect) {
    revalidatePath('/dashboard');
    redirect('/dashboard');
  }

  // Agency path: return success so client-side onboarding stepper advances to profile step.
  return { success: true, workspaceType, role: 'Mastermind' as const };
}
