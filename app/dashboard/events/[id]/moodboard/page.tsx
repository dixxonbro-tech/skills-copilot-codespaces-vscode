/**
 * /dashboard/events/[id]/moodboard
 *
 * Responsive Mood Board route:
 * ─ Mobile  (< lg): MobileMoodBoard  — masonry + gestures + FAB
 * ─ Desktop (≥ lg): Redirects to the full portal page /moodboard tab
 */
'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

const MobileMoodBoard = dynamic(
  () => import('@/components/moodboard/MobileMoodBoard'),
  { ssr: false }
);

// Desktop fallback — inline the existing portal's moodboard tab
const DesktopMoodBoard = dynamic(
  () => import('@/components/moodboard/MoodBoard').then(m => ({
    default: () => {
      const MB = m.default;
      return (
        <div className="max-w-6xl mx-auto">
          <MB boardId="desktop-mb" boardName="Inspiration Board" />
        </div>
      );
    }
  })),
  { ssr: false }
);

export default function MoodBoardRoute() {
  const [isMobile, setIsMobile] = useState<boolean | null>(null);
  useParams(); // consume params

  useEffect(() => {
    const mql = window.matchMedia('(max-width: 1023px)');
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) setIsMobile(mql.matches);
    });
    const h = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mql.addEventListener('change', h);
    return () => {
      cancelled = true;
      mql.removeEventListener('change', h);
    };
  }, []);

  if (isMobile === null) return null;
  return isMobile ? <MobileMoodBoard /> : <DesktopMoodBoard />;
}
