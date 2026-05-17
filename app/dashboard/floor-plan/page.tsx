import { redirect } from 'next/navigation';

/**
 * /dashboard/floor-plan  (old global route)
 * Redirects to Events so users pick an event first.
 * The actual floor plan tool lives at /dashboard/events/[id]/floor-plan
 */
export default function FloorPlanRedirect() {
  redirect('/dashboard/events');
}
