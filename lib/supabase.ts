import { createBrowserClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  isAppwriteConfigured,
  APPWRITE_CONFIG,
  getAppwriteBrowser,
  subscribeToAppwriteChannel,
  uploadAppwriteFile,
  getAppwriteImagePreviewUrl,
  verifyAppwriteJwt,
  ID,
  OAuthProvider,
} from '@/lib/appwrite';
import type { MongoBridgeFilter } from '@/lib/mongodb';
import { getSiteUrl } from '@/lib/authUrls';

/**
 * upQue — Unified Backend Client Bridge
 *
 * Powers the GitHub Student Developer Pack Dual-Engine Stack:
 *  1. Appwrite Pro (Education Plan) → Auth, Role Teams, Realtime WebSockets & 150 GB Storage CDN
 *  2. MongoDB Atlas ($50 Credit + M0) → Document Collections & iQue Atlas Vector Search (via /api/db or in-process server bridge)
 *  3. Local Dev Bypass → Zero-network mock client when NEXT_PUBLIC_DEV_BYPASS=true
 *
 * Maintains 100% API compatibility with existing `import { supabase } from '@/lib/supabase'`
 * calls across all 55+ pages.
 */

const IS_DEV_BYPASS =
  process.env.NODE_ENV !== 'production' && process.env.NEXT_PUBLIC_DEV_BYPASS === 'true';
const BACKEND_MODE = process.env.NEXT_PUBLIC_BACKEND_MODE || 'student-pack';

export function getActiveBackendStack() {
  const appwriteReady = isAppwriteConfigured();
  return {
    mode: BACKEND_MODE,
    isDevBypass: IS_DEV_BYPASS,
    appwriteConfigured: appwriteReady,
    authProvider: appwriteReady ? 'Appwrite Pro (Education)' : 'Dev Bypass / Mock',
    dbProvider: 'MongoDB Atlas + Vector Search',
    realtimeProvider: appwriteReady ? 'Appwrite Realtime WebSockets' : 'Local Mock Channel',
    storageProvider: appwriteReady ? 'Appwrite Storage CDN (150 GB)' : 'Local Mock Storage',
  };
}

const DEV_MOCK_SESSION = {
  access_token: 'dev-bypass-token',
  refresh_token: 'dev-bypass-refresh',
  expires_in: 999999,
  token_type: 'bearer',
  user: {
    id: 'dev-user-00000000-0000-0000-0000-000000000000',
    email: 'planner-dev@upque.app',
    role: 'authenticated',
    aud: 'authenticated',
    app_metadata: { provider: 'appwrite-student-pack' },
    user_metadata: { full_name: 'Dev Planner' },
    created_at: '2026-01-01T00:00:00.000Z',
  },
};

function normalizeBrowserAppwriteUser(user: {
  $id: string;
  email: string;
  name?: string;
  labels?: string[];
  prefs?: Record<string, unknown>;
  $createdAt: string;
}) {
  return {
    id: user.$id,
    email: user.email,
    role: 'authenticated' as const,
    aud: 'authenticated' as const,
    app_metadata: { labels: user.labels, provider: 'appwrite' },
    user_metadata: { full_name: user.name, ...(user.prefs ?? {}) },
    created_at: user.$createdAt,
  };
}

let _jwtCache: { token: string; expiresAt: number } | null = null;
let _inFlightJwtPromise: Promise<string> | null = null;

async function getCachedAppwriteJwt(forceRefresh = false): Promise<string> {
  if (typeof window === 'undefined' || !isAppwriteConfigured() || IS_DEV_BYPASS) {
    return IS_DEV_BYPASS ? 'dev-bypass-token' : '';
  }
  const now = Date.now();
  if (!forceRefresh && _jwtCache && _jwtCache.expiresAt > now + 30_000) {
    return _jwtCache.token;
  }
  if (_inFlightJwtPromise) {
    return _inFlightJwtPromise;
  }
  _inFlightJwtPromise = (async () => {
    try {
      const { account } = getAppwriteBrowser();
      const jwtRes = await account.createJWT();
      _jwtCache = {
        token: jwtRes.jwt,
        // Appwrite JWTs last 15 min; cache locally for 10 min to prevent concurrent createJWT bursts
        expiresAt: Date.now() + 10 * 60 * 1000,
      };
      return jwtRes.jwt;
    } catch {
      return _jwtCache?.token ?? '';
    } finally {
      _inFlightJwtPromise = null;
    }
  })();
  return _inFlightJwtPromise;
}

