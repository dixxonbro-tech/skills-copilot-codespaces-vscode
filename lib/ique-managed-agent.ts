/**
 * upQue — Gemini Managed Agents Runner (`antigravity-preview-09-2026`)
 *
 * Provisions per-tenant saved Antigravity managed agents (`ai.agents.create`)
 * and streams sandboxed workspace interactions (`ai.interactions.create`) for
 * heavy multi-step event production tasks (PDF Run of Show, fee matrices,
 * budget visualizations, and post-mortem reports).
 *
 * Follows `@google/genai` current SDK coding guidelines (`httpOptions: { apiVersion: 'v1beta' }`,
 * `ApiError` inspection, no deprecated SDKs/models).
 */

import { createHash } from 'node:crypto';
import path from 'node:path';
import { ApiError, GoogleGenAI } from '@google/genai';
import type { Db } from 'mongodb';
import { getMongoCollection, getMongoDb, isMongoConfigured } from '@/lib/mongodb';
import { getIQueModelName } from '@/lib/ique-knowledge';
import {
  formatTenantKnowledgePack,
  type TenantKnowledgePack,
  type UserRole,
} from '@/lib/ique-orchestration';

export const ANTIGRAVITY_MANAGED_AGENT = 'antigravity-preview-09-2026' as const;

export const DEFAULT_MANAGED_AGENT_MODEL =
  process.env.IQUE_MANAGED_AGENT_MODEL || 'gemini-3-flash-preview';

export interface ManagedWorkspaceFile {
  name: string;
  path: string;
  mimeType: string;
  sizeBytes: number | null;
  modified?: string;
}

export interface ManagedAgentStepEvent {
  phase: 'start' | 'stop';
  type: string;
  name?: string;
  usage?: unknown;
}

export function createManagedAgentsClient(apiKey = process.env.GEMINI_API_KEY): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: 'v1beta' },
  });
}

/**
 * Builds a deterministic, URL/API-safe managed agent ID per agency.
 */
export function buildAgencyAgentId(agencyId: string): string {
  const hash = createHash('sha256').update(agencyId.trim() || 'default').digest('hex').slice(0, 16);
  return `upque-iq-${hash}`;
}

/**
 * Generates `.agents/AGENTS.md` workspace instructions tailored to the tenant.
 * Only non-secret operational rules are embedded; credentials and DB access stay server-side.
 */
export function buildAgencyAgentsMd(opts: {
  agencyName: string;
  knowledgePack?: TenantKnowledgePack | null;
  role: UserRole;
}): string {
  const lines: string[] = [
    `# upQue Workspace Instructions — ${opts.agencyName}`,
    '',
    '## Core Guardrails',
    '- You are operating inside a dedicated production sandbox for this single agency.',
    '- Never invent pricing, contract clauses, venue policies, dates, or vendor commitments not present in provided data.',
    '- Write generated artifacts cleanly inside `workspace/` using descriptive filenames (e.g., `workspace/run-of-show.pdf`, `workspace/budget-summary.csv`).',
    '- Summarize created artifact filenames cleanly at the end of your final answer.',
    '',
    `## Caller Context`,
    `- Verified Caller Role: ${opts.role}`,
  ];

  const formattedPack = formatTenantKnowledgePack(opts.knowledgePack, 'planner');
  if (formattedPack) {
    lines.push('', '## Agency Policies & Defaults', formattedPack);
  }

  return lines.join('\n');
}

/**
 * Validates and normalizes sandbox paths so downloads/listings stay strictly inside `workspace/`.
 */
export function validateWorkspaceFilePath(
  rawPath: string,
  opts: { allowRootDirectory?: boolean } = {}
): string {
  const normalized = rawPath.replace(/\\/g, '/').trim();
  if (!normalized || normalized.includes('\0')) {
    throw new Error('Invalid workspace path');
  }
  if (normalized.startsWith('/') || /^[A-Za-z]:/.test(normalized)) {
    throw new Error('Absolute paths are not permitted');
  }

  const segments = normalized.split('/').filter(Boolean);
  if (segments.some((seg) => seg === '.' || seg === '..')) {
    throw new Error('Path traversal segments are not permitted');
  }

  const safePath =
    segments[0] === 'workspace' ? segments.join('/') : ['workspace', ...segments].join('/');

  if (!opts.allowRootDirectory && safePath === 'workspace') {
    throw new Error('A file path inside workspace/ is required');
  }

  return safePath;
}

/**
 * Persists ownership mapping for a Gemini sandbox environment so Tenant A
 * can never list or download files generated inside Tenant B's environment.
 */
