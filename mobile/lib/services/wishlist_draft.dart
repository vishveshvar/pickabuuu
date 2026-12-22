import 'dart:convert';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// A wishlist the user filled in *before* signing up. We stash it locally so
/// that after they authenticate (email verify + sign-in) the wishlist is
/// created automatically from the saved draft — no re-entering the form.
/// Mirrors the web's `wishlistDraft.ts`.
class WishlistDraft {
  static const _key = 'pickabuuu_wishlist_draft';
  static const _storage = FlutterSecureStorage();

  static Future<void> save(Map<String, dynamic> draft) async {
    try {
      await _storage.write(key: _key, value: jsonEncode(draft));
    } catch (_) {/* storage disabled — non-fatal */}
  }

  /// Returns the draft only if it has the required fields, else null.
  static Future<Map<String, dynamic>?> load() async {
    try {
      final raw = await _storage.read(key: _key);
      if (raw == null) return null;
      final d = jsonDecode(raw);
      if (d is Map && d['event_type'] != null && d['event_date'] != null && d['closing_date'] != null) {
        return Map<String, dynamic>.from(d);
      }
    } catch (_) {/* corrupt — ignore */}
    return null;
  }

  static Future<bool> has() async => (await load()) != null;

  static Future<void> clear() async {
    try {
      await _storage.delete(key: _key);
    } catch (_) {}
  }
}
