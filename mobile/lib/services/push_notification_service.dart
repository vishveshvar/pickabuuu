import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import '../main.dart';
import '../screens/notifications_screen.dart';
import '../screens/public_wishlist_screen.dart';
import 'api_client.dart';

// Top-level function for background message handling
@pragma('vm:entry-point')
Future<void> _firebaseMessagingBackgroundHandler(RemoteMessage message) async {
  debugPrint("Handling a background message: ${message.messageId}");
}

class PushNotificationService {
  static final FirebaseMessaging _messaging = FirebaseMessaging.instance;

  static Future<void> initialize() async {
    // 1. Request Permission
    NotificationSettings settings = await _messaging.requestPermission(
      alert: true,
      badge: true,
      sound: true,
    );

    if (settings.authorizationStatus == AuthorizationStatus.authorized) {
      debugPrint('User granted push notification permission');
    } else {
      debugPrint('User declined push notification permission');
      return; 
    }

    // iOS/macOS specific: Show banner even when app is open
    await _messaging.setForegroundNotificationPresentationOptions(
      alert: true,
      badge: true,
      sound: true,
    );

    // 2. Register Background handler
    FirebaseMessaging.onBackgroundMessage(_firebaseMessagingBackgroundHandler);

    // 3. Handle Foreground messages
    FirebaseMessaging.onMessage.listen((RemoteMessage message) {
      debugPrint('Got a message whilst in the foreground!');
      final notif = message.notification;
      if (notif != null) {
        final ctx = navigatorKey.currentContext;
        if (ctx != null && ctx.mounted) {
          ScaffoldMessenger.of(ctx).showSnackBar(
            SnackBar(
              content: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (notif.title != null)
                    Text(notif.title!, style: const TextStyle(fontWeight: FontWeight.bold)),
                  if (notif.body != null)
                    Text(notif.body!),
                ],
              ),
              behavior: SnackBarBehavior.floating,
              action: SnackBarAction(
                label: 'View',
                onPressed: () => _handleNotificationClick(message),
              ),
            ),
          );
        }
      }
    });

    // 4. Handle Notification click when app is opened from background
    FirebaseMessaging.onMessageOpenedApp.listen((RemoteMessage message) {
      _handleNotificationClick(message);
    });

    // 5. Check if app was opened from a terminated state via notification
    RemoteMessage? initialMessage = await _messaging.getInitialMessage();
    if (initialMessage != null) {
      _handleNotificationClick(initialMessage);
    }

    // 6. Get FCM Token and send to our Node.js backend
    await sendTokenToBackend();

    // 7. Listen for token refresh
    _messaging.onTokenRefresh.listen((newToken) {
      sendTokenToBackend(forcedToken: newToken);
    });
  }

  static void _handleNotificationClick(RemoteMessage message) {
    debugPrint('Notification Clicked: ${message.data}');
    final nav = navigatorKey.currentState;
    if (nav == null) return;

    final data = message.data;
    final slug = data['slug'] ?? data['wishlist_slug'];
    final link = data['link'] ?? data['url'];

    if (slug != null && slug.toString().isNotEmpty) {
      nav.push(MaterialPageRoute(builder: (_) => PublicWishlistScreen(slug: slug.toString())));
    } else if (link != null && link.toString().startsWith('/w/')) {
      final s = link.toString().split('/').last;
      nav.push(MaterialPageRoute(builder: (_) => PublicWishlistScreen(slug: s)));
    } else {
      nav.push(MaterialPageRoute(builder: (_) => const NotificationsScreen()));
    }
  }

  static Future<void> sendTokenToBackend({String? forcedToken}) async {
    try {
      String? token = forcedToken ?? await _messaging.getToken(
        vapidKey: kIsWeb ? 'YOUR_WEB_VAPID_KEY' : null,
      );

      if (token != null) {
        debugPrint('FCM Device Token: $token');
        
        await ApiClient.instance.post('/users/fcm-token', body: {
          'token': token,
          'platform': kIsWeb ? 'web' : (defaultTargetPlatform == TargetPlatform.iOS ? 'ios' : 'android'),
        });
        
        debugPrint('FCM Token successfully registered with backend');
      }
    } catch (e) {
      debugPrint('Error getting or sending FCM token: $e');
    }
  }
}
