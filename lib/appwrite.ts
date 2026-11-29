import { Client, Account, Storage, Databases, Teams, ID, OAuthProvider, ImageGravity, ImageFormat } from 'appwrite';
import {
  Client as ServerClient,
  Users as ServerUsers,
  Storage as ServerStorage,
  Databases as ServerDatabases,
  Teams as ServerTeams,
  Account as ServerAccount,
} from 'node-appwrite';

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
  endpoint: process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || 'https://cloud.appwrite.io/v1',
  projectId: process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || '',
  bucketId: process.env.NEXT_PUBLIC_APPWRITE_BUCKET_ID || 'upque-assets',
  databaseId: process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID || 'upque-realtime',
  cuesCollectionId: process.env.NEXT_PUBLIC_APPWRITE_CUES_COLLECTION_ID || 'cues',
};

export function isAppwriteConfigured(): boolean {
  const pid = APPWRITE_CONFIG.projectId;
  return Boolean(pid && pid !== 'placeholder' && !pid.includes('placeholder'));
}

let _browserClient: Client | null = null;
let _browserAccount: Account | null = null;
let _browserStorage: Storage | null = null;
let _browserDatabases: Databases | null = null;
let _browserTeams: Teams | null = null;

export function getAppwriteBrowser() {
  if (!_browserClient) {
    _browserClient = new Client()
      .setEndpoint(APPWRITE_CONFIG.endpoint)
      .setProject(APPWRITE_CONFIG.projectId || 'upque-dev');
    _browserAccount = new Account(_browserClient);
    _browserStorage = new Storage(_browserClient);
    _browserDatabases = new Databases(_browserClient);
    _browserTeams = new Teams(_browserClient);
  }

  return {
    client: _browserClient,
    account: _browserAccount!,
    storage: _browserStorage!,
    databases: _browserDatabases!,
    teams: _browserTeams!,
  };
}

/**
 * Server-side Appwrite Admin SDK (uses APPWRITE_API_KEY).
 * Call only from Next.js API routes or Server Actions.
 */
export function getAppwriteAdmin(jwt?: string) {
  const client = new ServerClient()
    .setEndpoint(APPWRITE_CONFIG.endpoint)
    .setProject(APPWRITE_CONFIG.projectId || 'upque-dev');

  if (jwt) {
    client.setJWT(jwt);
  } else if (process.env.APPWRITE_API_KEY) {
    client.setKey(process.env.APPWRITE_API_KEY);
  }

  return {
    client,
    account: new ServerAccount(client),
    users: new ServerUsers(client),
    storage: new ServerStorage(client),
    databases: new ServerDatabases(client),
    teams: new ServerTeams(client),
  };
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
  const { client } = getAppwriteBrowser();
  return client.subscribe<T>(channels, (response) => {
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
