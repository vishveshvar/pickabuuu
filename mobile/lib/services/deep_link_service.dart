import 'package:flutter/material.dart';
import '../screens/public_wishlist_screen.dart';
import '../screens/verify_email_screen.dart';

/// Service to handle deep links like `https://pickabuuu.com/w/slug` or
/// `https://pickabuuu.com/verify-email?token=xyz`.
class DeepLinkService {
  DeepLinkService._();
  static final instance = DeepLinkService._();

  /// Parse incoming URL string and handle navigation.
  bool handleUrl(BuildContext context, String rawUrl) {
    try {
      final uri = Uri.parse(rawUrl.trim());
      
      // Wishlist deep link: `/w/:slug`
      if (uri.pathSegments.isNotEmpty && uri.pathSegments.first == 'w') {
        final slug = uri.pathSegments.length > 1 ? uri.pathSegments[1] : null;
        if (slug != null && slug.isNotEmpty) {
          Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => PublicWishlistScreen(slug: slug)),
          );
          return true;
        }
      }

      // Email verify deep link: `/verify-email?token=xyz`
      if (uri.path == '/verify-email' || (uri.pathSegments.isNotEmpty && uri.pathSegments.first == 'verify-email')) {
        final token = uri.queryParameters['token'];
        Navigator.of(context).push(
          MaterialPageRoute(builder: (_) => VerifyEmailScreen(token: token)),
        );
        return true;
      }
    } catch (e) {
      debugPrint('DeepLinkService parse error: $e');
    }
    return false;
  }
}
