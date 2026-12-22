import 'package:flutter/foundation.dart';
import 'package:google_sign_in/google_sign_in.dart';
import '../main.dart';
import '../widgets/app_widgets.dart';
import 'api_client.dart';

class AuthService {
  static final GoogleSignIn _googleSignIn = GoogleSignIn(
    scopes: ['email'],
    clientId: kIsWeb ? '27452959455-p7mjj4ctem4bk4qjhqs39k7gl27kjf4r.apps.googleusercontent.com' : null,
    serverClientId: kIsWeb ? null : '27452959455-p7mjj4ctem4bk4qjhqs39k7gl27kjf4r.apps.googleusercontent.com',
  );

  /// Triggers Google Sign In and sends token to backend
  static Future<bool> signInWithGoogle() async {
    try {
      if (kDebugMode) debugPrint('>>> Google Sign-In: Starting sign-in flow...');
      await _googleSignIn.signOut();
      final GoogleSignInAccount? googleUser = await _googleSignIn.signIn();
      if (googleUser == null) {
        if (kDebugMode) debugPrint('>>> Google Sign-In: User canceled or sign-in returned null');
        return false;
      }

      final GoogleSignInAuthentication googleAuth = await googleUser.authentication;
      final String? idToken = googleAuth.idToken;

      if (idToken == null) {
        if (kDebugMode) debugPrint('Google Sign In failed: idToken is null');
        return false;
      }

      // Use ApiClient (same base URL as AuthProvider) for the Google auth call
      try {
        final res = await ApiClient.instance.post('/auth/google', body: {
          'idToken': idToken,
          'credential': idToken,
        });

        if (res is Map && res['token'] != null) {
          final String jwt = res['token'].toString();
          await ApiClient.instance.saveToken(jwt);
          if (kDebugMode) debugPrint('>>> Google Sign-In: SUCCESS! JWT saved.');
          return true;
        } else {
          if (kDebugMode) debugPrint('>>> Google Sign-In: No token in response');
          return false;
        }
      } on ApiException catch (apiErr) {
        if (kDebugMode) debugPrint('>>> Google Sign-In API ERROR: $apiErr');
        final ctx = navigatorKey.currentContext;
        if (ctx != null && ctx.mounted) {
          showAppToast(ctx, apiErr.message, isError: true);
        }
        return false;
      }
    } catch (e) {
      if (kDebugMode) debugPrint('>>> Google Sign-In ERROR: $e');
      final ctx = navigatorKey.currentContext;
      if (ctx != null && ctx.mounted) {
        showAppToast(ctx, 'Google Sign-In Error: $e', isError: true);
      }
      return false;
    }
  }

  /// Logs out the user locally and from Google
  static Future<void> signOut() async {
    await _googleSignIn.signOut();
    await ApiClient.instance.clearToken();
  }
}
