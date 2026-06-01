/// Application-wide constants for Zyntune Mobile.
library;

/// Base URL for the Zyntune REST API.
const String kApiBaseUrl = 'https://zyntune.site/api';

/// Supabase project URL — injected at build time via --dart-define.
const String kSupabaseUrl = String.fromEnvironment(
  'SUPABASE_URL',
  defaultValue: 'YOUR_SUPABASE_URL',
);

/// Supabase anonymous/public key — injected at build time via --dart-define.
const String kSupabaseAnonKey = String.fromEnvironment(
  'SUPABASE_ANON_KEY',
  defaultValue: 'YOUR_ANON_KEY',
);

/// Hive box names for offline caching.
const String kHiveBoxEvents = 'events_cache';
const String kHiveBoxVendors = 'vendors_cache';
const String kHiveBoxChat = 'chat_history';
const String kHiveBoxUser = 'user_cache';

/// Generic cache-timestamp key suffix.
const String kCacheTimestampSuffix = '__ts';
