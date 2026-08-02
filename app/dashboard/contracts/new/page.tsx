/**
 * /dashboard/contracts/new
 *
 * Responsive new-contract / BEO route:
 * ─ Mobile  (< lg): MobileDocEditor  — multi-step form → preview → markdown
 * ─ Desktop (≥ lg): Redirects to the main contracts page
 */
'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const MobileDocEditor = dynamic(
  () => import('@/components/contracts/MobileDocEditor'),
  { ssr: false }
);

export default function NewContractRoute() {
  const [isMobile, setIsMobile] = useState<boolean | null>(null);
  const router = useRouter();

  useEffect(() => {
    const mql = window.matchMedia('(max-width: 1023px)');
    setIsMobile(mql.matches);
    const h = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mql.addEventListener('change', h);
    return () => mql.removeEventListener('change', h);
  }, []);

  if (isMobile === null) return null;

  // Desktop → send to the full contract editor
  if (!isMobile) {
    router.replace('/dashboard/contracts');
    return null;
  }

  return <MobileDocEditor />;
}
