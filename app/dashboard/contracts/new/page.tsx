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
    const sync = () => setIsMobile(mql.matches);
    const id = requestAnimationFrame(sync);
    const h = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mql.addEventListener('change', h);
    return () => {
      cancelAnimationFrame(id);
      mql.removeEventListener('change', h);
    };
  }, []);

  useEffect(() => {
    if (isMobile === false) {
      router.replace('/dashboard/documents');
    }
  }, [isMobile, router]);

  if (isMobile !== true) return null;

  return <MobileDocEditor />;
}
