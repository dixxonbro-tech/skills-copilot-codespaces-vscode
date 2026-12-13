import '@/lib/mongodb';
import { NextRequest } from 'next/server';
import { resolveTenantContext } from '@/lib/tenant';
import { isGeminiConfigured } from '@/lib/ique-knowledge';
import {
  downloadManagedEnvironmentFile,
  listManagedEnvironmentFiles,
  validateWorkspaceFilePath,
  verifyTenantEnvironmentOwnership,
} from '@/lib/ique-managed-agent';

export async function GET(req: NextRequest) {
  const tenantCtx = await resolveTenantContext(req);
  if (!tenantCtx) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const allowed =
    tenantCtx.isOwner ||
    tenantCtx.role === 'Mastermind' ||
    (tenantCtx.role === 'Coordinator' && tenantCtx.staffPermission === 'event_editor');
  if (!allowed) {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  const environmentId = req.nextUrl.searchParams.get('environmentId')?.trim() ?? '';
  if (!environmentId || environmentId === 'remote') {
    return Response.json({ error: 'Valid environmentId is required' }, { status: 400 });
  }

  const ownsEnv = await verifyTenantEnvironmentOwnership(environmentId, tenantCtx.agencyId);
  if (!ownsEnv) {
    return Response.json(
      { error: 'Forbidden: Environment does not belong to this agency' },
      { status: 403 }
    );
  }

  if (!isGeminiConfigured()) {
    return Response.json({ error: 'GEMINI_API_KEY is not configured' }, { status: 503 });
  }

  const rawPath = req.nextUrl.searchParams.get('path')?.trim() ?? 'workspace';
  const isDownload =
    req.nextUrl.searchParams.get('download') === '1' ||
    req.nextUrl.searchParams.get('download') === 'true';

  try {
    if (isDownload) {
      const safePath = validateWorkspaceFilePath(rawPath, { allowRootDirectory: false });
      const { buffer, contentType, fileName } = await downloadManagedEnvironmentFile(
        environmentId,
        safePath
      );
      return new Response(buffer, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Content-Disposition': `attachment; filename="${fileName}"`,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'private, no-store',
        },
      });
    }

    const files = await listManagedEnvironmentFiles(environmentId, rawPath);
    return Response.json({ environmentId, files });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Workspace file error';
    const isValidation =
      msg.includes('Invalid') || msg.includes('Absolute') || msg.includes('traversal') || msg.includes('required');
    return Response.json({ error: msg }, { status: isValidation ? 400 : 502 });
  }
}
