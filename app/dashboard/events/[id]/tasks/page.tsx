/**
 * /dashboard/events/[id]/tasks
 *
 * Event-scoped task list — shows only tasks for this event.
 * Falls through to the global tasks page for now;
 * filtering by event_id will hook in once Supabase is live.
 */

export { default } from '@/app/dashboard/tasks/page';
