import 'dart:convert';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:hive_flutter/hive_flutter.dart';
import '../models/vendor.dart';
import '../services/api_service.dart';

const _hiveBoxName = 'vendors_cache';

class VendorsNotifier extends AsyncNotifier<List<Vendor>> {
  @override
  Future<List<Vendor>> build() async {
    return _fetchVendors();
  }

  Future<List<Vendor>> _fetchVendors() async {
    try {
      final raw = await ApiService.getList('vendors');
      final vendors = raw
          .whereType<Map<String, dynamic>>()
          .map(Vendor.fromJson)
          .toList();

      final box = await Hive.openBox<String>(_hiveBoxName);
      await box.put('data', jsonEncode(raw));

      return vendors;
    } catch (_) {
      return _loadFromCache();
    }
  }

  Future<List<Vendor>> _loadFromCache() async {
    final box = await Hive.openBox<String>(_hiveBoxName);
    final raw = box.get('data');
    if (raw == null || raw.isEmpty) return [];
    final list = jsonDecode(raw) as List<dynamic>;
    return list
        .whereType<Map<String, dynamic>>()
        .map(Vendor.fromJson)
        .toList();
  }

  Future<void> refresh() async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(_fetchVendors);
  }

  Future<void> addVendor(Map<String, dynamic> body) async {
    final json = await ApiService.post('vendors', body);
    final newVendor = Vendor.fromJson(json);
    final current = state.valueOrNull ?? [];
    state = AsyncData([newVendor, ...current]);
    _syncCache([newVendor, ...current]);
  }

  Future<void> updateVendor(String id, Map<String, dynamic> body) async {
    final json = await ApiService.patch('vendors', {'id': id, ...body});
    final updated = Vendor.fromJson(json);
    final current = state.valueOrNull ?? [];
    final newList = current.map((v) => v.id == id ? updated : v).toList();
    state = AsyncData(newList);
    _syncCache(newList);
  }

  Future<void> deleteVendor(String id) async {
    await ApiService.delete('vendors', id);
    final current = state.valueOrNull ?? [];
    final newList = current.where((v) => v.id != id).toList();
    state = AsyncData(newList);
    _syncCache(newList);
  }

  Future<void> _syncCache(List<Vendor> vendors) async {
    final box = await Hive.openBox<String>(_hiveBoxName);
    await box.put('data', jsonEncode(vendors.map((v) => v.toJson()).toList()));
  }
}

final vendorsProvider =
    AsyncNotifierProvider<VendorsNotifier, List<Vendor>>(VendorsNotifier.new);
