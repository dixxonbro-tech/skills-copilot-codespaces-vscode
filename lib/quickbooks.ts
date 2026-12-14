/**
 * upQue — QuickBooks Online (Intuit Accounting v3) Helper
 *
 * Manages per-agency OAuth2 token exchange/refresh and builds compliant
 * Invoice, Payment, and Vendor Bill (vendor_splits / 1099 payout) payloads.
 */

import { createHmac, timingSafeEqual } from 'node:crypto';
import type { TenantIntegrationConfig } from './ique-orchestration';
import { resolveAppOrigin } from './security';

export interface QuickBooksAppCreds {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  sandbox: boolean;
}

export function getQuickBooksAppCreds(): QuickBooksAppCreds | null {
  const clientId = process.env.QUICKBOOKS_CLIENT_ID || '';
  const clientSecret = process.env.QUICKBOOKS_CLIENT_SECRET || '';
  if (!clientId || !clientSecret) return null;
  const appUrl = resolveAppOrigin();
  return {
    clientId,
    clientSecret,
    redirectUri:
      process.env.QUICKBOOKS_REDIRECT_URI || `${appUrl}/api/integrations/quickbooks/oauth`,
    sandbox: process.env.QUICKBOOKS_SANDBOX === 'true',
  };
}

function stateSecret(): string {
  const secret = process.env.QUICKBOOKS_CLIENT_SECRET || process.env.ADMIN_VC_JWT_SECRET;
  if (!secret || secret.includes('placeholder')) {
    throw new Error('QuickBooks OAuth state secret is not configured');
  }
  return secret;
}

export function signQuickBooksState(payload: { ownerId: string; agencyId: string }): string {
  const body = Buffer.from(JSON.stringify({ ...payload, ts: Date.now() })).toString('base64url');
  const sig = createHmac('sha256', stateSecret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyQuickBooksState(
  state: string
): { ownerId: string; agencyId: string; ts: number } | null {
  const [body, sig] = state.split('.');
  if (!body || !sig) return null;
  const expected = createHmac('sha256', stateSecret()).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      ownerId?: string;
      agencyId?: string;
      ts?: number;
    };
    if (!parsed.ownerId || !parsed.agencyId || !parsed.ts) return null;
    if (Date.now() - parsed.ts > 30 * 60_000) return null;
    return { ownerId: parsed.ownerId, agencyId: parsed.agencyId, ts: parsed.ts };
  } catch {
    return null;
  }
}

export function buildQuickBooksAuthUrl(
  creds: QuickBooksAppCreds,
  state: string
): string {
  const url = new URL('https://appcenter.intuit.com/connect/oauth2');
  url.searchParams.set('client_id', creds.clientId);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'com.intuit.quickbooks.accounting');
  url.searchParams.set('redirect_uri', creds.redirectUri);
  url.searchParams.set('state', state);
  return url.toString();
}

export async function exchangeQuickBooksCode(
  creds: QuickBooksAppCreds,
  code: string
): Promise<{ access_token: string; refresh_token: string; expires_in: number }> {
  const basic = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64');
  const res = await fetch('https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: creds.redirectUri,
    }),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`QuickBooks token exchange failed (${res.status})`);
  return (await res.json()) as { access_token: string; refresh_token: string; expires_in: number };
}

export async function refreshQuickBooksToken(
  creds: QuickBooksAppCreds,
  refreshToken: string
): Promise<{ access_token: string; refresh_token: string; expires_in: number }> {
  const basic = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64');
  const res = await fetch('https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    }),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`QuickBooks token refresh failed (${res.status})`);
  return (await res.json()) as { access_token: string; refresh_token: string; expires_in: number };
}

export function getQuickBooksApiBase(sandbox?: boolean): string {
  return sandbox
    ? 'https://sandbox-quickbooks.api.intuit.com'
    : 'https://quickbooks.api.intuit.com';
}

export function buildQuickBooksInvoicePayload(inv: Record<string, unknown>) {
  const amount = Number(inv.total_amount ?? 0);
  return {
    DocNumber: String(inv.invoice_number ?? inv.id ?? '').slice(0, 21),
    TxnDate: String(inv.created_at ?? new Date().toISOString()).slice(0, 10),
    PrivateNote: `upQue Invoice ${String(inv.id ?? '')} (${String(inv.status ?? 'pending')})`,
    Line: [
      {
        Amount: amount,
        DetailType: 'SalesItemLineDetail',
        Description: String(inv.description ?? `Event Invoice ${inv.invoice_number ?? ''}`),
        SalesItemLineDetail: {
          ItemRef: { value: '1', name: 'Event Services' },
        },
      },
    ],
    CustomerRef: { value: '1' },
  };
}

export function buildQuickBooksPaymentPayload(pay: Record<string, unknown>) {
  return {
    TotalAmt: Number(pay.amount_paid ?? 0),
    TxnDate: String(pay.created_at ?? new Date().toISOString()).slice(0, 10),
    PaymentRefNum: String(pay.transaction_id ?? pay.id ?? '').slice(0, 21),
    PrivateNote: `upQue ${String(pay.payment_method ?? 'card')} payment (${String(pay.id ?? '')})`,
    CustomerRef: { value: '1' },
  };
}

export function buildQuickBooksVendorBillPayload(split: Record<string, unknown>) {
  return {
    TxnDate: String(split.updated_at ?? split.created_at ?? new Date().toISOString()).slice(0, 10),
    PrivateNote: `upQue 1099/Vendor Payout (${String(split.id ?? '')})`,
    VendorRef: { value: '1' },
    Line: [
      {
        Amount: Number(split.amount ?? 0),
        DetailType: 'AccountBasedExpenseLineDetail',
        Description: `Vendor Split ${String(split.vendor_name ?? split.vendor_id ?? 'Partner')}`,
        AccountBasedExpenseLineDetail: {
          AccountRef: { value: '1' },
        },
      },
    ],
  };
}

export async function postQuickBooksEntity(opts: {
  cfg: NonNullable<TenantIntegrationConfig['quickbooks']>;
  entity: 'invoice' | 'payment' | 'bill';
  payload: Record<string, unknown>;
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  if (!opts.cfg.access_token || !opts.cfg.realm_id) {
    return { ok: false, error: 'QuickBooks realm_id or access_token missing' };
  }
  const base = getQuickBooksApiBase(opts.cfg.sandbox);
  const res = await fetch(
    `${base}/v3/company/${encodeURIComponent(opts.cfg.realm_id)}/${opts.entity}?minorversion=70`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${opts.cfg.access_token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(opts.payload),
      cache: 'no-store',
    }
  );
  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    return { ok: false, error: `QBO ${opts.entity} sync error (${res.status}): ${errText.slice(0, 200)}` };
  }
  const data = (await res.json()) as Record<string, { Id?: string }>;
  const entityKey = opts.entity === 'invoice' ? 'Invoice' : opts.entity === 'payment' ? 'Payment' : 'Bill';
  return { ok: true, id: data?.[entityKey]?.Id };
}
