'use client';

import { use } from 'react';
import { useAppStore } from '@/lib/store';
import VendorsPage from '@/app/dashboard/vendors/page';

/**
 * Event-scoped Vendors page.
 * Sets activeEventId context (already done by the workspace layout),
 * then renders the global VendorsPage which reads activeEventId to
 * surface the "Unassign from this event" affordance contextually.
 */
export default function EventVendorsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { activeEventId } = useAppStore();
  // activeEventId is already set by the event workspace layout's useEffect
  void id; // used implicitly via store
  return <VendorsPage />;
}
