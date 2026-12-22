import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/api_client.dart';
import '../services/wishlist_draft.dart';
import '../theme/app_theme.dart';
import 'app_shell.dart';

/// Runs once right after sign-in: if the user created a wishlist as a guest
/// (a saved draft), create it now from the draft, then show the app. Otherwise
/// it falls straight through to [AppShell].
class PostAuthGate extends StatefulWidget {
  const PostAuthGate({super.key});

  @override
  State<PostAuthGate> createState() => _PostAuthGateState();
}

class _PostAuthGateState extends State<PostAuthGate> {
  bool _working = true;

  @override
  void initState() {
    super.initState();
    _resume();
  }

  Future<void> _resume() async {
    final draft = await WishlistDraft.load();
    if (draft != null) {
      try {
        await ApiClient.instance.post('/wishlists', body: draft);
        await WishlistDraft.clear();
      } catch (_) {
        // Leave the draft in place so the user can finish creating it manually;
        // don't block entry to the app.
      }
    }
    if (mounted) setState(() => _working = false);
  }

  @override
  Widget build(BuildContext context) {
    if (!_working) return const AppShell();
    return Scaffold(
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const CircularProgressIndicator(),
            const SizedBox(height: 18),
            Text('Setting up your wishlist…',
                style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink.withValues(alpha: 0.6))),
          ],
        ),
      ),
    );
  }
}