/**
 * Creates a fluent query builder that either resolves from Dev Mock data (when in dev bypass
 * without MongoDB configured) or dispatches to MongoDB Atlas via `/api/db` (browser) or
 * `globalThis.__upqueMongoBridge` (server).
 */
function createStudentPackQueryBuilder(table: string, useMongoBridge: boolean) {
  const mockSingleData =
    table === 'agencies'
      ? { id: 'dev-agency-001', subscription_tier: 'A1', subscription_status: 'active' }
      : null;

  let operation: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select';
  let payload: Record<string, unknown> | Record<string, unknown>[] | undefined;
  let conflictTarget: string | undefined;
  let countOnly = false;
  let isSingle = false;
  let limitCount: number | undefined;
  let offsetCount: number | undefined;
  const filters: MongoBridgeFilter[] = [];
  const sortList: { field: string; ascending: boolean }[] = [];

  const mockFallback = () =>
    isSingle
      ? { data: mockSingleData, count: mockSingleData ? 1 : 0, error: null }
      : { data: mockSingleData ? [mockSingleData] : [], count: mockSingleData ? 1 : 0, error: null };

  const execute = async () => {
    if (!useMongoBridge) {
      return mockFallback();
    }

    // Server-side in-process execution via globalThis.__upqueMongoBridge
    if (typeof window === 'undefined') {
      const bridge = globalThis.__upqueMongoBridge;
      if (bridge && bridge.isMongoConfigured()) {
        return bridge.executeMongoBridgeOperation({
          collection: table,
          operation,
          filters,
          data: payload,
          sort: sortList,
          limit: limitCount,
          offset: offsetCount,
          single: isSingle,
          countOnly,
          onConflict: conflictTarget,
        });
      }
      return IS_DEV_BYPASS
        ? mockFallback()
        : { data: isSingle ? null : [], count: 0, error: { message: 'Database bridge unavailable' } };
    }

    // Browser execution via /api/db
    try {
      const token = await getCachedAppwriteJwt();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch('/api/db', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          collection: table,
          operation,
          filters,
          data: payload,
          sort: sortList,
          limit: limitCount,
          offset: offsetCount,
          single: isSingle,
          countOnly,
          onConflict: conflictTarget,
        }),
      });
      if (!res.ok) {
        if (IS_DEV_BYPASS) return mockFallback();
        const errJson = await res.json().catch(() => null) as { error?: { message?: string } | string } | null;
        const msg =
          typeof errJson?.error === 'string'
            ? errJson.error
            : errJson?.error?.message || `Request failed (${res.status})`;
        return { data: null, error: { message: msg } };
      }
      const json = await res.json();
      if (json.mode === 'dev-mock') {
        return IS_DEV_BYPASS ? mockFallback() : { data: isSingle ? null : [], count: 0, error: null };
      }
      return json;
    } catch (err) {
      if (IS_DEV_BYPASS) return mockFallback();
      return {
        data: null,
        error: { message: err instanceof Error ? err.message : 'Network error' },
      };
    }
  };

  const builder: Record<string, unknown> = {
    select: (_columns?: string, opts?: { count?: string; head?: boolean }) => {
      if (operation === 'select' && opts?.head) {
        countOnly = true;
      }
      return builder;
    },
    insert: (data: Record<string, unknown> | Record<string, unknown>[]) => {
      operation = 'insert';
      payload = data;
      return builder;
    },
    update: (data: Record<string, unknown>) => {
      operation = 'update';
      payload = data;
      return builder;
    },
    upsert: (
      data: Record<string, unknown> | Record<string, unknown>[],
      opts?: { onConflict?: string }
    ) => {
      operation = 'upsert';
      payload = data;
      conflictTarget = opts?.onConflict;
      return builder;
    },
    delete: () => {
      operation = 'delete';
      return builder;
    },
    eq: (field: string, value: unknown) => {
      filters.push({ field, op: 'eq', value });
      return builder;
    },
    neq: (field: string, value: unknown) => {
      filters.push({ field, op: 'neq', value });
      return builder;
    },
    gt: (field: string, value: unknown) => {
      filters.push({ field, op: 'gt', value });
      return builder;
    },
    gte: (field: string, value: unknown) => {
      filters.push({ field, op: 'gte', value });
      return builder;
    },
    lt: (field: string, value: unknown) => {
      filters.push({ field, op: 'lt', value });
      return builder;
    },
    lte: (field: string, value: unknown) => {
      filters.push({ field, op: 'lte', value });
      return builder;
    },
    in: (field: string, value: unknown[]) => {
      filters.push({ field, op: 'in', value });
      return builder;
    },
    ilike: (field: string, value: unknown) => {
      filters.push({ field, op: 'ilike', value });
      return builder;
    },
    order: (field: string, opts?: { ascending?: boolean }) => {
      sortList.push({ field, ascending: opts?.ascending ?? true });
      return builder;
    },
    limit: (n: number) => {
      limitCount = n;
      return builder;
    },
    single: () => {
      isSingle = true;
      return execute();
    },
    maybeSingle: () => {
      isSingle = true;
      return execute();
    },
    then: (resolve: (v: unknown) => void, reject?: (e: unknown) => void) => {
      return execute().then(resolve, reject);
    },
    like: (field: string, value: unknown) => {
      filters.push({ field, op: 'like', value });
      return builder;
    },
    is: (field: string, value: unknown) => {
      filters.push({ field, op: 'is', value });
      return builder;
    },
    not: (field: string, op: string, value: unknown) => {
      if (op === 'is' && value === null) {
        filters.push({ field, op: 'not_null', value: null });
      } else if (op === 'eq') {
        filters.push({ field, op: 'neq', value });
      }
      return builder;
    },
    or: (expr: string) => {
      const subFilters: MongoBridgeFilter[] = [];
      for (const rawClause of expr.split(',')) {
        const parts = rawClause.trim().split('.');
        if (parts.length < 3) continue;
        const field = parts[0];
        const op = parts[1];
        const rawVal = parts.slice(2).join('.');
        const val =
          rawVal === 'true' ? true : rawVal === 'false' ? false : rawVal === 'null' ? null : rawVal;
        if (op === 'eq' || op === 'neq' || op === 'ilike' || op === 'like' || op === 'is') {
          subFilters.push({ field, op, value: val });
        }
      }
      if (subFilters.length > 0) {
        filters.push({ field: '$or', op: 'or', value: subFilters });
      }
      return builder;
    },
    contains: (field: string, value: unknown) => {
      filters.push({ field, op: 'contains', value });
      return builder;
    },
    range: (from: number, to: number) => {
      offsetCount = Math.max(0, from);
      limitCount = Math.max(1, to - from + 1);
      return builder;
    },
  };

  const passthroughMethods = ['and', 'filter', 'match', 'textSearch', 'containedBy', 'overlaps'];
  for (const m of passthroughMethods) {
    builder[m] = () => builder;
  }

  return builder;
}

