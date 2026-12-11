/**
 * upQue — PayPal Checkout v2 & Webhook Verification Helper
 *
 * Supports per-tenant credentials from `agency_settings.integrations.paypal`
 * with fallback to environment variables (`PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`,
 * `PAYPAL_WEBHOOK_ID`, `PAYPAL_SANDBOX`).
 */

import type { TenantIntegrationConfig } from './ique-orchestration';

export interface PayPalCredentials {
  clientId: string;
  clientSecret: string;
  webhookId?: string;
  sandbox: boolean;
}

export function resolvePayPalCredentials(
  integrations?: TenantIntegrationConfig | null
): PayPalCredentials | null {
  const cfg = integrations?.paypal;
  const secretRef = cfg?.client_secret_ref;
  const refSecret =
    secretRef && /^[A-Z0-9_]+$/.test(secretRef) ? process.env[secretRef] : undefined;

  const clientId = cfg?.client_id || process.env.PAYPAL_CLIENT_ID || '';
  const clientSecret = refSecret || process.env.PAYPAL_CLIENT_SECRET || '';
  if (!clientId || !clientSecret) return null;

  return {
    clientId,
    clientSecret,
    webhookId: cfg?.webhook_id || process.env.PAYPAL_WEBHOOK_ID,
    sandbox: cfg?.sandbox ?? process.env.PAYPAL_SANDBOX === 'true',
  };
}

export function getPayPalBaseUrl(sandbox: boolean): string {
  return sandbox ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com';
}

export async function getPayPalAccessToken(creds: PayPalCredentials): Promise<string> {
  const auth = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64');
  const res = await fetch(`${getPayPalBaseUrl(creds.sandbox)}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`PayPal auth failed (${res.status})`);
  }
  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) throw new Error('PayPal access token missing');
  return data.access_token;
}

export async function createPayPalOrder(
  creds: PayPalCredentials,
  opts: {
    amountDollars: string;
    description: string;
    customId: string;
    referenceId: string;
    returnUrl: string;
    cancelUrl: string;
  }
): Promise<{ orderId: string; approvalUrl: string | null; status: string }> {
  const accessToken = await getPayPalAccessToken(creds);
  const res = await fetch(`${getPayPalBaseUrl(creds.sandbox)}/v2/checkout/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [
        {
          reference_id: opts.referenceId.slice(0, 127),
          custom_id: opts.customId.slice(0, 127),
          description: opts.description.slice(0, 127),
          amount: {
            currency_code: 'USD',
            value: opts.amountDollars,
          },
        },
      ],
      application_context: {
        return_url: opts.returnUrl,
        cancel_url: opts.cancelUrl,
        user_action: 'PAY_NOW',
      },
    }),
    cache: 'no-store',
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`PayPal order creation failed: ${errText}`);
  }

  const order = (await res.json()) as {
    id: string;
    status: string;
    links?: Array<{ rel?: string; href?: string }>;
  };
  const approvalUrl =
    order.links?.find((l) => l.rel === 'approve' || l.rel === 'payer-action')?.href ?? null;
  return { orderId: order.id, approvalUrl, status: order.status };
}

export async function verifyPayPalWebhookSignature(
  creds: PayPalCredentials,
  headers: Headers,
  rawBody: string
): Promise<boolean> {
  if (!creds.webhookId) return false;
  const transmissionId = headers.get('paypal-transmission-id');
  const transmissionTime = headers.get('paypal-transmission-time');
  const transmissionSig = headers.get('paypal-transmission-sig');
  const certUrl = headers.get('paypal-cert-url');
  const authAlgo = headers.get('paypal-auth-algo');
  if (!transmissionId || !transmissionTime || !transmissionSig || !certUrl || !authAlgo) {
    return false;
  }

  let eventObj: unknown;
  try {
    eventObj = JSON.parse(rawBody);
  } catch {
    return false;
  }

  const accessToken = await getPayPalAccessToken(creds);
  const res = await fetch(`${getPayPalBaseUrl(creds.sandbox)}/v1/notifications/verify-webhook-signature`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      transmission_id: transmissionId,
      transmission_time: transmissionTime,
      cert_url: certUrl,
      auth_algo: authAlgo,
      transmission_sig: transmissionSig,
      webhook_id: creds.webhookId,
      webhook_event: eventObj,
    }),
    cache: 'no-store',
  });
  if (!res.ok) return false;
  const data = (await res.json()) as { verification_status?: string };
  return data.verification_status === 'SUCCESS';
}

export function encodePayPalCustomId(meta: {
  paymentType: 'event_deposit' | 'invoice';
  agencyId: string;
  eventId?: string;
  invoiceId?: string;
}): string {
  // Compact pipe format stays well under PayPal's 127-char limit
  return [
    meta.paymentType === 'event_deposit' ? 'dep' : 'inv',
    meta.agencyId.slice(0, 36),
    meta.eventId?.slice(0, 36) ?? '',
    meta.invoiceId?.slice(0, 36) ?? '',
  ].join('|');
}

export function decodePayPalCustomId(customId?: string | null): {
  paymentType: 'event_deposit' | 'invoice' | null;
  agencyId: string | null;
  eventId: string | null;
  invoiceId: string | null;
} {
  if (!customId) {
    return { paymentType: null, agencyId: null, eventId: null, invoiceId: null };
  }
  const [kind, agencyId, eventId, invoiceId] = customId.split('|');
  return {
    paymentType: kind === 'dep' ? 'event_deposit' : kind === 'inv' ? 'invoice' : null,
    agencyId: agencyId || null,
    eventId: eventId || null,
    invoiceId: invoiceId || null,
  };
}
