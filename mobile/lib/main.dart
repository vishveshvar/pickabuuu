import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'providers/auth_provider.dart';
import 'theme/app_theme.dart';
import 'screens/auth_gate.dart';
import 'services/notification_service.dart';

import 'dart:async';
import 'package:app_links/app_links.dart';
import 'screens/verify_email_screen.dart';
import 'screens/reset_password_screen.dart';
import 'screens/public_wishlist_screen.dart';

import 'package:firebase_core/firebase_core.dart';
import 'services/push_notification_service.dart';
import 'services/share_handler.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  try {
    await Firebase.initializeApp();
    await PushNotificationService.initialize();
  } catch (e) {
    debugPrint('Firebase initialization failed: $e');
  }
  runApp(const PickabuuuApp());
}

final GlobalKey<NavigatorState> navigatorKey = GlobalKey<NavigatorState>();

class PickabuuuApp extends StatefulWidget {
  const PickabuuuApp({super.key});

  @override
  State<PickabuuuApp> createState() => _PickabuuuAppState();
}

class _PickabuuuAppState extends State<PickabuuuApp> {
  late AppLinks _appLinks;
  StreamSubscription<Uri>? _linkSubscription;

  @override
  void initState() {
    super.initState();
    _initDeepLinks();
    ShareHandler.instance.init();
  }

  Future<void> _initDeepLinks() async {
    _appLinks = AppLinks();
    _linkSubscription = _appLinks.uriLinkStream.listen((uri) {
      _handleDeepLink(uri);
    });
    final initialUri = await _appLinks.getInitialLink();
    if (initialUri != null) _handleDeepLink(initialUri);
  }

  void _handleDeepLink(Uri uri) {
    final nav = navigatorKey.currentState;
    if (nav == null) return;
    
    if (uri.path == '/verify-email') {
      final token = uri.queryParameters['token'];
      if (token != null) {
        nav.push(MaterialPageRoute(builder: (_) => VerifyEmailScreen(token: token)));
      }
    } else if (uri.path == '/reset-password') {
      final token = uri.queryParameters['token'];
      if (token != null) {
        nav.push(MaterialPageRoute(builder: (_) => ResetPasswordScreen(token: token)));
      }
    } else if (uri.path.startsWith('/w/')) {
      final slug = uri.path.split('/').last;
      nav.push(MaterialPageRoute(builder: (_) => PublicWishlistScreen(slug: slug)));
    }
  }

  @override
  void dispose() {
    _linkSubscription?.cancel();
    ShareHandler.instance.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => AuthProvider()..bootstrap()),
        ChangeNotifierProxyProvider<AuthProvider, NotificationService>(
          create: (_) => NotificationService.instance,
          update: (_, auth, notif) {
            notif?.attachAuth(auth);
            return notif!;
          },
        ),
      ],
      child: MaterialApp(
        title: 'Pickabuuu',
        debugShowCheckedModeBanner: false,
        theme: AppTheme.light,
        navigatorKey: navigatorKey,
        home: const AuthGate(),
      ),
    );
  }
}
