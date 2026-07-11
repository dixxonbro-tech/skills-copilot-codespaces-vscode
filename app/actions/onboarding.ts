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

export type WorkspaceType = 'solo_planner' | 'agency';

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
          try {
            cookieStore.set({ name, value, ...options });
          } catch {
            // Next.js throws an error if setting cookies in a Server Component.
            // Since this is a Server Action, it will work safely.
          }
        },
        remove(name: string, options: CookieOptions) {
          try {
            cookieStore.set({ name, value: '', ...options });
          } catch {
            // Handle cookie removal error silently
          }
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
export async function completeOnboarding(workspaceType: WorkspaceType) {
  const supabase = await createClient();
  let shouldRedirect = false;

  try {
    // 1. Verify the user is authenticated via secure server-side session
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      console.error('Auth Error:', authError);
      throw new Error('Unauthorized: No active session found.');
    }

    // 2. Fetch the corresponding JSONB preferences based on their selection
    const preferences = PREFERENCES_MAP[workspaceType];

    // 3. Execute the database update
    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        workspace_type: workspaceType,
        dashboard_preferences: preferences,
        onboarding_completed: workspaceType === 'solo_planner', // agencies complete onboarding after additional steps
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id);

    if (updateError) {
      console.error('Supabase update failed:', updateError);
      throw new Error('Failed to save onboarding preferences.');
    }

    // Solo planners are done — no more steps needed. Mark for redirect.
    if (workspaceType === 'solo_planner') {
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
  return { success: true, workspaceType };
}
