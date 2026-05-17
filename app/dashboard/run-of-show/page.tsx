import { redirect } from 'next/navigation';

/**
 * /dashboard/run-of-show  (old global route)
 * Redirects to Events so users pick an event first.
 * The actual ROS tool lives at /dashboard/events/[id]/run-of-show
 */
export default function RunOfShowRedirect() {
  redirect('/dashboard/events');
}
