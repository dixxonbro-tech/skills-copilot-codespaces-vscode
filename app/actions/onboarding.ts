'use server';

import '@/lib/mongodb';
import { getSupabaseAdmin } from '@/lib/supabase';
import { revalidatePath } from 'next/cache';

export type WorkspaceType = 'solo_planner' | 'agency' | 'staff';

const DEV_SANDBOX_AGENCY_ID = 'dev-sandbox-upque';
const DEV_SANDBOX_OWNER_ID = 'dev-sandbox-owner';
const DEFAULT_DEV_TEAM_INVITE_CODE = 'UQ-DEV-8472-HUB';

function getDevTeamInviteCode(): string {
  return (process.env.DEV_TEAM_INVITE_CODE || DEFAULT_DEV_TEAM_INVITE_CODE).trim().toUpperCase();
}

const SELECTABLE_ROLES = new Set(['Mastermind', 'Coordinator', 'DJ', 'Vendor', 'Client']);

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
  staffRole?: string,
  inviteCode?: string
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

    let preferences = PREFERENCES_MAP[workspaceType];
    let profileRole = 'Mastermind';
    let resolvedAgencyId: string | undefined;
    let resolvedAgencyName: string | undefined;
    let isDevSandbox = false;
    const now = new Date().toISOString();

    if (workspaceType === 'staff') {
      const cleanCode = (inviteCode ?? '').trim().toUpperCase();
      if (!cleanCode) {
        return { success: false, message: 'Please enter the team invite code sent by your agency.' };
      }

      const devTeamCode = getDevTeamInviteCode();
      const allowDevDemoCode =
        process.env.NODE_ENV !== 'production' &&
        process.env.NEXT_PUBLIC_DEV_BYPASS === 'true' &&
        cleanCode.startsWith('DEMO');

      if (cleanCode === devTeamCode) {
        // Multi-use Developer Sandbox team invite (isolated dev-sandbox-upque A1 agency)
        isDevSandbox = true;
        resolvedAgencyId = DEV_SANDBOX_AGENCY_ID;
        resolvedAgencyName = 'upQue Developer Studio';
        profileRole = staffRole && SELECTABLE_ROLES.has(staffRole) ? staffRole : 'Mastermind';
        preferences = PREFERENCES_MAP.agency;

        await supabase
          .from('agencies')
          .upsert(
            {
              id: DEV_SANDBOX_AGENCY_ID,
              owner_id: DEV_SANDBOX_OWNER_ID,
              name: resolvedAgencyName,
              workspace_type: 'agency',
              subscription_tier: 'A1',
              subscription_status: 'active',
              is_dev_sandbox: true,
              updated_at: now,
            },
            { onConflict: 'id' }
          );

        const displayName =
          (typeof user.user_metadata?.full_name === 'string' && user.user_metadata.full_name.trim()) ||
          user.email?.split('@')[0] ||
          'Developer';

        const { data: existingMember } = await supabase
          .from('staff')
          .select('id')
          .eq('agency_id', DEV_SANDBOX_AGENCY_ID)
          .eq('user_id', user.id)
          .maybeSingle();

        if (existingMember?.id) {
          await supabase
            .from('staff')
            .update({
              role: profileRole,
              permission: profileRole === 'Mastermind' || profileRole === 'Coordinator' ? 'event_editor' : 'view_only',
              status: 'active',
              active: true,
              updated_at: now,
            })
            .eq('id', existingMember.id);
        } else {
          await supabase.from('staff').insert({
            id: `dev_staff_${user.id}`,
            user_id: user.id,
            name: displayName,
            email: user.email?.toLowerCase() ?? null,
            role: profileRole,
            permission: 'event_editor',
            status: 'active',
            active: true,
            is_dev_sandbox: true,
            owner_id: DEV_SANDBOX_OWNER_ID,
            agency_id: DEV_SANDBOX_AGENCY_ID,
            created_at: now,
            updated_at: now,
          });
        }

        // Seed starter sandbox event if empty so every profile role has live records to tune
        const { data: existingEvents } = await supabase
          .from('events')
          .select('id')
          .eq('agency_id', DEV_SANDBOX_AGENCY_ID)
          .limit(1);

        if (!existingEvents || existingEvents.length === 0) {
          const sampleEventId = 'dev_evt_showcase_001';
          const eventDate = new Date(Date.now() + 45 * 86_400_000).toISOString().slice(0, 10);
          await supabase.from('events').upsert(
            {
              id: sampleEventId,
              agency_id: DEV_SANDBOX_AGENCY_ID,
              owner_id: DEV_SANDBOX_OWNER_ID,
              name: 'upQue Showcase Gala (Sandbox)',
              event_type: 'corporate',
              date: eventDate,
              time: '18:00',
              location: 'San Francisco Ballroom',
              guest_count: 150,
              budget: 45000,
              deposit_amount: 12000,
              deposit_status: 'confirmed',
              pipeline_stage: 'active',
              client_name: 'Sandbox Client',
              client_email: user.email?.toLowerCase() ?? 'sandbox-client@upque.app',
              portal_created: true,
              created_at: now,
              updated_at: now,
            },
            { onConflict: 'id' }
          );
        }
      } else if (!allowDevDemoCode) {
        const { data: invite } = await supabase
          .from('staff')
          .select('id, role, status, email, agency_id, owner_id, invite_expires_at, multi_use, allow_role_selection, is_dev_sandbox')
          .eq('invite_code', cleanCode)
          .maybeSingle();

        const isReusable = Boolean(invite?.multi_use);
        if (!invite || (!isReusable && invite.status !== 'invited')) {
          return { success: false, message: 'Invalid or already-used invite code.' };
        }
        if (invite.invite_expires_at && new Date(invite.invite_expires_at) < new Date()) {
          return { success: false, message: 'This invite code has expired. Ask your agency owner for a new one.' };
        }
        if (
          !isReusable &&
          invite.email &&
          user.email &&
          String(invite.email).trim().toLowerCase() !== String(user.email).trim().toLowerCase()
        ) {
          return { success: false, message: 'This invite code was issued for a different email address.' };
        }

        if (invite.allow_role_selection && staffRole && SELECTABLE_ROLES.has(staffRole)) {
          profileRole = staffRole;
        } else {
          profileRole =
            invite.role === 'DJ'
              ? 'DJ'
              : invite.role === 'Client'
                ? 'Client'
                : invite.role === 'Vendor'
                  ? 'Vendor'
                  : invite.role === 'Mastermind'
                    ? 'Mastermind'
                    : 'Coordinator';
        }
        resolvedAgencyId = typeof invite.agency_id === 'string' ? invite.agency_id : undefined;
        isDevSandbox = Boolean(invite.is_dev_sandbox);

        if (isReusable) {
          await supabase.from('staff').upsert(
            {
              id: `staff_${resolvedAgencyId ?? 'team'}_${user.id}`,
              user_id: user.id,
              name: user.email?.split('@')[0] || 'Team Member',
              email: user.email?.toLowerCase() ?? null,
              role: profileRole,
              permission: 'event_editor',
              status: 'active',
              active: true,
              owner_id: invite.owner_id ?? user.id,
              agency_id: resolvedAgencyId,
              updated_at: now,
            },
            { onConflict: 'id' }
          );
        } else {
          await supabase
            .from('staff')
            .update({
              user_id: user.id,
              status: 'active',
              active: true,
              updated_at: now,
            })
            .eq('id', invite.id);
        }
      } else {
        profileRole = staffRole && SELECTABLE_ROLES.has(staffRole) ? staffRole : 'Coordinator';
        isDevSandbox = true;
      }
    }

    const { error: updateError } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          email: user.email ?? null,
          role: profileRole,
          ...(resolvedAgencyId ? { agency_id: resolvedAgencyId } : {}),
          ...(isDevSandbox ? { dev_sandbox: true } : {}),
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

    try {
      revalidatePath('/dashboard');
    } catch {
      // Safe no-op outside Next.js request context
    }

    return {
      success: true,
      workspaceType,
      role: profileRole,
      agencyId: resolvedAgencyId,
      agencyName: resolvedAgencyName,
      isDevSandbox,
      redirectTo: '/dashboard' as const,
    };
  } catch (error) {
    console.error('Onboarding Error:', error);
    return { success: false, message: 'An error occurred during onboarding. Please try again.' };
  }
}
