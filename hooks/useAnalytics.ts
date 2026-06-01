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

const MOCK_ANALYTICS: UIAnalytics = {
  totalRevenue: 385000,
  totalExpenses: 248000,
  profit: 137000,
  margin: 36,
  eventCount: 18,
  eventsCompleted: 12,
  eventsByStage: { prospect: 3, engaged: 2, active: 4, day_of: 1, completed: 8 },
  monthlyRevenue: [
    { month: 'Jun \'25', revenue: 28000, expenses: 18500 },
    { month: 'Jul \'25', revenue: 35000, expenses: 22000 },
    { month: 'Aug \'25', revenue: 42000, expenses: 27500 },
    { month: 'Sep \'25', revenue: 38000, expenses: 24000 },
    { month: 'Oct \'25', revenue: 45000, expenses: 29000 },
    { month: 'Nov \'25', revenue: 22000, expenses: 14500 },
    { month: 'Dec \'25', revenue: 18000, expenses: 12000 },
    { month: 'Jan \'26', revenue: 15000, expenses: 10000 },
    { month: 'Feb \'26', revenue: 20000, expenses: 13500 },
    { month: 'Mar \'26', revenue: 32000, expenses: 21000 },
    { month: 'Apr \'26', revenue: 48000, expenses: 30000 },
    { month: 'May \'26', revenue: 42000, expenses: 26000 },
  ],
  eventTypeBreakdown: [
    { type: 'Wedding', count: 8, revenue: 210000 },
    { type: 'Corporate', count: 4, revenue: 95000 },
    { type: 'Social', count: 3, revenue: 42000 },
    { type: 'Concert', count: 2, revenue: 30000 },
    { type: 'Private Party', count: 1, revenue: 8000 },
  ],
  topVendors: [
    { id: 'v1', name: 'Bloom & Petal Florals', category: 'Florist', rating: 5 },
    { id: 'v3', name: 'Saveur Catering Co.', category: 'Catering', rating: 5 },
    { id: 'v2', name: 'DJ Rhythm', category: 'DJ / Entertainment', rating: 4 },
    { id: 'v4', name: 'Aperture Studios', category: 'Photography', rating: 4 },
    { id: 'v5', name: 'Luxe Linen Co.', category: 'Linens', rating: 4 },
  ],
};

// ── Hook ──────────────────────────────────────────────────────────────────────

interface UseAnalyticsReturn {
  analytics: UIAnalytics;
  loading: boolean;
  error: string | null;
  refresh: () => void;
  usingMockData: boolean;
}

export function useAnalytics(): UseAnalyticsReturn {
  const [analytics, setAnalytics] = useState<UIAnalytics>(MOCK_ANALYTICS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [usingMockData, setUsingMockData] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const sb = getSupabase();
      const { data: { session } } = await sb.auth.getSession();

      if (!session) {
        setAnalytics(MOCK_ANALYTICS);
        setUsingMockData(true);
        return;
      }

      const res = await fetch('/api/analytics', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      // Check if we got meaningful data
      if (data.eventCount === 0 && data.totalRevenue === 0) {
        setAnalytics(MOCK_ANALYTICS);
        setUsingMockData(true);
      } else {
        setAnalytics(data as UIAnalytics);
        setUsingMockData(false);
      }
    } catch (err) {
      console.error('[useAnalytics]', err);
      setError('Failed to load analytics.');
      setAnalytics(MOCK_ANALYTICS);
      setUsingMockData(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return { analytics, loading, error, refresh: load, usingMockData };
}
