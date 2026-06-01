import 'dart:convert';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:hive_flutter/hive_flutter.dart';
import '../models/crm_contact.dart';
import '../services/api_service.dart';

const _hiveBoxName = 'crm_cache';

class CrmNotifier extends AsyncNotifier<List<CrmContact>> {
  @override
  Future<List<CrmContact>> build() async {
    return _fetchContacts();
  }

  Future<List<CrmContact>> _fetchContacts() async {
    try {
      final raw = await ApiService.getList('crm');
      final contacts = raw
          .whereType<Map<String, dynamic>>()
          .map(CrmContact.fromJson)
          .toList();

      final box = await Hive.openBox<String>(_hiveBoxName);
      await box.put('data', jsonEncode(raw));

      return contacts;
    } catch (_) {
      return _loadFromCache();
    }
  }

  Future<List<CrmContact>> _loadFromCache() async {
    final box = await Hive.openBox<String>(_hiveBoxName);
    final raw = box.get('data');
    if (raw == null || raw.isEmpty) return [];
    final list = jsonDecode(raw) as List<dynamic>;
    return list
        .whereType<Map<String, dynamic>>()
        .map(CrmContact.fromJson)
        .toList();
  }

  Future<void> refresh() async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(_fetchContacts);
  }

  Future<void> addContact(Map<String, dynamic> body) async {
    final json = await ApiService.post('crm', body);
    final newContact = CrmContact.fromJson(json);
    final current = state.valueOrNull ?? [];
    state = AsyncData([newContact, ...current]);
    _syncCache([newContact, ...current]);
  }

  Future<void> updateContact(String id, Map<String, dynamic> body) async {
    final json = await ApiService.patch('crm', {'id': id, ...body});
    final updated = CrmContact.fromJson(json);
    final current = state.valueOrNull ?? [];
    final newList = current.map((c) => c.id == id ? updated : c).toList();
    state = AsyncData(newList);
    _syncCache(newList);
  }

  Future<void> deleteContact(String id) async {
    await ApiService.delete('crm', id);
    final current = state.valueOrNull ?? [];
    final newList = current.where((c) => c.id != id).toList();
    state = AsyncData(newList);
    _syncCache(newList);
  }

  Future<void> _syncCache(List<CrmContact> contacts) async {
    final box = await Hive.openBox<String>(_hiveBoxName);
    await box.put(
        'data', jsonEncode(contacts.map((c) => c.toJson()).toList()));
  }
}

final crmProvider =
    AsyncNotifierProvider<CrmNotifier, List<CrmContact>>(CrmNotifier.new);
