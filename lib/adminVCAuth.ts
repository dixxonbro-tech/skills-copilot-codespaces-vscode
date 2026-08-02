/**
 * lib/adminVCAuth.ts
 *
 * Stateless session management for the VC Admin portal.
 * Uses HMAC-SHA256 (Node built-in crypto) — no external dependencies.
 *
 * Session token structure:
 *   base64url(payload_json) + "." + HMAC-SHA256(base64url(payload), secret)
 *
 * Credentials validated as:
 *   HMAC-SHA256(inputPassword, JWT_SECRET) === ADMIN_VC_PASSWORD_HASH
 */

import { createHmac, timingSafeEqual, randomBytes } from 'crypto';

// ── Config (from env vars only — never hardcoded) ────────────────────────────

function requireEnv(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required env var: ${key}`);
  return val;
}

function getSecret(): string {
  return requireEnv('ADMIN_VC_JWT_SECRET');
}

// ── Password Verification ─────────────────────────────────────────────────────

export function verifyAdminCredentials(username: string, password: string): boolean {
  const expectedUsername = process.env.ADMIN_VC_USERNAME ?? '';
  const expectedHash     = process.env.ADMIN_VC_PASSWORD_HASH ?? '';
  const secret           = process.env.ADMIN_VC_JWT_SECRET ?? '';

  if (!expectedUsername || !expectedHash || !secret) return false;

  // Constant-time username comparison
  const uBuf = Buffer.from(username);
  const eBuf = Buffer.from(expectedUsername);
  const usernameOk = uBuf.length === eBuf.length && timingSafeEqual(uBuf, eBuf);

  // HMAC the submitted password and compare to stored hash
  const submittedHash = createHmac('sha256', secret).update(password).digest('hex');
  const hBuf = Buffer.from(submittedHash, 'hex');
  const sBuf = Buffer.from(expectedHash,  'hex');
  const passwordOk = hBuf.length === sBuf.length && timingSafeEqual(hBuf, sBuf);

  return usernameOk && passwordOk;
}

// ── Session Token ─────────────────────────────────────────────────────────────

export interface SessionPayload {
  sub:  string; // username
  iat:  number; // issued at (unix seconds)
  exp:  number; // expires at (unix seconds)
  jti:  string; // unique token id (prevents replay if needed)
}

const SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours

function b64url(input: string): string {
  return Buffer.from(input).toString('base64url');
}

function fromB64url(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

export function createSessionToken(username: string): string {
  const secret = getSecret();
  const now    = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    sub: username,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
    jti: randomBytes(16).toString('hex'),
  };
  const encodedPayload = b64url(JSON.stringify(payload));
  const sig = createHmac('sha256', secret).update(encodedPayload).digest('base64url');
  return `${encodedPayload}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const secret = getSecret();
    const [encodedPayload, sig] = token.split('.');
    if (!encodedPayload || !sig) return null;

    // Verify signature
    const expectedSig = createHmac('sha256', secret).update(encodedPayload).digest('base64url');
    const sigBuf      = Buffer.from(sig,         'base64url');
    const expBuf      = Buffer.from(expectedSig, 'base64url');
    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) return null;

    // Decode payload
    const payload: SessionPayload = JSON.parse(fromB64url(encodedPayload));

    // Check expiry
    if (Math.floor(Date.now() / 1000) > payload.exp) return null;

    return payload;
  } catch {
    return null;
  }
}

// ── Cookie Helpers ────────────────────────────────────────────────────────────

export const SESSION_COOKIE = 'admin_vc_session';
export const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000;

export function makeSessionCookieHeader(token: string): string {
  const expires = new Date(Date.now() + SESSION_TTL_MS).toUTCString();
  return [
    `${SESSION_COOKIE}=${token}`,
    `Path=/`,
    `Expires=${expires}`,
    `HttpOnly`,
    `SameSite=Strict`,
    process.env.NODE_ENV === 'production' ? 'Secure' : '',
  ].filter(Boolean).join('; ');
}

export function makeClearCookieHeader(): string {
  return `${SESSION_COOKIE}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Strict`;
}
