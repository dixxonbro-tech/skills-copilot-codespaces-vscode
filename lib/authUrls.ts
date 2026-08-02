/**
 * lib/authUrls.ts
 *
 * Central source of truth for every auth-related redirect URL in upQue.
 *
 * WHY THIS EXISTS
 * ───────────────
 * Supabase's redirect URL allowlist uses exact matching (with optional ** wildcards).
 * Scattered `window.location.origin` calls silently produce wrong URLs in two cases:
 *
 *   1. Vercel preview deployments — origin is something like
 *      https://upque-git-feature-xyz.vercel.app, not upque.app.
 *      These previews must either be in the allowlist, or we must force the
 *      canonical production URL.
 *
 *   2. The Supabase "Site URL" setting controls where password-reset / magic-link
 *      emails point. If it differs from the origin in the email's redirectTo, the
 *      user gets a broken link.
 *
 * RESOLUTION STRATEGY (priority order)
 * ──────────────────────────────────────
 *   1. NEXT_PUBLIC_SITE_URL  (explicit canonical — set this in Vercel env vars)
 *   2. NEXT_PUBLIC_APP_URL   (legacy fallback already in .env.local)
 *   3. window.location.origin (last resort — works fine for local dev)
 *
 * SUPABASE DASHBOARD CHECKLIST (Auth → URL Configuration)
 * ─────────────────────────────────────────────────────────
 * Site URL:
 *   https://upque.app
 *
 * Redirect URL allow-list:
 *   http://localhost:3000/**
 *   https://upque.app/auth/callback
 *   https://upque.app/auth/reset-password
 *   https://upque.app/**
 *   (optional preview) https://*-<vercel-team-slug>.vercel.app/**
 */

/** Returns the canonical site origin, never trailing-slash. */
export function getSiteUrl(): string {
  // Server-side (SSR / Server Actions / API routes)
  if (typeof window === 'undefined') {
    return (
      process.env.NEXT_PUBLIC_SITE_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      'https://upque.app'
    );
  }

  // Client-side: env var wins over window.location so Vercel previews
  // don't generate callback URLs that aren't in the Supabase allowlist.
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    window.location.origin
  );
}

/**
 * The URL Supabase should redirect to after OAuth completes.
 * Must be in the Supabase allowlist: https://upque.app/auth/callback
 *
 * Do NOT append ?next=... — that breaks Supabase's allowlist matching.
 * Store the destination in localStorage before calling signInWithOAuth.
 */
export function getOAuthCallbackUrl(): string {
  return `${getSiteUrl()}/auth/callback`;
}

/**
 * The URL Supabase embeds in password-reset emails.
 * Must be in the Supabase allowlist: https://upque.app/auth/reset-password
 */
export function getPasswordResetUrl(): string {
  return `${getSiteUrl()}/auth/reset-password`;
}
