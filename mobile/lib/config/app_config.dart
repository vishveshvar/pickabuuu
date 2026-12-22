import 'package:flutter/foundation.dart' show kIsWeb;
import 'local_ip.dart';

/// Central place for environment config (API base URL per platform).
class AppConfig {
  /// true  → live production API (https://pickabuuu.com/api) — works on any device.
  /// false → local dev API (10.0.2.2:4000 on Android emulator) — needs your backend running.
  static const bool useProduction = false;

  static const String _prod = 'https://pickabuuu.com/api';

  static String get baseUrl {
    if (useProduction) return _prod;
    // Must check kIsWeb FIRST because Platform.is... throws on Web!
    if (kIsWeb) return 'http://localhost:4000/api';
    // Any mobile device or simulator on the network:
    return 'http://$localIp:4000/api';
  }

  /// The deployed web app the WebView loads. Defaults to production so it works
  /// on any device out of the box.
  ///
  /// To point the WebView at your LOCAL Vite dev server instead, replace the
  /// return value with:
  ///   - Android emulator: http://10.0.2.2:8080
  ///   - iOS sim / Chrome: http://localhost:8080
  static String get webAppUrl {
    if (useProduction) return 'https://pickabuuu.com';
    return 'http://$localIp:5173';
  }

  /// Rewrites localhost / old local IPs returned by local dev backend to match current baseUrl host.
  static String fixUrl(String? url) {
    if (url == null || url.trim().isEmpty) return '';
    if (useProduction) {
      if (url.startsWith('/')) return 'https://pickabuuu.com$url';
      return url;
    }
    // For local dev, match the base URL's host instead of hardcoding
    final baseHost = kIsWeb ? 'http://localhost:4000' : 'http://$localIp:4000';
    
    if (url.startsWith('/')) return '$baseHost$url';
    // Replace localhost or 127.0.0.1 or 10.0.2.2 or old 192.168.x.x with current server IP for mobile device access
    return url.replaceAll(RegExp(r'http://(localhost|127\.0\.0\.1|10\.0\.2\.2|192\.168\.\d+\.\d+):4000'), 
      baseHost);
  }
}

