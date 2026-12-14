/**
 * upQue — Shared Server-Side Tenant & RBAC Context Helper
 *
 * Standardizes tenant resolution across API routes for SP1 and A1 Agency Plan teams
 * (Mastermind, Coordinator, DJ, Staff, Client, Vendor) so resources are never
 * trusted from client-supplied `role`, `owner_id`, or `agency_id`.
 */

import { getSupabaseAdmin } from '@/lib/supabase';
import { resolveIQueTenant, type IQueTenant } from '@/lib/mongodb';
import type { StaffPermission, UserRole } from '@/lib/ique-orchestration';

export interface TenantRequestContext {
  userId: string;
  userEmail: string | null;
  agencyId: string;
  ownerId: string;
  role: UserRole;
  staffPermission: StaffPermission;
  isOwner: boolean;
  tenant: IQueTenant;
}

export function isNonProdDevBypassEnabled(): boolean {
  return (
    process.env.NODE_ENV !== 'production' &&
    process.env.NEXT_PUBLIC_DEV_BYPASS === 'true'
  );
}

export function extractBearerToken(req: Request): string {
  return (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
}

export async function resolveTenantContext(
  req: Request,
  eventId?: string | null
): Promise<TenantRequestContext | null> {
  const token = extractBearerToken(req);

  let user: { id: string; email?: string | null } | null = null;
  if (isNonProdDevBypassEnabled() && (!token || token === 'dev-bypass-token')) {
    user = {
      id: 'dev-user-00000000-0000-0000-0000-000000000000',
      email: 'planner-dev@upque.app',
    };
  } else {
    if (!token) return null;
    const admin = getSupabaseAdmin();
    const {
      data: { user: verified },
      error,
    } = await admin.auth.getUser(token);
    if (error || !verified) return null;
    user = verified;
  }

  const tenant = await resolveIQueTenant(user, eventId);
  return {
    userId: user.id,
    userEmail: user.email ?? null,
    agencyId: tenant.agencyId,
    ownerId: tenant.ownerId,
    role: tenant.userRole,
    staffPermission: tenant.staffPermission,
    isOwner: tenant.isOwner,
    tenant,
  };
}

export function isAgencyPlanner(ctx: TenantRequestContext): boolean {
  return ctx.isOwner || ctx.role === 'Mastermind' || ctx.role === 'Coordinator';
}

export function canWriteAgencyResource(ctx: TenantRequestContext): boolean {
  return (
    ctx.isOwner ||
    ctx.role === 'Mastermind' ||
    (ctx.role === 'Coordinator' && ctx.staffPermission === 'event_editor')
  );
}

export function tenantScopeOr(ctx: TenantRequestContext): string {
  return `owner_id.eq.${ctx.ownerId},agency_id.eq.${ctx.agencyId}`;
}
