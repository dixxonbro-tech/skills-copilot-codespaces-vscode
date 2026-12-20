/**
 * upQue — Shared Gemini Interactions SSE + Role-Filtered Function Calling Runner
 *
 * Used by both authenticated `/api/ai/chat` and public Prospect `/api/widget/chat`
 * so multi-turn streaming and human-in-the-loop tool execution stay DRY.
 */

import { ApiError, GoogleGenAI } from '@google/genai';
import { getIQueModelName } from './ique-knowledge';
import { executeIQueTool, type GeminiFunctionTool, type IQueToolContext } from './ique-tools';
import type { IQueEscalationCategory } from './ique-orchestration';

interface CapturedFunctionCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  rawArgs?: string;
}

export function createIQueSSEStream(opts: {
  initialInput: string;
  systemInstruction: string;
  previousInteractionId?: string | null;
  tools: GeminiFunctionTool[];
  toolCtx: IQueToolContext;
  meta: Record<string, unknown>;
  escalations?: IQueEscalationCategory[];
  onComplete?: (fullReply: string, finalInteractionId: string | null) => void;
}): ReadableStream<Uint8Array> {
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { apiVersion: 'v1beta' },
  });
  const model = getIQueModelName();
  const encoder = new TextEncoder();

  return new ReadableStream({
    async start(controller) {
      let fullReply = '';
      let currentInteractionId: string | null = opts.previousInteractionId ?? null;
      const createdFiles: Array<{
        name: string;
        path: string;
        mimeType?: string;
        sizeBytes?: number;
      }> = [];

      const emit = (payload: unknown) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
      };

      try {
        emit({ meta: opts.meta });
        if (opts.toolCtx.environmentId) {
          emit({ environmentId: opts.toolCtx.environmentId });
        }
        if (opts.escalations?.length) {
          emit({ escalation: { categories: opts.escalations } });
        }

        let nextInput: unknown = opts.initialInput;
        const maxToolRounds = 4;

        for (let round = 0; round <= maxToolRounds; round++) {
          const params: Record<string, unknown> = {
            model,
            input: nextInput,
            system_instruction: opts.systemInstruction,
            stream: true,
          };
          if (opts.tools.length > 0) params.tools = opts.tools;
          if (currentInteractionId) params.previous_interaction_id = currentInteractionId;

          const stream = await ai.interactions.create(
            params as unknown as Parameters<typeof ai.interactions.create>[0]
          );

          const pendingByIndex = new Map<number, CapturedFunctionCall>();
          const completedCalls: CapturedFunctionCall[] = [];
          const seenCallIds = new Set<string>();

          for await (const event of stream as unknown as AsyncIterable<{
            event_type?: string;
            index?: number;
            interaction?: { id?: string; steps?: Array<Record<string, unknown>> };
            step?: { type?: string; id?: string; name?: string; arguments?: Record<string, unknown> };
            delta?: { type?: string; text?: string; arguments?: string };
          }>) {
            if (event.interaction?.id && event.interaction.id !== currentInteractionId) {
              currentInteractionId = event.interaction.id;
              emit({ interactionId: currentInteractionId });
            }

            if (event.event_type === 'step.start' && event.step?.type === 'function_call') {
              const call: CapturedFunctionCall = {
                id: event.step.id || `call_${Date.now()}_${event.index ?? 0}`,
                name: event.step.name || '',
                arguments: event.step.arguments && typeof event.step.arguments === 'object' ? event.step.arguments : {},
                rawArgs: '',
              };
              if (typeof event.index === 'number') {
                pendingByIndex.set(event.index, call);
              } else if (call.name) {
                completedCalls.push(call);
                seenCallIds.add(call.id);
              }
            }

            if (event.event_type === 'step.delta' && event.delta) {
              if (event.delta.type === 'text' && event.delta.text) {
                fullReply += event.delta.text;
                emit({ text: event.delta.text });
              } else if (
                event.delta.type === 'arguments_delta' &&
                event.delta.arguments &&
                typeof event.index === 'number'
              ) {
                const entry = pendingByIndex.get(event.index);
                if (entry) entry.rawArgs = (entry.rawArgs ?? '') + event.delta.arguments;
              }
            }

            if (event.event_type === 'step.stop' && typeof event.index === 'number') {
              const entry = pendingByIndex.get(event.index);
              if (entry && !seenCallIds.has(entry.id)) {
                if ((!entry.arguments || Object.keys(entry.arguments).length === 0) && entry.rawArgs) {
                  try {
                    entry.arguments = JSON.parse(entry.rawArgs) as Record<string, unknown>;
                  } catch {
                    entry.arguments = {};
                  }
                }
                if (entry.name) {
                  completedCalls.push(entry);
                  seenCallIds.add(entry.id);
                }
              }
            }

            if (event.event_type === 'interaction.completed' && Array.isArray(event.interaction?.steps)) {
              for (const st of event.interaction.steps) {
                if (st.type === 'function_call' && typeof st.name === 'string') {
                  const id = typeof st.id === 'string' ? st.id : `call_${completedCalls.length}`;
                  if (!seenCallIds.has(id)) {
                    completedCalls.push({
                      id,
                      name: st.name,
                      arguments:
                        st.arguments && typeof st.arguments === 'object'
                          ? (st.arguments as Record<string, unknown>)
                          : {},
                    });
                    seenCallIds.add(id);
                  }
                }
              }
            }
          }

          if (completedCalls.length === 0) {
            break;
          }

          // Execute authorized tool calls server-side and pass results to next interaction turn
          const functionResults: Array<Record<string, unknown>> = [];
          for (const call of completedCalls) {
            const result = await executeIQueTool({
              name: call.name,
              args: call.arguments,
              ctx: opts.toolCtx,
            });
            emit({ tool_call: { name: call.name, result } });

            if (result.ok === true && result.artifact && typeof result.artifact === 'object') {
              const art = result.artifact as Record<string, unknown>;
              if (typeof art.name === 'string' && typeof art.path === 'string') {
                const fileEntry = {
                  name: art.name,
                  path: art.path,
                  ...(typeof art.mimeType === 'string' ? { mimeType: art.mimeType } : {}),
                  ...(typeof art.sizeBytes === 'number' ? { sizeBytes: art.sizeBytes } : {}),
                };
                if (!createdFiles.some((f) => f.path === fileEntry.path)) {
                  createdFiles.push(fileEntry);
                }
                emit({
                  environmentId:
                    (typeof result.environmentId === 'string' ? result.environmentId : null) ??
                    opts.toolCtx.environmentId,
                  files: [...createdFiles],
                });
              }
            }

            functionResults.push({
              type: 'function_result',
              call_id: call.id,
              name: call.name,
              result: JSON.stringify(result),
            });
          }
          nextInput = functionResults;
        }

        if (opts.onComplete) opts.onComplete(fullReply, currentInteractionId);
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
          const notice =
            '\n\n⚠️ Your Gemini API key is connected, but Google AI Studio returned a billing/quota limit (`402 RESOURCE_EXHAUSTED`). Check credits or project limits at https://ai.studio/projects.';
          emit({ text: notice });
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
          return;
        }
        controller.error(err);
      }
    },
  });
}
