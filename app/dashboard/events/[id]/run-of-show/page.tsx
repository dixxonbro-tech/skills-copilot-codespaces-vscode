/**
 * /dashboard/events/[id]/run-of-show
 *
 * Responsive Run of Show page:
 * ─ Mobile  (< lg): MobileLiveTimeline  — swipeable feed with NOW line
 * ─ Desktop (≥ lg): RunOfShowPage       — full cue-sheet table view
 */
'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

// Lazy-load both views — avoids bundling both on same render
const MobileLiveTimeline = dynamic(
  () => import('@/components/ros/MobileLiveTimeline'),
  { ssr: false }
);
const RunOfShowPage = dynamic(
  () => import('@/components/ros/RunOfShowPage'),
  { ssr: false }
);

export default function RunOfShowRoute() {
  const [isMobile, setIsMobile] = useState<boolean | null>(null);

  useEffect(() => {
    const mql = window.matchMedia('(max-width: 1023px)');
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) setIsMobile(mql.matches);
    });
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mql.addEventListener('change', handler);
    return () => {
      cancelled = true;
      mql.removeEventListener('change', handler);
    };
  }, []);

  // Avoid SSR flash — render nothing until we know the viewport
  if (isMobile === null) return null;

  return isMobile ? <MobileLiveTimeline /> : <RunOfShowPage />;
}
