import 'dart:convert';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:hive_flutter/hive_flutter.dart';
import '../models/ledger_item.dart';
import '../services/api_service.dart';

const _hiveBoxName = 'financials_cache';

class FinancialsNotifier extends AsyncNotifier<List<LedgerItem>> {
  @override
  Future<List<LedgerItem>> build() async {
    return _fetchItems();
  }

  Future<List<LedgerItem>> _fetchItems() async {
    try {
      final raw = await ApiService.getList('financials');
      final items = raw
          .whereType<Map<String, dynamic>>()
          .map(LedgerItem.fromJson)
          .toList();

      final box = await Hive.openBox<String>(_hiveBoxName);
      await box.put('data', jsonEncode(raw));

      return items;
    } catch (_) {
      return _loadFromCache();
    }
  }

  Future<List<LedgerItem>> _loadFromCache() async {
    final box = await Hive.openBox<String>(_hiveBoxName);
    final raw = box.get('data');
    if (raw == null || raw.isEmpty) return [];
    final list = jsonDecode(raw) as List<dynamic>;
    return list
        .whereType<Map<String, dynamic>>()
        .map(LedgerItem.fromJson)
        .toList();
  }

  Future<void> refresh() async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(_fetchItems);
  }

  Future<void> addItem(Map<String, dynamic> body) async {
    final json = await ApiService.post('financials', body);
    final newItem = LedgerItem.fromJson(json);
    final current = state.valueOrNull ?? [];
    state = AsyncData([newItem, ...current]);
    _syncCache([newItem, ...current]);
  }

  Future<void> updateItem(String id, Map<String, dynamic> body) async {
    final json = await ApiService.patch('financials', {'id': id, ...body});
    final updated = LedgerItem.fromJson(json);
    final current = state.valueOrNull ?? [];
    final newList = current.map((i) => i.id == id ? updated : i).toList();
    state = AsyncData(newList);
    _syncCache(newList);
  }

  Future<void> deleteItem(String id) async {
    await ApiService.delete('financials', id);
    final current = state.valueOrNull ?? [];
    final newList = current.where((i) => i.id != id).toList();
    state = AsyncData(newList);
    _syncCache(newList);
  }

  Future<void> _syncCache(List<LedgerItem> items) async {
    final box = await Hive.openBox<String>(_hiveBoxName);
    await box.put('data', jsonEncode(items.map((i) => i.toJson()).toList()));
  }

  // ── Computed helpers ───────────────────────────────────────────────────────

  double get totalIncome {
    final items = state.valueOrNull ?? [];
    return items
        .where((i) => i.type == 'income' && i.status != 'cancelled')
        .fold(0.0, (sum, i) => sum + i.amount);
  }

  double get totalExpenses {
    final items = state.valueOrNull ?? [];
    return items
        .where((i) => i.type == 'expense' && i.status != 'cancelled')
        .fold(0.0, (sum, i) => sum + i.amount);
  }

  double get profit => totalIncome - totalExpenses;
}

final financialsProvider =
    AsyncNotifierProvider<FinancialsNotifier, List<LedgerItem>>(
        FinancialsNotifier.new);
