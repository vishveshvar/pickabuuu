import 'dart:async';
import 'package:flutter_client_sse/constants/sse_request_type_enum.dart';
import 'package:flutter_client_sse/flutter_client_sse.dart';
import 'package:flutter/foundation.dart';
import '../config/app_config.dart';
import '../services/api_client.dart';
import '../providers/auth_provider.dart';

class NotificationService extends ChangeNotifier {
  static final NotificationService instance = NotificationService._();
  NotificationService._();

  final _api = ApiClient.instance;
  bool _isConnected = false;
  AuthProvider? _authProvider;
  Timer? _reconnectTimer;

  /// The latest notification message received over SSE (for UI consumption)
  String? latestNotification;

  void attachAuth(AuthProvider auth) {
    if (_authProvider != auth) {
      _authProvider?.removeListener(_onAuthChanged);
      _authProvider = auth;
      _authProvider?.addListener(_onAuthChanged);
    }
    _onAuthChanged();
  }

  void _onAuthChanged() {
    final status = _authProvider?.status;
    if (status == AuthStatus.authenticated && !_isConnected) {
      _connect();
    } else if (status == AuthStatus.unauthenticated && _isConnected) {
      _disconnect();
    }
  }

  Future<void> _connect() async {
    if (_isConnected) return;
    _reconnectTimer?.cancel();
    try {
      final res = await _api.post('/notifications/stream-ticket');
      if (res is Map && res['ticket'] != null) {
        final ticket = res['ticket'].toString();
        final streamUrl = '${AppConfig.baseUrl}/notifications/stream?ticket=$ticket';
        
        SSEClient.subscribeToSSE(
          method: SSERequestType.GET,
          url: streamUrl,
          header: {'Accept': 'text/event-stream'},
        ).listen((event) {
          if (event.event == 'notification') {
            latestNotification = event.data;
            notifyListeners();
          } else if (event.event == 'logout' || event.event == 'account_terminated') {
            _authProvider?.logout();
          }
        }, onError: (e) {
          debugPrint('SSE Stream Error: $e');
          _scheduleReconnect();
        }, onDone: () {
          _scheduleReconnect();
        });
        _isConnected = true;
      }
    } catch (e) {
      debugPrint('Failed to connect to SSE: $e');
      _scheduleReconnect();
    }
  }

  void _scheduleReconnect() {
    _isConnected = false;
    _reconnectTimer?.cancel();
    if (_authProvider?.status == AuthStatus.authenticated) {
      _reconnectTimer = Timer(const Duration(seconds: 10), () {
        _connect();
      });
    }
  }

  void _disconnect() {
    _reconnectTimer?.cancel();
    SSEClient.unsubscribeFromSSE();
    _isConnected = false;
  }

  @override
  void dispose() {
    _authProvider?.removeListener(_onAuthChanged);
    _reconnectTimer?.cancel();
    _disconnect();
    super.dispose();
  }
}
