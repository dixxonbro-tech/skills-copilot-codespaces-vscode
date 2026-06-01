import 'package:dio/dio.dart';
import 'package:zyntune_mobile/config/constants.dart';
import 'package:zyntune_mobile/services/auth_service.dart';

// ---------------------------------------------------------------------------
// Custom exception
// ---------------------------------------------------------------------------

/// Represents a normalised API error returned from the Zyntune backend.
class ApiException implements Exception {
  const ApiException({required this.message, this.statusCode});

  final String message;
  final int? statusCode;

  @override
  String toString() => 'ApiException($statusCode): $message';
}

// ---------------------------------------------------------------------------
// ApiService
// ---------------------------------------------------------------------------

/// HTTP client for the Zyntune REST API.
///
/// All methods follow the API contract exactly:
/// - PATCH requests include `id` in the **body**, not the URL.
/// - DELETE requests pass `id` as a **query parameter**, not in the body.
class ApiService {
  ApiService(this._auth) {
    _dio = _createDio();
  }

  final AuthService _auth;
  late final Dio _dio;

  // ── Dio factory ──────────────────────────────────────────────────────────

  Dio _createDio() {
    final dio = Dio(
      BaseOptions(
        baseUrl: kApiBaseUrl,
        connectTimeout: const Duration(seconds: 10),
        receiveTimeout: const Duration(seconds: 30),
        contentType: 'application/json',
        responseType: ResponseType.json,
      ),
    );

    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (RequestOptions options, RequestInterceptorHandler handler) {
          final token = _auth.getAccessToken();
          if (token != null && token.isNotEmpty) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          handler.next(options);
        },
        onError: (DioException error, ErrorInterceptorHandler handler) {
          handler.next(error);
        },
      ),
    );

    return dio;
  }

  // ── Internal helpers ─────────────────────────────────────────────────────

  Future<dynamic> _get(
    String path, {
    Map<String, dynamic>? queryParameters,
  }) async {
    try {
      final response = await _dio.get<dynamic>(
        path,
        queryParameters: queryParameters,
      );
      return response.data;
    } on DioException catch (e) {
      throw _toApiException(e);
    }
  }

  Future<dynamic> _post(String path, Map<String, dynamic> body) async {
    try {
      final response = await _dio.post<dynamic>(path, data: body);
      return response.data;
    } on DioException catch (e) {
      throw _toApiException(e);
    }
  }

  Future<dynamic> _patch(String path, Map<String, dynamic> body) async {
    try {
      final response = await _dio.patch<dynamic>(path, data: body);
      return response.data;
    } on DioException catch (e) {
      throw _toApiException(e);
    }
  }

  Future<void> _delete(
    String path, {
    required Map<String, dynamic> queryParameters,
  }) async {
    try {
      await _dio.delete<dynamic>(path, queryParameters: queryParameters);
    } on DioException catch (e) {
      throw _toApiException(e);
    }
  }

  ApiException _toApiException(DioException e) {
    final statusCode = e.response?.statusCode;
    final dynamic data = e.response?.data;
    final message = (data is Map<String, dynamic>)
        ? (data['message'] as String? ?? e.message ?? 'Unknown error')
        : (e.message ?? 'Unknown error');
    return ApiException(message: message, statusCode: statusCode);
  }

  // ── Events ───────────────────────────────────────────────────────────────

  /// Fetch all events or a single event by [id].
  Future<List<Map<String, dynamic>>> getEvents({String? id}) async {
    final params = <String, dynamic>{};
    if (id != null) params['id'] = id;
    final data = await _get('/events', queryParameters: params.isEmpty ? null : params);
    if (data is List) {
      return data.cast<Map<String, dynamic>>();
    }
    return [data as Map<String, dynamic>];
  }

  /// Create a new event with [body].
  Future<Map<String, dynamic>> createEvent(Map<String, dynamic> body) async {
    final data = await _post('/events', body);
    return data as Map<String, dynamic>;
  }

  /// Update an event — [body] must include `"id"`.
  Future<Map<String, dynamic>> updateEvent(Map<String, dynamic> body) async {
    final data = await _patch('/events', body);
    return data as Map<String, dynamic>;
  }

  /// Delete an event by [id] (passed as query parameter).
  Future<void> deleteEvent(String id) async {
    await _delete('/events', queryParameters: {'id': id});
  }

  // ── Vendors ──────────────────────────────────────────────────────────────

  Future<List<Map<String, dynamic>>> getVendors({String? id}) async {
    final params = <String, dynamic>{};
    if (id != null) params['id'] = id;
    final data = await _get('/vendors', queryParameters: params.isEmpty ? null : params);
    if (data is List) return data.cast<Map<String, dynamic>>();
    return [data as Map<String, dynamic>];
  }

  Future<Map<String, dynamic>> createVendor(Map<String, dynamic> body) async {
    final data = await _post('/vendors', body);
    return data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> updateVendor(Map<String, dynamic> body) async {
    final data = await _patch('/vendors', body);
    return data as Map<String, dynamic>;
  }

  Future<void> deleteVendor(String id) async {
    await _delete('/vendors', queryParameters: {'id': id});
  }

  // ── CRM ──────────────────────────────────────────────────────────────────

  Future<List<Map<String, dynamic>>> getCrmContacts({String? id}) async {
    final params = <String, dynamic>{};
    if (id != null) params['id'] = id;
    final data = await _get('/crm', queryParameters: params.isEmpty ? null : params);
    if (data is List) return data.cast<Map<String, dynamic>>();
    return [data as Map<String, dynamic>];
  }

  Future<Map<String, dynamic>> createCrmContact(
    Map<String, dynamic> body,
  ) async {
    final data = await _post('/crm', body);
    return data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> updateCrmContact(
    Map<String, dynamic> body,
  ) async {
    final data = await _patch('/crm', body);
    return data as Map<String, dynamic>;
  }

  Future<void> deleteCrmContact(String id) async {
    await _delete('/crm', queryParameters: {'id': id});
  }

  // ── Financials ───────────────────────────────────────────────────────────

  Future<List<Map<String, dynamic>>> getFinancials({String? id}) async {
    final params = <String, dynamic>{};
    if (id != null) params['id'] = id;
    final data = await _get('/financials', queryParameters: params.isEmpty ? null : params);
    if (data is List) return data.cast<Map<String, dynamic>>();
    return [data as Map<String, dynamic>];
  }

  Future<Map<String, dynamic>> createFinancialRecord(
    Map<String, dynamic> body,
  ) async {
    final data = await _post('/financials', body);
    return data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> updateFinancialRecord(
    Map<String, dynamic> body,
  ) async {
    final data = await _patch('/financials', body);
    return data as Map<String, dynamic>;
  }

  Future<void> deleteFinancialRecord(String id) async {
    await _delete('/financials', queryParameters: {'id': id});
  }

  // ── Contracts ────────────────────────────────────────────────────────────

  Future<List<Map<String, dynamic>>> getContracts({String? id}) async {
    final params = <String, dynamic>{};
    if (id != null) params['id'] = id;
    final data = await _get('/contracts', queryParameters: params.isEmpty ? null : params);
    if (data is List) return data.cast<Map<String, dynamic>>();
    return [data as Map<String, dynamic>];
  }

  Future<Map<String, dynamic>> createContract(
    Map<String, dynamic> body,
  ) async {
    final data = await _post('/contracts', body);
    return data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> updateContract(
    Map<String, dynamic> body,
  ) async {
    final data = await _patch('/contracts', body);
    return data as Map<String, dynamic>;
  }

  Future<void> deleteContract(String id) async {
    await _delete('/contracts', queryParameters: {'id': id});
  }

  // ── Inventory ────────────────────────────────────────────────────────────

  Future<List<Map<String, dynamic>>> getInventory({String? id}) async {
    final params = <String, dynamic>{};
    if (id != null) params['id'] = id;
    final data = await _get('/inventory', queryParameters: params.isEmpty ? null : params);
    if (data is List) return data.cast<Map<String, dynamic>>();
    return [data as Map<String, dynamic>];
  }

  Future<Map<String, dynamic>> createInventoryItem(
    Map<String, dynamic> body,
  ) async {
    final data = await _post('/inventory', body);
    return data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> updateInventoryItem(
    Map<String, dynamic> body,
  ) async {
    final data = await _patch('/inventory', body);
    return data as Map<String, dynamic>;
  }

  Future<void> deleteInventoryItem(String id) async {
    await _delete('/inventory', queryParameters: {'id': id});
  }

  // ── Tasks ────────────────────────────────────────────────────────────────

  Future<List<Map<String, dynamic>>> getTasks({String? id}) async {
    final params = <String, dynamic>{};
    if (id != null) params['id'] = id;
    final data = await _get('/tasks', queryParameters: params.isEmpty ? null : params);
    if (data is List) return data.cast<Map<String, dynamic>>();
    return [data as Map<String, dynamic>];
  }

  Future<Map<String, dynamic>> createTask(Map<String, dynamic> body) async {
    final data = await _post('/tasks', body);
    return data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> updateTask(Map<String, dynamic> body) async {
    final data = await _patch('/tasks', body);
    return data as Map<String, dynamic>;
  }

  Future<void> deleteTask(String id) async {
    await _delete('/tasks', queryParameters: {'id': id});
  }

  // ── Analytics ────────────────────────────────────────────────────────────

  /// Returns aggregate analytics data.
  Future<Map<String, dynamic>> getAnalytics() async {
    final data = await _get('/analytics');
    return data as Map<String, dynamic>;
  }

  // ── Calendar ─────────────────────────────────────────────────────────────

  /// Returns calendar events for [month] formatted as `YYYY-MM`.
  Future<List<Map<String, dynamic>>> getCalendar(String month) async {
    final data = await _get('/calendar', queryParameters: {'month': month});
    if (data is List) return data.cast<Map<String, dynamic>>();
    return [data as Map<String, dynamic>];
  }
}