export async function recordTenantEnvironment(
  params: {
    environmentId: string;
    agencyId: string;
    ownerId: string;
    userId: string;
    agentId: string;
    eventId?: string | null;
  },
  dbOverride?: Db
): Promise<void> {
  if (!params.environmentId) return;
  if (!dbOverride && !isMongoConfigured()) return;

  try {
    const col = dbOverride
      ? dbOverride.collection('ique_environments')
      : await getMongoCollection('ique_environments');
    const now = new Date().toISOString();
    await col.updateOne(
      { environment_id: params.environmentId },
      {
        $set: {
          id: params.environmentId,
          environment_id: params.environmentId,
          agency_id: params.agencyId,
          owner_id: params.ownerId,
          user_id: params.userId,
          agent_id: params.agentId,
          event_id: params.eventId ?? null,
          updated_at: now,
        },
        $setOnInsert: { created_at: now },
      },
      { upsert: true }
    );
  } catch {
    // Non-blocking audit log write; ownership check handles fallback cleanly.
  }
}

export async function verifyTenantEnvironmentOwnership(
  environmentId: string,
  agencyId: string,
  eventId?: string | null,
  dbOverride?: Db
): Promise<boolean> {
  const cleanEnv = environmentId.trim();
  if (!cleanEnv || cleanEnv === 'remote') return false;
  if (!dbOverride && !isMongoConfigured()) return false;

  try {
    const db = dbOverride ?? (await getMongoDb());
    const record = await db.collection('ique_environments').findOne({
      environment_id: cleanEnv,
      agency_id: agencyId,
      ...(eventId ? { event_id: eventId } : {}),
    });
    return Boolean(record);
  } catch {
    return false;
  }
}

/**
 * Ensures an agency has a reusable saved Antigravity Managed Agent (`ai.agents.create`),
 * caching `managed_agent_id` in MongoDB `agency_settings`.
 * Falls back cleanly to `ANTIGRAVITY_MANAGED_AGENT` if custom agent registration is unavailable.
 */
export async function ensureAgencyManagedAgent(opts: {
  agencyId: string;
  ownerId: string;
  agencyName: string;
  knowledgePack?: TenantKnowledgePack | null;
  role: UserRole;
  systemInstruction: string;
  forceSync?: boolean;
}): Promise<{ agentId: string; isCustomSaved: boolean }> {
  if (!isMongoConfigured()) {
    return { agentId: ANTIGRAVITY_MANAGED_AGENT, isCustomSaved: false };
  }

  try {
    const settingsCol = await getMongoCollection('agency_settings');
    const existing = await settingsCol.findOne({ owner_id: opts.ownerId });
    const savedId =
      typeof existing?.managed_agent_id === 'string' && existing.managed_agent_id.trim()
        ? existing.managed_agent_id.trim()
        : null;

    if (savedId && !opts.forceSync) {
      return { agentId: savedId, isCustomSaved: true };
    }

    const ai = createManagedAgentsClient();
    const targetId = savedId ?? buildAgencyAgentId(opts.agencyId);
    const agentsMd = buildAgencyAgentsMd({
      agencyName: opts.agencyName,
      knowledgePack: opts.knowledgePack,
      role: opts.role,
    });

    try {
      const created = await ai.agents.create({
        id: targetId,
        base_agent: ANTIGRAVITY_MANAGED_AGENT,
        agent_config: {
          type: 'antigravity',
          model: DEFAULT_MANAGED_AGENT_MODEL,
        },
        description: `upQue Managed Agent for ${opts.agencyName}`,
        system_instruction: opts.systemInstruction.slice(0, 12000),
        base_environment: {
          type: 'remote',
          sources: [
            {
              type: 'inline',
              target: '.agents/AGENTS.md',
              content: agentsMd,
            },
          ],
        },
      });

      const resolvedId = created.id?.trim() || targetId;
      await settingsCol.updateOne(
        { owner_id: opts.ownerId },
        {
          $set: {
            managed_agent_id: resolvedId,
            managed_agent_updated_at: new Date().toISOString(),
          },
        },
        { upsert: true }
      );
      return { agentId: resolvedId, isCustomSaved: true };
    } catch (err) {
      // Reuse existing saved agent if already provisioned on Google AI Studio (409 Conflict)
      if (err instanceof ApiError && err.status === 409) {
        await settingsCol.updateOne(
          { owner_id: opts.ownerId },
          { $set: { managed_agent_id: targetId } },
          { upsert: true }
        );
        return { agentId: targetId, isCustomSaved: true };
      }
      return { agentId: ANTIGRAVITY_MANAGED_AGENT, isCustomSaved: false };
    }
  } catch {
    return { agentId: ANTIGRAVITY_MANAGED_AGENT, isCustomSaved: false };
  }
}

