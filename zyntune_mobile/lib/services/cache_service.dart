import 'package:hive_flutter/hive_flutter.dart';
import 'package:zyntune_mobile/config/constants.dart';

/// Manages offline caching of API data using Hive.
class CacheService {
  // Box references — initialised by [init].
  late final Box<dynamic> _eventsBox;
  late final Box<dynamic> _vendorsBox;
  late final Box<dynamic> _chatBox;
  late final Box<dynamic> _userBox;

  // ── Lifecycle ────────────────────────────────────────────────────────────

  /// Initialises Hive and opens all cache boxes.
  ///
  /// Must be called once before any other method.
  Future<void> init() async {
    await Hive.initFlutter();
    _eventsBox = await Hive.openBox<dynamic>(kHiveBoxEvents);
    _vendorsBox = await Hive.openBox<dynamic>(kHiveBoxVendors);
    _chatBox = await Hive.openBox<dynamic>(kHiveBoxChat);
    _userBox = await Hive.openBox<dynamic>(kHiveBoxUser);
  }

  // ── Events ───────────────────────────────────────────────────────────────

  /// Persists [events] and records the current timestamp.
  Future<void> saveEvents(List<Map<String, dynamic>> events) async {
    await _eventsBox.put('data', events);
    await _eventsBox.put(
      'data${kCacheTimestampSuffix}',
      DateTime.now().millisecondsSinceEpoch,
    );
  }

  /// Returns the cached events list, or an empty list if none stored.
  List<Map<String, dynamic>> getEvents() {
    final raw = _eventsBox.get('data');
    if (raw == null) return [];
    return (raw as List)
        .map((e) => Map<String, dynamic>.from(e as Map))
        .toList();
  }

  // ── Vendors ──────────────────────────────────────────────────────────────

  /// Persists [vendors] and records the current timestamp.
  Future<void> saveVendors(List<Map<String, dynamic>> vendors) async {
    await _vendorsBox.put('data', vendors);
    await _vendorsBox.put(
      'data${kCacheTimestampSuffix}',
      DateTime.now().millisecondsSinceEpoch,
    );
  }

  /// Returns the cached vendors list, or an empty list if none stored.
  List<Map<String, dynamic>> getVendors() {
    final raw = _vendorsBox.get('data');
    if (raw == null) return [];
    return (raw as List)
        .map((e) => Map<String, dynamic>.from(e as Map))
        .toList();
  }

  // ── Chat history ─────────────────────────────────────────────────────────

  /// Persists [messages] to the chat history box.
  Future<void> saveChatHistory(List<Map<String, String>> messages) async {
    await _chatBox.put('history', messages);
    await _chatBox.put(
      'history${kCacheTimestampSuffix}',
      DateTime.now().millisecondsSinceEpoch,
    );
  }

  /// Returns the cached chat history, or an empty list if none stored.
  List<Map<String, String>> getChatHistory() {
    final raw = _chatBox.get('history');
    if (raw == null) return [];
    return (raw as List)
        .map((e) => Map<String, String>.from(e as Map))
        .toList();
  }

  // ── User ─────────────────────────────────────────────────────────────────

  /// Persists [user] profile data.
  Future<void> saveUser(Map<String, dynamic> user) async {
    await _userBox.put('profile', user);
    await _userBox.put(
      'profile${kCacheTimestampSuffix}',
      DateTime.now().millisecondsSinceEpoch,
    );
  }

  /// Returns the cached user profile, or `null` if none stored.
  Map<String, dynamic>? getUser() {
    final raw = _userBox.get('profile');
    if (raw == null) return null;
    return Map<String, dynamic>.from(raw as Map);
  }

  // ── Staleness check ──────────────────────────────────────────────────────

  /// Returns `true` if the cache entry for [key] is older than [maxAge]
  /// or has never been written.
  ///
  /// [key] is the Hive key whose corresponding timestamp is stored at
  /// `key + kCacheTimestampSuffix`.
  bool isStale(Box<dynamic> box, String key, Duration maxAge) {
    final tsKey = '$key$kCacheTimestampSuffix';
    final raw = box.get(tsKey);
    if (raw == null) return true;
    final savedAt = DateTime.fromMillisecondsSinceEpoch(raw as int);
    return DateTime.now().difference(savedAt) > maxAge;
  }

  /// Convenience overload: checks staleness of the events cache.
  bool areEventsCacheStale(Duration maxAge) =>
      isStale(_eventsBox, 'data', maxAge);

  /// Convenience overload: checks staleness of the vendors cache.
  bool areVendorsCacheStale(Duration maxAge) =>
      isStale(_vendorsBox, 'data', maxAge);

  // ── Clear ────────────────────────────────────────────────────────────────

  /// Deletes all entries from all cache boxes.
  Future<void> clearAll() async {
    await Future.wait([
      _eventsBox.clear(),
      _vendorsBox.clear(),
      _chatBox.clear(),
      _userBox.clear(),
    ]);
  }

  /// Clears only the events cache.
  Future<void> clearEvents() => _eventsBox.clear();

  /// Clears only the vendors cache.
  Future<void> clearVendors() => _vendorsBox.clear();
}
