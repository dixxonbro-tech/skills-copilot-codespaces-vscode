import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { IS_DEMO, DEMO_ACTIVITY, isDemoModeClient } from '@/lib/demo-data';

export interface ActivityItem {
  id: string;
  description: string;
  time_ago: string;
  color: string;
  type: string;
}

const ACTIVITY_COLORS: Record<string, string> = {
  payment:     'bg-emerald-500',
  event:       'bg-indigo-500',
  task:        'bg-blue-500',
  vendor:      'bg-amber-500',
  staff:       'bg-purple-500',
  client:      'bg-rose-500',
  system:      'bg-zinc-500',
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  const hrs  = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 2)  return 'just now';
  if (mins < 60) return `${mins} mins ago`;
  if (hrs < 24)  return `${hrs} hour${hrs > 1 ? 's' : ''} ago`;
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

// Mock data removed

/**
 * Fetches the most recent activity from the `activity_log` Supabase table.
 * Falls back to mock data if the table doesn't exist.
 */
export function useActivityFeed(limit = 10) {
  const [items, setItems]     = useState<ActivityItem[]>(IS_DEMO ? DEMO_ACTIVITY.slice(0, limit) : []);
  const [loading, setLoading] = useState(!IS_DEMO);

  const fetchActivity = useCallback(async () => {
    // ── Demo mode: return static fixtures on local demo or upque.dev visitors ──
    if (IS_DEMO) { setItems(DEMO_ACTIVITY.slice(0, limit)); setLoading(false); return; }
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session && isDemoModeClient()) {
        setItems(DEMO_ACTIVITY.slice(0, limit));
        return;
      }
      const { data, error } = await supabase
        .from('activity_log')
        .select('id, description, created_at, type')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error || !data) {
        setItems([]);
        return;
      }

      setItems(
        data.map((row) => ({
          id: row.id,
          description: row.description,
          time_ago: timeAgo(row.created_at),
          color: ACTIVITY_COLORS[row.type] ?? 'bg-zinc-500',
          type: row.type,
        }))
      );
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void fetchActivity();
    });
    // Poll every 60 seconds to keep feed fresh
    const id = setInterval(fetchActivity, 60_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [fetchActivity]);

  // Real-time subscription for instant updates (skipped in demo mode)
  useEffect(() => {
    if (IS_DEMO || isDemoModeClient()) return;
    const channel = supabase
      .channel('activity_log_feed')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity_log' }, (payload) => {
        const row = payload.new as { id: string; description: string; created_at: string; type: string };
        setItems((prev) => [
          {
            id: row.id,
            description: row.description,
            time_ago: 'just now',
            color: ACTIVITY_COLORS[row.type] ?? 'bg-zinc-500',
            type: row.type,
          },
          ...prev.slice(0, limit - 1),
        ]);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [limit]);

  return { items, loading, refresh: fetchActivity };
}