export async function listManagedEnvironmentFiles(
  environmentId: string,
  dirPath = 'workspace'
): Promise<ManagedWorkspaceFile[]> {
  const safeDir = validateWorkspaceFilePath(dirPath, { allowRootDirectory: true });

  // 1. Check MongoDB workspace artifacts first (always works on Vercel/serverless)
  if (isMongoConfigured()) {
    try {
      const db = await getMongoDb();
      const prefix = safeDir.endsWith('/') ? safeDir : `${safeDir}/`;
      const docs = await db
        .collection('ique_workspace_artifacts')
        .find({
          environment_id: environmentId,
          ...(safeDir === 'workspace'
            ? { path: { $regex: '^workspace/' } }
            : { path: { $regex: `^${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}` } }),
        })
        .sort({ updated_at: -1 })
        .toArray();
      if (docs.length > 0) {
        return docs.map((d) => ({
          name: String(d.name ?? path.posix.basename(String(d.path ?? 'artifact'))),
          path: String(d.path ?? safeDir),
          mimeType: String(d.mime_type ?? 'application/octet-stream'),
          sizeBytes: typeof d.size_bytes === 'number' ? d.size_bytes : null,
          modified: typeof d.updated_at === 'string' ? d.updated_at : undefined,
        }));
      }
    } catch {
      // fall through to Gemini remote environment files API
    }
  }

  if (environmentId.startsWith('env_iq_')) {
    return [];
  }

  const ai = createManagedAgentsClient();
  const res = await ai.environments.files.list({
    environment: environmentId,
    path: safeDir,
    recursive: true,
  });
  const rawFiles = Array.isArray(res?.files) ? res.files : [];

  return rawFiles
    .filter((f) => {
      const fileType = String(f.type ?? '').toLowerCase();
      if (fileType === 'directory') return false;
      return Boolean(f.path && f.mime_type);
    })
    .map((f) => ({
      name: f.name || path.posix.basename(f.path || 'artifact'),
      path: f.path || safeDir,
      mimeType: f.mime_type || 'application/octet-stream',
      sizeBytes: f.size_bytes != null && !Number.isNaN(Number(f.size_bytes)) ? Number(f.size_bytes) : null,
      modified: f.modified,
    }));
}

