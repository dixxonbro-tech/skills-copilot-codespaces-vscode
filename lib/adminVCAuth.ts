/**
 * lib/adminVCAuth.ts
 *
 * Stateless session management for the VC Admin portal.
 *
 * Uses the Web Crypto API (SubtleCrypto) throughout — compatible with
 * both the Next.js Edge Runtime (middleware) and Node.js API routes.
 *
 * Session token structure:
 *   base64url(payload_json) + "." + HMAC-SHA256(base64url(payload), secret)
 *
 * Password validation:
 *   HMAC-SHA256(inputPassword, JWT_SECRET) === ADMIN_VC_PASSWORD_HASH
 */

// ── Config ────────────────────────────────────────────────────────────────────

function getSecret(): string {
  const s = process.env.ADMIN_VC_JWT_SECRET;
  if (!s) throw new Error('Missing ADMIN_VC_JWT_SECRET environment variable.');
  return s;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function b64url(input: string | ArrayBuffer): string {
  const bytes = typeof input === 'string'
    ? new TextEncoder().encode(input)
    : new Uint8Array(input);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

function fromB64url(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/').padEnd(
    input.length + (4 - (input.length % 4)) % 4, '='
  );
  return atob(padded);
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

async function hmacHex(secret: string, data: string): Promise<string> {
  const key = await importHmacKey(secret);
  const sig  = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function hmacB64url(secret: string, data: string): Promise<string> {
  const key = await importHmacKey(secret);
  const sig  = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return b64url(sig);
}

/** Constant-time hex string comparison (avoids timing attacks) */
async function safeCompareHex(a: string, b: string): Promise<boolean> {
  if (a.length !== b.length) return false;
  const aBytes = new TextEncoder().encode(a);
  const bBytes = new TextEncoder().encode(b);
  // Use subtle.verify on a dummy HMAC to get constant-time comparison
  // or just XOR bytes ourselves (always same length):
  let diff = 0;
  for (let i = 0; i < aBytes.length; i++) diff |= aBytes[i] ^ bBytes[i];
  return diff === 0;
}

/** Constant-time b64url string comparison */
async function safeCompareB64(a: string, b: string): Promise<boolean> {
  if (a.length !== b.length) return false;
  const aBytes = new TextEncoder().encode(a);
  const bBytes = new TextEncoder().encode(b);
  let diff = 0;
  for (let i = 0; i < aBytes.length; i++) diff |= aBytes[i] ^ bBytes[i];
  return diff === 0;
}

// ── Password Verification ─────────────────────────────────────────────────────

export async function verifyAdminCredentials(
  username: string,
  password: string
): Promise<boolean> {
  const expectedUsername = process.env.ADMIN_VC_USERNAME    ?? '';
  const expectedHash     = process.env.ADMIN_VC_PASSWORD_HASH ?? '';
  const secret           = process.env.ADMIN_VC_JWT_SECRET   ?? '';

  if (!expectedUsername || !expectedHash || !secret) return false;

  // Constant-time username compare
  const usernameOk = await safeCompareHex(
    Array.from(new TextEncoder().encode(username))
      .map(b => b.toString(16).padStart(2, '0')).join(''),
    Array.from(new TextEncoder().encode(expectedUsername))
      .map(b => b.toString(16).padStart(2, '0')).join('')
  );

  // HMAC the submitted password and compare with stored hash
  const submittedHash = await hmacHex(secret, password);
  const passwordOk    = await safeCompareHex(submittedHash, expectedHash);

  return usernameOk && passwordOk;
}

// ── Session Token ─────────────────────────────────────────────────────────────

export interface SessionPayload {
  sub: string; // username
  iat: number; // issued at (unix seconds)
  exp: number; // expires at (unix seconds)
  jti: string; // unique token id
}

const SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours

function randomHex(bytes = 16): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function createSessionToken(username: string): Promise<string> {
  const secret = getSecret();
  const now    = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    sub: username,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
    jti: randomHex(16),
  };
  const encodedPayload = b64url(JSON.stringify(payload));
  const sig = await hmacB64url(secret, encodedPayload);
  return `${encodedPayload}.${sig}`;
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const secret = getSecret();
    const dot    = token.lastIndexOf('.');
    if (dot === -1) return null;

    const encodedPayload = token.slice(0, dot);
    const sig            = token.slice(dot + 1);

    // Verify signature
    const expectedSig = await hmacB64url(secret, encodedPayload);
    if (!(await safeCompareB64(sig, expectedSig))) return null;

    // Decode and validate payload
    const payload: SessionPayload = JSON.parse(fromB64url(encodedPayload));
    if (typeof payload.sub !== 'string' || typeof payload.exp !== 'number') return null;
    if (Math.floor(Date.now() / 1000) > payload.exp) return null;

    return payload;
  } catch {
    return null;
  }
}

// ── Cookie Helpers ────────────────────────────────────────────────────────────

export const SESSION_COOKIE    = 'admin_vc_session';
export const SESSION_TTL_MS    = SESSION_TTL_SECONDS * 1000;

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
  return [
    `${SESSION_COOKIE}=`,
    `Path=/`,
    `Expires=Thu, 01 Jan 1970 00:00:00 GMT`,
    `HttpOnly`,
    `SameSite=Strict`,
    process.env.NODE_ENV === 'production' ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');
}
