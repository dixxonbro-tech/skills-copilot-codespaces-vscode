import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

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

const MOCK_ACTIVITY: ActivityItem[] = [
  { id: '1', description: 'Invoice #1024 Paid by TechCorp',    time_ago: '10 mins ago', color: 'bg-emerald-500', type: 'payment' },
  { id: '2', description: 'New Vendor Proposal received',       time_ago: '2 hours ago', color: 'bg-amber-500',   type: 'vendor' },
  { id: '3', description: 'Client portal accessed — J. Smith', time_ago: '5 hours ago', color: 'bg-rose-500',    type: 'client' },
];

/**
 * Fetches the most recent activity from the `activity_log` Supabase table.
 * Falls back to mock data if the table doesn't exist.
 */
export function useActivityFeed(limit = 10) {
  const [items, setItems]           = useState<ActivityItem[]>(MOCK_ACTIVITY);
  const [loading, setLoading]       = useState(true);
  const [usingMock, setUsingMock]   = useState(false);

  const fetchActivity = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('activity_log')
        .select('id, description, created_at, type')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error || !data) {
        setUsingMock(true);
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
      setUsingMock(false);
    } catch {
      setUsingMock(true);
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    fetchActivity();
    // Poll every 60 seconds to keep feed fresh
    const id = setInterval(fetchActivity, 60_000);
    return () => clearInterval(id);
  }, [fetchActivity]);

  // Real-time subscription for instant updates
  useEffect(() => {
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

  return { items, loading, usingMock, refresh: fetchActivity };
}