export async function downloadManagedEnvironmentFile(
  environmentId: string,
  filePath: string
): Promise<{ buffer: ArrayBuffer; contentType: string; fileName: string }> {
  const safePath = validateWorkspaceFilePath(filePath, { allowRootDirectory: false });
  const fileName = path.posix.basename(safePath).replace(/["\r\n]/g, '_');

  // 1. Check MongoDB workspace artifacts first
  if (isMongoConfigured()) {
    const db = await getMongoDb();
    const doc = await db.collection('ique_workspace_artifacts').findOne({
      environment_id: environmentId,
      path: safePath,
    });
    if (doc && typeof doc.content_base64 === 'string') {
      const nodeBuf = Buffer.from(doc.content_base64, 'base64');
      const arrayBuf = nodeBuf.buffer.slice(nodeBuf.byteOffset, nodeBuf.byteOffset + nodeBuf.byteLength);
      return {
        buffer: arrayBuf as ArrayBuffer,
        contentType: String(doc.mime_type ?? 'application/octet-stream'),
        fileName: String(doc.name ?? fileName).replace(/["\r\n]/g, '_'),
      };
    }
  }

  const apiKey = process.env.GEMINI_API_KEY ?? '';
  if (!apiKey) {
    throw new Error('Workspace file not found and GEMINI_API_KEY is not configured');
  }

  const encodedPath = safePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');

  const url = `https://generativelanguage.googleapis.com/v1beta/environments/${encodeURIComponent(
    environmentId
  )}/files/${encodedPath}?alt=media`;

  const response = await fetch(url, {
    method: 'GET',
    headers: { 'x-goog-api-key': apiKey },
  });

  if (!response.ok) {
    throw new Error(`Environment file fetch failed (${response.status})`);
  }

  const buffer = await response.arrayBuffer();
  const contentType = response.headers.get('content-type') || 'application/octet-stream';
  return { buffer, contentType, fileName };
}

export function createManagedAgentSSEStream(opts: {
  agentId: string;
  isCustomSavedAgent: boolean;
  input: string;
  systemInstruction: string;
  previousInteractionId?: string | null;
  environmentId?: string | null;
  agencyId: string;
  ownerId: string;
  userId: string;
  eventId?: string | null;
  meta: Record<string, unknown>;
  onComplete?: (result: {
    fullReply: string;
    interactionId: string | null;
    environmentId: string | null;
    files: ManagedWorkspaceFile[];
  }) => void;
}): ReadableStream<Uint8Array> {
  const ai = createManagedAgentsClient();
  const encoder = new TextEncoder();

  return new ReadableStream({
    async start(controller) {
      let fullReply = '';
      let currentInteractionId: string | null = opts.previousInteractionId ?? null;
      let currentEnvironmentId: string | null =
        opts.environmentId && opts.environmentId !== 'remote' ? opts.environmentId : null;

      const emit = (payload: unknown) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
      };

      try {
        emit({
          meta: {
            ...opts.meta,
            managedAgent: true,
            agentId: opts.agentId,
            fastModelFallback: getIQueModelName(),
          },
        });

        const interactionParams = {
          agent: opts.agentId,
          ...(opts.isCustomSavedAgent
            ? {}
            : {
                agent_config: {
                  type: 'antigravity' as const,
                  model: DEFAULT_MANAGED_AGENT_MODEL,
                },
              }),
          input: opts.input,
          system_instruction: opts.systemInstruction,
          environment: currentEnvironmentId || ('remote' as const),
          ...(currentInteractionId ? { previous_interaction_id: currentInteractionId } : {}),
          stream: true as const,
        };

        const stream = await ai.interactions.create(interactionParams);

        for await (const rawEvent of stream as unknown as AsyncIterable<{
          event_type?: string;
          interaction?: { id?: string; environment_id?: string };
          step?: { type?: string; name?: string; usage?: unknown };
          delta?: { type?: string; text?: string };
          usage?: unknown;
        }>) {
          if (rawEvent.interaction?.id && rawEvent.interaction.id !== currentInteractionId) {
            currentInteractionId = rawEvent.interaction.id;
            emit({ interactionId: currentInteractionId });
          }

          if (
            rawEvent.interaction?.environment_id &&
            rawEvent.interaction.environment_id !== currentEnvironmentId
          ) {
            currentEnvironmentId = rawEvent.interaction.environment_id;
            emit({ environmentId: currentEnvironmentId });
          }

          if (rawEvent.event_type === 'step.start' && rawEvent.step?.type) {
            const stepEvent: ManagedAgentStepEvent = {
              phase: 'start',
              type: rawEvent.step.type,
              name: rawEvent.step.name,
            };
            emit({ step: stepEvent });
          }

          if (rawEvent.event_type === 'step.delta' && rawEvent.delta?.type === 'text' && rawEvent.delta.text) {
            fullReply += rawEvent.delta.text;
            emit({ text: rawEvent.delta.text });
          }

          if (rawEvent.event_type === 'step.stop' && rawEvent.step?.type) {
            const stepEvent: ManagedAgentStepEvent = {
              phase: 'stop',
              type: rawEvent.step.type,
              name: rawEvent.step.name,
              usage: rawEvent.usage ?? rawEvent.step.usage,
            };
            emit({ step: stepEvent });
          }
        }

        let files: ManagedWorkspaceFile[] = [];
        if (currentEnvironmentId) {
          await recordTenantEnvironment({
            environmentId: currentEnvironmentId,
            agencyId: opts.agencyId,
            ownerId: opts.ownerId,
            userId: opts.userId,
            agentId: opts.agentId,
            eventId: opts.eventId,
          });
          try {
            files = await listManagedEnvironmentFiles(currentEnvironmentId, 'workspace');
            if (files.length > 0) {
              emit({ files });
            }
          } catch {
            // Sandbox may not have produced files on conversational-only turns.
          }
        }

        opts.onComplete?.({
          fullReply,
          interactionId: currentInteractionId,
          environmentId: currentEnvironmentId,
          files,
        });

        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      } catch (err) {
        const apiStatus = err instanceof ApiError ? err.status : (err as { status?: number })?.status;
        const msg = err instanceof Error ? err.message : String(err);
        if (
          apiStatus === 402 ||
          apiStatus === 429 ||
          msg.includes('402') ||
          msg.includes('429') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('credits')
        ) {
          emit({
            text: '\n\n⚠️ Your Gemini API key reached a billing/quota limit (`402 RESOURCE_EXHAUSTED`). Check credits or project limits at https://ai.studio/projects.',
          });
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
          return;
        }
        controller.error(err);
      }
    },
  });
}
