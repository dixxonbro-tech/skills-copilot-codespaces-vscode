/**
 * upQue — Shared Security & Validation Helpers
 *
 * Centralizes HTML escaping (email/PDF/widget XSS prevention), same-origin
 * redirect URL checks, Mongo filter field validation, and constant-time comparisons.
 */

import { timingSafeEqual } from 'node:crypto';

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(input: unknown): string {
  const str = String(input ?? '');
  return str.replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

const RETIRED_HOST_RE = /(^|\.)zyntune\./i;

function sanitizeCandidateOrigin(raw: string | null | undefined): string | null {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (RETIRED_HOST_RE.test(parsed.hostname)) return null;
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.hostname === 'upque.app' || parsed.hostname.endsWith('.upque.app')) {
      return 'https://upque.app';
    }
    if (parsed.hostname === 'upque.dev' || parsed.hostname.endsWith('.upque.dev')) {
      return 'https://upque.dev';
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * Resolves the canonical app origin for Checkout/OAuth/Invite URLs.
 * Prioritizes verified request hosts (`localhost`, `upque.app`, `*.upque.app`,
 * `*.vercel.app`) and always rejects legacy `zyntune.*` domains even if stale
 * env vars remain deployed.
 */
export function resolveAppOrigin(req?: Request): string {
  if (req) {
    const fwdHost = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
    const hostHeader = fwdHost || req.headers.get('host')?.trim();
    const protoHeader = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
    const candidateRaw = hostHeader
      ? `${protoHeader || (hostHeader.includes('localhost') || hostHeader.startsWith('127.0.0.1') ? 'http' : 'https')}://${hostHeader}`
      : req.url;

    const parsedReq = sanitizeCandidateOrigin(candidateRaw);
    if (parsedReq) {
      try {
        const host = new URL(parsedReq).hostname;
        if (
          host === 'localhost' ||
          host === '127.0.0.1' ||
          host === 'upque.app' ||
          host.endsWith('.upque.app') ||
          host === 'upque.dev' ||
          host.endsWith('.upque.dev') ||
          host.endsWith('.vercel.app')
        ) {
          return parsedReq;
        }
      } catch {
        // ignore invalid req URL
      }
    }
  }

  return (
    sanitizeCandidateOrigin(process.env.NEXT_PUBLIC_SITE_URL) ||
    sanitizeCandidateOrigin(process.env.NEXT_PUBLIC_APP_URL) ||
    'https://upque.app'
  );
}

/**
 * Validates that a candidate redirect/return URL stays on an allowed app origin
 * (or resolves a relative path cleanly). Prevents Stripe/PayPal/OAuth open redirects.
 */
export function resolveSafeReturnUrl(
  candidate: string | null | undefined,
  fallbackUrl: string,
  appBaseUrl?: string
): string {
  const baseOrigin = sanitizeCandidateOrigin(appBaseUrl) || resolveAppOrigin();
  const safeFallback = sanitizeCandidateOrigin(fallbackUrl)
    ? fallbackUrl
    : `${baseOrigin}`;

  const trimmed = (candidate ?? '').trim();
  if (!trimmed) return safeFallback;

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return `${baseOrigin}${trimmed}`;
  }

  try {
    const parsed = new URL(trimmed);
    if (RETIRED_HOST_RE.test(parsed.hostname)) {
      return safeFallback;
    }
    const allowedOrigins = new Set<string>([baseOrigin, 'https://upque.app', 'https://upque.dev']);
    if (process.env.NODE_ENV !== 'production') {
      allowedOrigins.add('http://localhost:3000');
      allowedOrigins.add('http://127.0.0.1:3000');
    }
    if (allowedOrigins.has(parsed.origin) && (parsed.protocol === 'https:' || parsed.protocol === 'http:')) {
      return parsed.toString();
    }
  } catch {
    // malformed URL falls back safely
  }

  return safeFallback;
}

const SAFE_FIELD_RE = /^[a-zA-Z0-9_.]{1,64}$/;
const FORBIDDEN_FIELD_PARTS = new Set(['__proto__', 'constructor', 'prototype']);

export function isSafeMongoField(field: string): boolean {
  if (!SAFE_FIELD_RE.test(field)) return false;
  return !field.split('.').some((part) => part.startsWith('$') || FORBIDDEN_FIELD_PARTS.has(part));
}

export function safeTimingEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}
