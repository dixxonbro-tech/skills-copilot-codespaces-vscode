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

function sanitizeEnvOrigin(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (/(^|\.)zyntune\./i.test(parsed.hostname)) return '';
    return parsed.origin;
  } catch {
    return '';
  }
}

/** Returns the canonical site origin, never trailing-slash. */
export function getSiteUrl(): string {
  const envUrl =
    sanitizeEnvOrigin(process.env.NEXT_PUBLIC_SITE_URL) ||
    sanitizeEnvOrigin(process.env.NEXT_PUBLIC_APP_URL);

  // Server-side (SSR / Server Actions / API routes)
  if (typeof window === 'undefined') {
    return envUrl || 'https://upque.app';
  }

  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') {
    return window.location.origin;
  }

  // Canonicalize all *.upque.app subdomains (e.g. user.upque.app, plan.upque.app)
  // to https://upque.app so Appwrite Web Platform OAuth redirect validation passes
  if (host === 'upque.app' || host.endsWith('.upque.app')) {
    return 'https://upque.app';
  }

  // Canonicalize upque.dev / *.upque.dev demo domain
  if (host === 'upque.dev' || host.endsWith('.upque.dev')) {
    return 'https://upque.dev';
  }

  return (envUrl && !envUrl.includes('localhost')) ? envUrl : window.location.origin;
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