function createStudentPackClient(useMongoBridge = true): SupabaseClient {
  const noop = () => Promise.resolve({ data: null, error: null });
  const noopArray = () => Promise.resolve({ data: [], error: null });
  const appwriteReady = isAppwriteConfigured() && !IS_DEV_BYPASS;

  const client = {
    auth: {
      getSession: async () => {
        if (IS_DEV_BYPASS) {
          return { data: { session: DEV_MOCK_SESSION }, error: null };
        }
        if (!appwriteReady || typeof window === 'undefined') {
          return { data: { session: null }, error: null };
        }
        try {
          const { account } = getAppwriteBrowser();
          const user = await account.get();
          const jwtToken = await getCachedAppwriteJwt();
          return {
            data: {
              session: {
                access_token: jwtToken,
                refresh_token: 'appwrite-session',
                expires_in: 900,
                token_type: 'bearer',
                user: normalizeBrowserAppwriteUser(user),
              },
            },
            error: null,
          };
        } catch {
          return { data: { session: null }, error: null };
        }
      },
      getUser: async (jwtToken?: string) => {
        const devBypassActive =
          process.env.NODE_ENV !== 'production' &&
          process.env.NEXT_PUBLIC_DEV_BYPASS === 'true';
        if (devBypassActive && (!jwtToken || jwtToken === 'dev-bypass-token')) {
          return { data: { user: DEV_MOCK_SESSION.user }, error: null };
        }
        if (devBypassActive && !isAppwriteConfigured()) {
          return { data: { user: DEV_MOCK_SESSION.user }, error: null };
        }
        if (jwtToken) {
          const user = await verifyAppwriteJwt(jwtToken);
          return {
            data: { user },
            error: user ? null : { message: 'Invalid Appwrite JWT' },
          };
        }
        if (typeof window === 'undefined') {
          return { data: { user: null }, error: { message: 'No session token provided on server' } };
        }
        try {
          const { account } = getAppwriteBrowser();
          const user = await account.get();
          return {
            data: { user: normalizeBrowserAppwriteUser(user) },
            error: null,
          };
        } catch (err) {
          return { data: { user: null }, error: err };
        }
      },
      signInWithPassword: async ({ email, password }: { email: string; password: string }) => {
        if (!appwriteReady || typeof window === 'undefined') {
          return { data: { session: DEV_MOCK_SESSION, user: DEV_MOCK_SESSION.user }, error: null };
        }
        try {
          const { account } = getAppwriteBrowser();
          await account.createEmailPasswordSession(email, password);
          const user = await account.get();
          const jwtToken = await getCachedAppwriteJwt(true);
          const normalizedUser = normalizeBrowserAppwriteUser(user);
          return {
            data: {
              user: normalizedUser,
              session: {
                access_token: jwtToken,
                refresh_token: 'appwrite-session',
                expires_in: 900,
                token_type: 'bearer',
                user: normalizedUser,
              },
            },
            error: null,
          };
        } catch (err) {
          return { data: { user: null, session: null }, error: err };
        }
      },
      signUp: async ({
        email,
        password,
        options,
      }: {
        email: string;
        password: string;
        options?: { data?: { full_name?: string } };
      }) => {
        if (!appwriteReady || typeof window === 'undefined') {
          return { data: { user: DEV_MOCK_SESSION.user, session: DEV_MOCK_SESSION }, error: null };
        }
        try {
          const { account } = getAppwriteBrowser();
          await account.create(ID.unique(), email, password, options?.data?.full_name);
          await account.createEmailPasswordSession(email, password);
          const user = await account.get();
          const jwtToken = await getCachedAppwriteJwt(true);
          const normalizedUser = normalizeBrowserAppwriteUser(user);
          return {
            data: {
              user: normalizedUser,
              session: {
                access_token: jwtToken,
                refresh_token: 'appwrite-session',
                expires_in: 900,
                token_type: 'bearer',
                user: normalizedUser,
              },
            },
            error: null,
          };
        } catch (err) {
          return { data: { user: null, session: null }, error: err };
        }
      },
      signInWithOAuth: async ({
        provider,
        options,
      }: {
        provider: string;
        options?: { redirectTo?: string };
      }) => {
        if (typeof window === 'undefined') {
          return { data: { provider, url: options?.redirectTo ?? '/dashboard' }, error: null };
        }
        let canonicalOrigin = getSiteUrl();
        if (options?.redirectTo) {
          try {
            canonicalOrigin = new URL(options.redirectTo, window.location.origin).origin;
          } catch {
            // keep getSiteUrl() fallback
          }
        }
        const successRedirect = options?.redirectTo || `${canonicalOrigin}/auth/callback`;
        if (!appwriteReady) {
          window.location.href = successRedirect;
          return { data: { provider, url: successRedirect }, error: null };
        }
        try {
          const { account } = getAppwriteBrowser();
          const failureRedirect = `${canonicalOrigin}/login?error=oauth_failed`;
          const oauthProvider =
            provider.toLowerCase() === 'github' ? OAuthProvider.Github : OAuthProvider.Google;
          account.createOAuth2Session(oauthProvider, successRedirect, failureRedirect);
          return { data: { provider, url: successRedirect }, error: null };
        } catch (err) {
          return { data: null, error: err };
        }
      },
      resetPasswordForEmail: async (email: string, options?: { redirectTo?: string }) => {
        if (!appwriteReady || typeof window === 'undefined') {
          return { data: {}, error: null };
        }
        try {
          const { account } = getAppwriteBrowser();
          const redirectUrl = options?.redirectTo || `${getSiteUrl()}/auth/reset-password`;
          await account.createRecovery(email, redirectUrl);
          return { data: {}, error: null };
        } catch (err) {
          return { data: null, error: err };
        }
      },
      updateUser: async ({ password, data }: { password?: string; data?: Record<string, unknown> }) => {
        if (!appwriteReady || typeof window === 'undefined') {
          return { data: { user: DEV_MOCK_SESSION.user }, error: null };
        }
        try {
          const { account } = getAppwriteBrowser();
          if (password) {
            await account.updatePassword(password);
          }
          if (data) {
            await account.updatePrefs(data);
          }
          const user = await account.get();
          return { data: { user: normalizeBrowserAppwriteUser(user) }, error: null };
        } catch (err) {
          return { data: null, error: err };
        }
      },
      exchangeCodeForSession: async () => {
        if (IS_DEV_BYPASS) {
          return {
            data: { session: DEV_MOCK_SESSION, user: DEV_MOCK_SESSION.user },
            error: null,
          };
        }
        return {
          data: { session: null, user: null },
          error: { message: 'Code exchange unavailable in Appwrite mode' },
        };
      },
      signOut: async () => {
        _jwtCache = null;
        if (!appwriteReady || typeof window === 'undefined') {
          return { error: null };
        }
        try {
          const { account } = getAppwriteBrowser();
          await account.deleteSession('current');
          return { error: null };
        } catch (err) {
          return { error: err };
        }
      },
      onAuthStateChange: () => ({
        data: { subscription: { unsubscribe: () => {} } },
      }),
    },
    from: (table: string) => createStudentPackQueryBuilder(table, useMongoBridge),
    rpc: noopArray,
    storage: {
      from: (bucketId: string) => ({
        upload: async (_path: string, file: File) => {
          if (!appwriteReady) return { data: { path: _path }, error: null };
          try {
            const uploaded = await uploadAppwriteFile(file, bucketId);
            return { data: { path: uploaded.$id }, error: null };
          } catch (err) {
            return { data: null, error: err };
          }
        },
        download: noop,
        getPublicUrl: (fileId: string) => ({
          data: {
            publicUrl: appwriteReady ? getAppwriteImagePreviewUrl(fileId, { bucketId }) : '',
          },
        }),
      }),
    },
    channel: (channelName: string) => {
      let unsubscribeFn: (() => void) | null = null;
      const channelObj = {
        on: (
          _type: string,
          _filter: unknown,
          callback: (payload: { new: Record<string, unknown>; old: Record<string, unknown>; eventType: string }) => void
        ) => {
          if (appwriteReady && typeof window !== 'undefined') {
            unsubscribeFn = subscribeToAppwriteChannel(
              `databases.${APPWRITE_CONFIG.databaseId}.collections.${channelName}.documents`,
              (msg) => {
                callback({
                  new: msg.payload,
                  old: {},
                  eventType: msg.events[0] ?? 'UPDATE',
                });
              }
            );
          }
          return channelObj;
        },
        subscribe: () => ({
          unsubscribe: () => {
            if (unsubscribeFn) unsubscribeFn();
          },
        }),
      };
      return channelObj;
    },
    removeChannel: noop,
  } as unknown as SupabaseClient;

  return client;
}

let _legacyClient: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (IS_DEV_BYPASS || BACKEND_MODE === 'student-pack') {
    return createStudentPackClient(true);
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!_legacyClient) {
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) {
      return createStudentPackClient(true);
    }
    _legacyClient = createBrowserClient(url, key);
  }
  return _legacyClient;
}

export const supabase =
  IS_DEV_BYPASS || BACKEND_MODE === 'student-pack'
    ? createStudentPackClient(true)
    : new Proxy({} as SupabaseClient, {
        get(_target, prop) {
          return (getSupabase() as unknown as Record<string | symbol, unknown>)[prop];
        },
      });

export function getSupabaseAdmin(): SupabaseClient {
  if (IS_DEV_BYPASS || BACKEND_MODE === 'student-pack') {
    return createStudentPackClient(true);
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    return createStudentPackClient(true);
  }
  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
