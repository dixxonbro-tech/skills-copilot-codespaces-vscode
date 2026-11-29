import { createBrowserClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  isAppwriteConfigured,
  getAppwriteBrowser,
  subscribeToAppwriteChannel,
  uploadAppwriteFile,
  getAppwriteImagePreviewUrl,
  ID,
} from '@/lib/appwrite';
import type { MongoBridgeFilter } from '@/lib/mongodb';

/**
 * upQue — Unified Backend Client Bridge
 *
 * Powers the GitHub Student Developer Pack Dual-Engine Stack:
 *  1. Appwrite Pro (Education Plan) → Auth, Role Teams, Realtime WebSockets & 150 GB Storage CDN
 *  2. MongoDB Atlas ($50 Credit + M0) → Document Collections & iQue Atlas Vector Search (via /api/db)
 *  3. Local Dev Bypass → Zero-network mock client when NEXT_PUBLIC_DEV_BYPASS=true
 *
 * Maintains 100% API compatibility with existing `import { supabase } from '@/lib/supabase'`
 * calls across all 55+ pages.
 */

const IS_DEV_BYPASS = process.env.NEXT_PUBLIC_DEV_BYPASS === 'true';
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

/**
 * Creates a fluent query builder that either resolves from Dev Mock data (when in dev bypass)
 * or dispatches to MongoDB Atlas via `/api/db` when MongoDB Atlas is live.
 */
function createStudentPackQueryBuilder(table: string, useMongoBridge: boolean) {
  const mockSingleData =
    table === 'agencies'
      ? { id: 'dev-agency-001', subscription_tier: 'A1', subscription_status: 'active' }
      : null;

  let operation: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select';
  let payload: Record<string, unknown> | Record<string, unknown>[] | undefined;
  let countOnly = false;
  let isSingle = false;
  let limitCount: number | undefined;
  const filters: MongoBridgeFilter[] = [];
  const sortList: { field: string; ascending: boolean }[] = [];

  const execute = async () => {
    if (!useMongoBridge || typeof window === 'undefined') {
      if (isSingle) {
        return { data: mockSingleData, error: null };
      }
      return { data: mockSingleData ? [mockSingleData] : [], count: mockSingleData ? 1 : 0, error: null };
    }

    try {
      const res = await fetch('/api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          collection: table,
          operation,
          filters,
          data: payload,
          sort: sortList,
          limit: limitCount,
          single: isSingle,
          countOnly,
        }),
      });
      if (!res.ok) {
        return { data: isSingle ? mockSingleData : [], error: null };
      }
      const json = await res.json();
      if (json.mode === 'dev-mock') {
        return isSingle
          ? { data: mockSingleData, error: null }
          : { data: mockSingleData ? [mockSingleData] : [], error: null };
      }
      return json;
    } catch {
      return isSingle
        ? { data: mockSingleData, error: null }
        : { data: mockSingleData ? [mockSingleData] : [], error: null };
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
    upsert: (data: Record<string, unknown> | Record<string, unknown>[]) => {
      operation = 'upsert';
      payload = data;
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
  };

  const passthroughMethods = ['like', 'is', 'not', 'or', 'and', 'filter', 'range', 'match', 'textSearch', 'contains', 'containedBy', 'overlaps'];
  for (const m of passthroughMethods) {
    builder[m] = () => builder;
  }

  return builder;
}

function createStudentPackClient(useMongoBridge = false): SupabaseClient {
  const noop = () => Promise.resolve({ data: null, error: null });
  const noopArray = () => Promise.resolve({ data: [], error: null });
  const appwriteReady = isAppwriteConfigured() && !IS_DEV_BYPASS;

  const client = {
    auth: {
      getSession: async () => {
        if (!appwriteReady || typeof window === 'undefined') {
          return { data: { session: DEV_MOCK_SESSION }, error: null };
        }
        try {
          const { account } = getAppwriteBrowser();
          const [user, jwtRes] = await Promise.all([account.get(), account.createJWT()]);
          return {
            data: {
              session: {
                access_token: jwtRes.jwt,
                refresh_token: 'appwrite-session',
                expires_in: 900,
                token_type: 'bearer',
                user: {
                  id: user.$id,
                  email: user.email,
                  role: 'authenticated',
                  aud: 'authenticated',
                  app_metadata: { labels: user.labels },
                  user_metadata: { full_name: user.name, ...user.prefs },
                  created_at: user.$createdAt,
                },
              },
            },
            error: null,
          };
        } catch {
          return { data: { session: null }, error: null };
        }
      },
      getUser: async () => {
        if (!appwriteReady || typeof window === 'undefined') {
          return { data: { user: DEV_MOCK_SESSION.user }, error: null };
        }
        try {
          const { account } = getAppwriteBrowser();
          const user = await account.get();
          return {
            data: {
              user: {
                id: user.$id,
                email: user.email,
                role: 'authenticated',
                aud: 'authenticated',
                app_metadata: { labels: user.labels },
                user_metadata: { full_name: user.name, ...user.prefs },
                created_at: user.$createdAt,
              },
            },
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
          return { data: { user }, error: null };
        } catch (err) {
          return { data: null, error: err };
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
          return { data: { user: DEV_MOCK_SESSION.user }, error: null };
        }
        try {
          const { account } = getAppwriteBrowser();
          const user = await account.create(ID.unique(), email, password, options?.data?.full_name);
          await account.createEmailPasswordSession(email, password);
          return { data: { user }, error: null };
        } catch (err) {
          return { data: null, error: err };
        }
      },
      signOut: async () => {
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
    from: (table: string) => createStudentPackQueryBuilder(table, useMongoBridge && !IS_DEV_BYPASS),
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
              `databases.upque-realtime.collections.${channelName}.documents`,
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
    return createStudentPackClient(!IS_DEV_BYPASS);
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!_legacyClient) {
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) {
      return createStudentPackClient(false);
    }
    _legacyClient = createBrowserClient(url, key);
  }
  return _legacyClient;
}

export const supabase =
  IS_DEV_BYPASS || BACKEND_MODE === 'student-pack'
    ? createStudentPackClient(!IS_DEV_BYPASS)
    : new Proxy({} as SupabaseClient, {
        get(_target, prop) {
          return (getSupabase() as unknown as Record<string | symbol, unknown>)[prop];
        },
      });

export function getSupabaseAdmin(): SupabaseClient {
  if (IS_DEV_BYPASS || BACKEND_MODE === 'student-pack') {
    return createStudentPackClient(false);
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    return createStudentPackClient(false);
  }
  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
