/**
 * hooks/useAnalytics.ts
 * React hook for analytics dashboard data from Supabase.
 * Read-only — aggregates revenue, events, and vendor data.
 */
'use client';

import { useState, useEffect, useCallback } from 'react';
import { getSupabase } from '@/lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface MonthlyData { month: string; revenue: number; expenses: number; }
export interface EventTypeData { type: string; count: number; revenue: number; }
export interface TopVendor { id: string; name: string; category: string; rating: number | null; }

export interface UIAnalytics {
  totalRevenue: number;
  totalExpenses: number;
  profit: number;
  margin: number;
  eventCount: number;
  eventsCompleted: number;
  eventsByStage: Record<string, number>;
  monthlyRevenue: MonthlyData[];
  eventTypeBreakdown: EventTypeData[];
  topVendors: TopVendor[];
}

// ── Mock fallback ─────────────────────────────────────────────────────────────

const EMPTY_ANALYTICS: UIAnalytics = {
  totalRevenue: 0,
  totalExpenses: 0,
  profit: 0,
  margin: 0,
  eventCount: 0,
  eventsCompleted: 0,
  eventsByStage: {},
  monthlyRevenue: [],
  eventTypeBreakdown: [],
  topVendors: [],
};

// ── Hook ──────────────────────────────────────────────────────────────────────

interface UseAnalyticsReturn {
  analytics: UIAnalytics;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

export function useAnalytics(): UseAnalyticsReturn {
  const [analytics, setAnalytics] = useState<UIAnalytics>(EMPTY_ANALYTICS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();

      if (!session) {
        setAnalytics(EMPTY_ANALYTICS);
        return;
      }

      const res = await fetch('/api/analytics', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      setAnalytics(data as UIAnalytics);
    } catch (err) {
      console.error('[useAnalytics]', err);
      setError('Failed to load analytics.');
      setAnalytics(EMPTY_ANALYTICS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void load();
    });
    return () => { cancelled = true; };
  }, [load]);

  return { analytics, loading, error, refresh: load };
}
