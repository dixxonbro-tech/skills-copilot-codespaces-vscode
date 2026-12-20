'use client';

import { use } from 'react';
import ClientExperiencePortal from '@/components/portal/ClientExperiencePortal';

export default function ClientPortalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: eventId } = use(params);

  return <ClientExperiencePortal eventId={eventId} showBackToEvent />;
}
