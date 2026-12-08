'use server';

import '@/lib/mongodb';
import { getSupabaseAdmin } from '@/lib/supabase';
import { revalidatePath } from 'next/cache';

export type WorkspaceType = 'solo_planner' | 'agency' | 'staff';

export interface DashboardPreferences {
  lite_mode: boolean;
  show_financials: boolean;
  show_ticketing: boolean;
  multi_tenant_access: boolean;
  advanced_vendor_routing: boolean;
}

const PREFERENCES_MAP: Record<WorkspaceType, DashboardPreferences> = {
  solo_planner: {
    lite_mode: true,
    show_financials: false,
    show_ticketing: false,
    multi_tenant_access: false,
    advanced_vendor_routing: false,
  },
  agency: {
    lite_mode: false,
    show_financials: true,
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

export async function completeOnboarding(
  workspaceType: WorkspaceType,
  accessToken?: string,
  staffRole?: string
) {
  const supabase = getSupabaseAdmin();

  try {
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

    const preferences = PREFERENCES_MAP[workspaceType];
    const profileRole =
      workspaceType === 'staff' ? (staffRole || 'Coordinator') : 'Mastermind';
    const now = new Date().toISOString();

    const { error: updateError } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          email: user.email ?? null,
          role: profileRole,
          workspace_type: workspaceType,
          dashboard_preferences: preferences,
          onboarding_completed: workspaceType === 'solo_planner' || workspaceType === 'staff',
          updated_at: now,
        },
        { onConflict: 'id' }
      )
      .eq('id', user.id);

    if (updateError) {
      console.error('[onboarding] Profile upsert warning:', updateError);
    }

    // Ensure Solo Planners receive an active SP1 workspace document automatically
    if (workspaceType === 'solo_planner') {
      const fullName =
        typeof user.user_metadata?.full_name === 'string' && user.user_metadata.full_name.trim()
          ? user.user_metadata.full_name.trim()
          : 'My';
      await supabase
        .from('agencies')
        .upsert(
          {
            owner_id: user.id,
            name: `${fullName} Events`,
            subscription_tier: 'SP1',
            subscription_status: 'active',
            updated_at: now,
          },
          { onConflict: 'owner_id' }
        )
        .eq('owner_id', user.id);
    }

    revalidatePath('/dashboard');

    return {
      success: true,
      workspaceType,
      role: profileRole,
      redirectTo: '/dashboard' as const,
    };
  } catch (error) {
    console.error('Onboarding Error:', error);
    return { success: false, message: 'An error occurred during onboarding. Please try again.' };
  }
}
