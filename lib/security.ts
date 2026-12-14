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

/**
 * Validates that a candidate redirect/return URL stays on an allowed app origin
 * (or resolves a relative path cleanly). Prevents Stripe/PayPal/OAuth open redirects.
 */
export function resolveSafeReturnUrl(
  candidate: string | null | undefined,
  fallbackUrl: string,
  appBaseUrl?: string
): string {
  const baseStr = (appBaseUrl || process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || 'https://upque.app').trim();
  let baseOrigin: string;
  try {
    baseOrigin = new URL(baseStr).origin;
  } catch {
    baseOrigin = 'https://upque.app';
  }

  const trimmed = (candidate ?? '').trim();
  if (!trimmed) return fallbackUrl;

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return `${baseOrigin}${trimmed}`;
  }

  try {
    const parsed = new URL(trimmed);
    const allowedOrigins = new Set<string>([baseOrigin, 'https://upque.app']);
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

  return fallbackUrl;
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
