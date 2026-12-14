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
        const isDevBypass =
          process.env.NODE_ENV !== 'production' &&
          process.env.NEXT_PUBLIC_DEV_BYPASS === 'true';
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token;

        if (isDevBypass || (process.env.NODE_ENV !== 'production' && token === 'dev-bypass-token')) {
          if (!cancelled) {
            const devData: ClientEntitlements = {
              tier: 'A1',
              planName: 'Agency Plan',
              active: true,
              eventStaffLimit: 100,
              features: featureMapForTier('A1'),
            };
            setState(devData);
            setSubscriptionTier(devData.tier);
            setLoaded(true);
            setLoading(false);
          }
          return;
        }

        if (!token) {
          if (!cancelled) { setLoading(false); setLoaded(true); }
          return;
        }

        const res = await fetch('/api/entitlements', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          // Unauthenticated or expired token — fail closed quietly without triggering Next.js console error overlay
          if (!cancelled) { setLoaded(true); setLoading(false); }
          return;
        }
        if (!res.ok) {
          if (!cancelled) { setLoaded(true); setLoading(false); }
          return;
        }

        const data = (await res.json()) as ClientEntitlements;
        if (cancelled) return;

        setState(data);
        // Keep the global store in sync so non-hook consumers see the tier too.
        setSubscriptionTier(data.tier);
        setLoaded(true);
      } catch {
        // Fail CLOSED in the UI without triggering Next.js dev error overlay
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
