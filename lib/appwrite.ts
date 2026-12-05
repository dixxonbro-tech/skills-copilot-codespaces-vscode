import { Client, Account, Storage, Databases, Teams, ID, OAuthProvider, ImageGravity, ImageFormat } from 'appwrite';

/**
 * upQue — Appwrite Pro (GitHub Student Developer Pack / Education Plan)
 *
 * Handles:
 *  1. Authentication & Sessions (Email, Magic Links, 30+ OAuth providers, MFA)
 *  2. Role Teams (Mastermind, Coordinator, DJ, Vendor, Client)
 *  3. Realtime WebSockets (Live DJ Cue Engine & instant dashboard activity)
 *  4. File Storage & Image Transformation CDN (150 GB storage / 300 GB bandwidth)
 */

export const APPWRITE_CONFIG = {
  endpoint: process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || 'https://sfo.cloud.appwrite.io/v1',
  projectId: process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || '6b0eb30e000cc6aacdce',
  projectName: 'upQue',
  bucketId: process.env.NEXT_PUBLIC_APPWRITE_BUCKET_ID || 'upque-assets',
  databaseId: process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID || 'upque-realtime',
  cuesCollectionId: process.env.NEXT_PUBLIC_APPWRITE_CUES_COLLECTION_ID || 'cues',
};

export function isAppwriteConfigured(): boolean {
  const pid = APPWRITE_CONFIG.projectId;
  return Boolean(pid && pid !== 'placeholder' && !pid.includes('placeholder'));
}

export const client = new Client()
  .setEndpoint(APPWRITE_CONFIG.endpoint)
  .setProject(APPWRITE_CONFIG.projectId);

let _pingedOnce = false;

/**
 * Runs client.ping() once on app startup to confirm the Appwrite setup.
 */
export async function pingAppwriteOnce(): Promise<string | null> {
  if (_pingedOnce || typeof window === 'undefined' || !isAppwriteConfigured()) {
    return null;
  }
  _pingedOnce = true;
  try {
    const res = await client.ping();
    return typeof res === 'string' ? res : JSON.stringify(res);
  } catch {
    return null;
  }
}

let _browserAccount: Account | null = null;
let _browserStorage: Storage | null = null;
let _browserDatabases: Databases | null = null;
let _browserTeams: Teams | null = null;

export function getAppwriteBrowser() {
  if (!_browserAccount) {
    _browserAccount = new Account(client);
    _browserStorage = new Storage(client);
    _browserDatabases = new Databases(client);
    _browserTeams = new Teams(client);
  }

  return {
    client,
    account: _browserAccount,
    storage: _browserStorage!,
    databases: _browserDatabases!,
    teams: _browserTeams!,
  };
}

export interface NormalizedAppwriteUser {
  id: string;
  email: string;
  role: 'authenticated';
  aud: 'authenticated';
  app_metadata: { labels?: string[]; provider: string };
  user_metadata: { full_name?: string; [key: string]: unknown };
  created_at: string;
}

/**
 * Universal server/edge-safe Appwrite JWT verifier using the Appwrite Account REST API.
 * Avoids bundling `node-appwrite` in client components.
 */
export async function verifyAppwriteJwt(jwtToken: string): Promise<NormalizedAppwriteUser | null> {
  if (!jwtToken || !isAppwriteConfigured()) return null;

  try {
    const res = await fetch(`${APPWRITE_CONFIG.endpoint}/account`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-Appwrite-Project': APPWRITE_CONFIG.projectId,
        'X-Appwrite-JWT': jwtToken,
      },
      cache: 'no-store',
    });

    if (!res.ok) return null;

    const user = (await res.json()) as {
      $id: string;
      email: string;
      name?: string;
      labels?: string[];
      prefs?: Record<string, unknown>;
      $createdAt: string;
    };

    if (!user?.$id) return null;

    return {
      id: user.$id,
      email: user.email,
      role: 'authenticated',
      aud: 'authenticated',
      app_metadata: { labels: user.labels, provider: 'appwrite' },
      user_metadata: { full_name: user.name, ...(user.prefs ?? {}) },
      created_at: user.$createdAt,
    };
  } catch {
    return null;
  }
}

/**
 * Subscribe to an Appwrite Realtime WebSocket channel (e.g. Live DJ Cue Engine).
 * Falls back to a safe no-op unsubscribe handle when running in dev bypass mode.
 */
export function subscribeToAppwriteChannel<T = Record<string, unknown>>(
  channels: string | string[],
  onMessage: (payload: { events: string[]; payload: T; timestamp: string }) => void
): () => void {
  if (typeof window === 'undefined' || !isAppwriteConfigured()) {
    return () => {};
  }
  const { client: browserClient } = getAppwriteBrowser();
  return browserClient.subscribe<T>(channels, (response) => {
    onMessage({
      events: response.events,
      payload: response.payload,
      timestamp: response.timestamp,
    });
  });
}

/**
 * Upload a file (contract, floor plan, agency logo) to Appwrite Storage (150 GB Pro quota).
 */
export async function uploadAppwriteFile(file: File, customBucketId?: string) {
  const { storage } = getAppwriteBrowser();
  const bucketId = customBucketId || APPWRITE_CONFIG.bucketId;
  return storage.createFile(bucketId, ID.unique(), file);
}

/**
 * Get an optimized CDN image preview URL via Appwrite Storage image transformations.
 */
export function getAppwriteImagePreviewUrl(
  fileId: string,
  options?: { width?: number; height?: number; quality?: number; bucketId?: string }
): string {
  const { storage } = getAppwriteBrowser();
  const bucketId = options?.bucketId || APPWRITE_CONFIG.bucketId;
  return storage.getFilePreview(
    bucketId,
    fileId,
    options?.width ?? 400,
    options?.height ?? 400,
    ImageGravity.Center,
    options?.quality ?? 85,
    0,
    '000000',
    0,
    1,
    0,
    'FFFFFF',
    ImageFormat.Webp
  );
}

export { ID, OAuthProvider };
