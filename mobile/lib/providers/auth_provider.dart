import 'package:flutter/foundation.dart';
import '../models/user.dart';
import '../services/api_client.dart';
import '../services/push_notification_service.dart';

enum AuthStatus { unknown, authenticated, unauthenticated }

/// Holds the auth state for the whole app. Call [bootstrap] once at startup.
class AuthProvider extends ChangeNotifier {
  final ApiClient _api = ApiClient.instance;

  AuthStatus status = AuthStatus.unknown;
  User? user;
  bool busy = false;

  /// Restore session from a stored token (if any).
  Future<void> bootstrap() async {
    final token = await _api.readToken();
    if (token == null || token.isEmpty) {
      status = AuthStatus.unauthenticated;
      notifyListeners();
      return;
    }
    try {
      final me = await _api.get('/auth/me');
      user = User.fromJson(Map<String, dynamic>.from(me));
      status = AuthStatus.authenticated;
      PushNotificationService.sendTokenToBackend().ignore();
    } catch (_) {
      await _api.clearToken();
      status = AuthStatus.unauthenticated;
    }
    notifyListeners();
  }

  /// Re-fetch the signed-in user (e.g. after credits change) so the UI updates.
  Future<void> refresh() async {
    try {
      final me = await _api.get('/auth/me');
      user = User.fromJson(Map<String, dynamic>.from(me));
      notifyListeners();
    } catch (_) {/* keep the current user on transient failure */}
  }

  Future<void> login(String email, String password) async {
    busy = true;
    notifyListeners();
    try {
      final res = await _api.post('/auth/login', body: {
        'email': email.trim(),
        'password': password,
      });
      await _api.saveToken(res['token'].toString());
      // Login returns a minimal user; fetch the full profile (credits etc.).
      final me = await _api.get('/auth/me');
      user = User.fromJson(Map<String, dynamic>.from(me));
      status = AuthStatus.authenticated;
      PushNotificationService.sendTokenToBackend().ignore();
    } finally {
      busy = false;
      notifyListeners();
    }
  }

  /// Create an account. Returns the server message (the user must verify their
  /// email before they can sign in, so this does NOT log them in).
  Future<String> register(Map<String, dynamic> data) async {
    busy = true;
    notifyListeners();
    try {
      final res = await _api.post('/auth/register', body: data);
      if (res is Map && res['message'] != null) return res['message'].toString();
      return 'Account created. Please check your email to verify it before signing in.';
    } finally {
      busy = false;
      notifyListeners();
    }
  }

  /// Verify an email address via token.
  Future<String> verifyEmail(String token) async {
    busy = true;
    notifyListeners();
    try {
      final res = await _api.post('/auth/verify-email?token=${Uri.encodeComponent(token)}');
      if (res is Map && res['message'] != null) return res['message'].toString();
      return 'Email verified. You can now sign in.';
    } finally {
      busy = false;
      notifyListeners();
    }
  }

  Future<void> logout() async {
    await _api.clearToken();
    user = null;
    status = AuthStatus.unauthenticated;
    notifyListeners();
  }
}
