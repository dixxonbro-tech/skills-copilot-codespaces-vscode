/**
 * /login/client — Preserved for backward compatibility with coordinator-shared links.
 * Redirects to the unified /login page with ?role=client pre-selected.
 */
import { redirect } from 'next/navigation';

export default function ClientLoginRedirect() {
  redirect('/login?role=client');
}
