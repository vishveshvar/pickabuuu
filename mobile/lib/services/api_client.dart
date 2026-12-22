import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../config/app_config.dart';

/// Thrown for any failed API call; [message] is safe to show to the user.
class ApiException implements Exception {
  final String message;
  ApiException(this.message);
  @override
  String toString() => message;
}

/// Singleton HTTP client. Adds the JWT automatically and unwraps the backend's
/// `{ data: ... }` envelope so callers get the payload directly.
class ApiClient {
  ApiClient._internal() {
    _dio = Dio(BaseOptions(
      baseUrl: AppConfig.baseUrl,
      connectTimeout: const Duration(seconds: 15),
      receiveTimeout: const Duration(seconds: 20),
      headers: {'Content-Type': 'application/json'},
    ));
    _dio.interceptors.add(InterceptorsWrapper(
      onRequest: (options, handler) async {
        options.baseUrl = AppConfig.baseUrl;
        final token = await readToken();
        if (token != null && token.isNotEmpty) {
          options.headers['Authorization'] = 'Bearer $token';
        }
        handler.next(options);
      },
    ));
  }

  static final ApiClient instance = ApiClient._internal();

  late final Dio _dio;
  final FlutterSecureStorage _storage = const FlutterSecureStorage();
  static const String _tokenKey = 'pickabuuu_token';

  Future<void> saveToken(String token) => _storage.write(key: _tokenKey, value: token);
  Future<String?> readToken() => _storage.read(key: _tokenKey);
  Future<void> clearToken() => _storage.delete(key: _tokenKey);

  dynamic _unwrap(Response r) {
    final body = r.data;
    if (body is Map && body.containsKey('data')) return body['data'];
    return body;
  }

  Future<dynamic> get(String path, {Map<String, dynamic>? query}) async {
    try {
      return _unwrap(await _dio.get(path, queryParameters: query));
    } on DioException catch (e) {
      throw _toApiException(e);
    }
  }

  Future<dynamic> post(String path, {Object? body}) async {
    try {
      return _unwrap(await _dio.post(path, data: body));
    } on DioException catch (e) {
      throw _toApiException(e);
    }
  }

  Future<dynamic> put(String path, {Object? body}) async {
    try {
      return _unwrap(await _dio.put(path, data: body));
    } on DioException catch (e) {
      throw _toApiException(e);
    }
  }

  Future<dynamic> delete(String path) async {
    try {
      return _unwrap(await _dio.delete(path));
    } on DioException catch (e) {
      throw _toApiException(e);
    }
  }

  /// Upload a local image file (multipart) and return its hosted URL.
  Future<String> uploadImage(String filePath) async {
    try {
      String fname = filePath.split('/').last.split('\\').last;
      if (!fname.contains('.')) fname = '$fname.jpg';
      final form = FormData.fromMap({
        'file': await MultipartFile.fromFile(filePath, filename: fname),
      });
      final data = _unwrap(await _dio.post('/upload/image', data: form));
      final rawUrl = (data is Map ? data['url'] : null)?.toString() ?? '';
      return AppConfig.fixUrl(rawUrl);
    } on DioException catch (e) {
      throw _toApiException(e);
    }
  }

  ApiException _toApiException(DioException e) {
    final data = e.response?.data;
    if (data is Map && data['error'] != null) {
      return ApiException(data['error'].toString());
    }
    if (e.type == DioExceptionType.connectionError ||
        e.type == DioExceptionType.connectionTimeout ||
        e.type == DioExceptionType.receiveTimeout) {
      final host = e.requestOptions.uri.host;
      final port = e.requestOptions.uri.port;
      return ApiException("Cannot connect to server ($host:$port). Please check your connection and try again.");
    }
    return ApiException(e.message ?? 'Request failed');
  }
}
