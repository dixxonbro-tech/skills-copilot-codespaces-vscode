import 'dart:convert';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:hive_flutter/hive_flutter.dart';
import '../models/event.dart';
import '../services/api_service.dart';

const _hiveBoxName = 'events_cache';

class EventsNotifier extends AsyncNotifier<List<Event>> {
  @override
  Future<List<Event>> build() async {
    return _fetchEvents();
  }

  Future<List<Event>> _fetchEvents() async {
    try {
      final raw = await ApiService.getList('events');
      final events = raw
          .whereType<Map<String, dynamic>>()
          .map(Event.fromJson)
          .toList();

      // Persist to Hive cache
      final box = await Hive.openBox<String>(_hiveBoxName);
      await box.put('data', jsonEncode(raw));

      return events;
    } catch (_) {
      // Fall back to Hive cache on network error
      return _loadFromCache();
    }
  }

  Future<List<Event>> _loadFromCache() async {
    final box = await Hive.openBox<String>(_hiveBoxName);
    final raw = box.get('data');
    if (raw == null || raw.isEmpty) return [];
    final list = jsonDecode(raw) as List<dynamic>;
    return list
        .whereType<Map<String, dynamic>>()
        .map(Event.fromJson)
        .toList();
  }

  Future<void> refresh() async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(_fetchEvents);
  }

  Future<void> addEvent(Map<String, dynamic> body) async {
    final json = await ApiService.post('events', body);
    final newEvent = Event.fromJson(json);
    final current = state.valueOrNull ?? [];
    state = AsyncData([newEvent, ...current]);
    _syncCache([newEvent, ...current]);
  }

  Future<void> updateEvent(String id, Map<String, dynamic> body) async {
    final json = await ApiService.patch('events', {'id': id, ...body});
    final updated = Event.fromJson(json);
    final current = state.valueOrNull ?? [];
    final newList = current.map((e) => e.id == id ? updated : e).toList();
    state = AsyncData(newList);
    _syncCache(newList);
  }

  Future<void> deleteEvent(String id) async {
    await ApiService.delete('events', id);
    final current = state.valueOrNull ?? [];
    final newList = current.where((e) => e.id != id).toList();
    state = AsyncData(newList);
    _syncCache(newList);
  }

  Future<void> _syncCache(List<Event> events) async {
    final box = await Hive.openBox<String>(_hiveBoxName);
    await box.put('data', jsonEncode(events.map((e) => e.toJson()).toList()));
  }
}

final eventsProvider =
    AsyncNotifierProvider<EventsNotifier, List<Event>>(EventsNotifier.new);
