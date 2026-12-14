import { useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import type { PipelineEventData, EventPipelineStage } from '@/lib/eventPipeline';

/**
 * usePipelineRealtime
 *
 * Subscribes to Supabase Realtime changes on the `events` table.
 * When a row's `pipeline_stage` or `deposit_status` changes, calls
 * `onEventUpdate` with the updated partial data so the pipeline board
 * can move the card to the correct column without a full refresh.
 *
 * Usage:
 *   usePipelineRealtime((update) => {
 *     setEvents(prev => prev.map(e => e.id === update.id ? { ...e, ...update } : e));
 *   });
 */
export type PipelineUpdate = {
  id: string;
  stage?: EventPipelineStage;
  depositStatus?: PipelineEventData['depositStatus'];
  portalCreated?: boolean;
};

export function usePipelineRealtime(onEventUpdate: (update: PipelineUpdate) => void) {
  const callbackRef = useRef(onEventUpdate);
  useEffect(() => {
    callbackRef.current = onEventUpdate;
  }, [onEventUpdate]);

  useEffect(() => {
    const channel = supabase
      .channel('pipeline_events_realtime')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'events',
          // Only react to stage/deposit_status column changes
          // (Supabase will still deliver all UPDATE events; filter client-side)
        },
        (payload) => {
          const row = payload.new as Record<string, unknown>;
          if (!row.id) return;

          // Map DB snake_case to our camelCase PipelineEventData
          const update: PipelineUpdate = {
            id: row.id as string,
          };
          if (row.pipeline_stage !== undefined) {
            update.stage = row.pipeline_stage as EventPipelineStage;
          }
          if (row.deposit_status !== undefined) {
            update.depositStatus = row.deposit_status as PipelineEventData['depositStatus'];
          }
          if (row.portal_created !== undefined) {
            update.portalCreated = Boolean(row.portal_created);
          }

          callbackRef.current(update);
        }
      )
      .subscribe((status) => {
        if (process.env.NODE_ENV === 'development') {
          console.log(`[usePipelineRealtime] status: ${status}`);
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);
}
