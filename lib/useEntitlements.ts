'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/lib/store';
import {
  planHasFeature,
  featureMapForTier,
  type PlanFeature,
  type SubscriptionTier,
} from '@/lib/plans';

export interface ClientEntitlements {
  tier: SubscriptionTier;
  planName: string;
  active: boolean;
  eventStaffLimit: number;
  features: Record<PlanFeature, boolean>;
}

interface UseEntitlements extends ClientEntitlements {
  loading: boolean;
  /** True once a real answer (not the default) has been received. */
  loaded: boolean;
  has: (feature: PlanFeature) => boolean;
  refresh: () => void;
}

/**
 * Read the signed-in customer's plan entitlements.
 *
 * Defaults to no access while loading so gated UI never flashes into view for a
 * customer who is not entitled to it. Use `loaded` to show a skeleton instead of
 * an upgrade prompt during the fetch.
 *
 * Rendering only — the server re-checks every gated write.
 */
export function useEntitlements(): UseEntitlements {
  const subscriptionTier = useAppStore((s) => s.subscriptionTier);
  const setSubscriptionTier = useAppStore((s) => s.setSubscriptionTier);

  const [state, setState] = useState<ClientEntitlements>({
    tier: 'none',
    planName: 'No plan',
    active: false,
    eventStaffLimit: 0,
    features: featureMapForTier('none'),
  });
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [nonce, setNonce] = useState(0);

  const refresh = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token;
        if (!token) {
          if (!cancelled) { setLoading(false); setLoaded(true); }
          return;
        }

        const res = await fetch('/api/entitlements', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error(`Entitlements request failed: ${res.status}`);

        const data = (await res.json()) as ClientEntitlements;
        if (cancelled) return;

        setState(data);
        // Keep the global store in sync so non-hook consumers see the tier too.
        setSubscriptionTier(data.tier);
        setLoaded(true);
      } catch (err) {
        // Fail CLOSED in the UI: on error we show the upgrade prompt rather than
        // unlocked controls. The user can retry, and any real attempt to use a
        // gated feature would be rejected server-side anyway.
        console.error('[useEntitlements]', err);
        if (!cancelled) setLoaded(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [nonce, setSubscriptionTier]);

  const has = useCallback(
    (feature: PlanFeature) =>
      loaded ? (state.features[feature] ?? false) : planHasFeature(subscriptionTier, feature),
    [loaded, state.features, subscriptionTier]
  );

  return { ...state, loading, loaded, has, refresh };
}
