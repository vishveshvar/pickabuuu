import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../theme/app_theme.dart';
import '../widgets/auth_widgets.dart';
import 'create_wishlist_screen.dart';
import 'login_screen.dart';

/// The logged-out entry point. A guest can start a wishlist without an account
/// (it's saved and auto-created after they sign up), or sign in.
class WelcomeScreen extends StatelessWidget {
  const WelcomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 28, vertical: 32),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 460),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const SizedBox(height: 12),
                  const Center(child: BrandLogo(height: 150)),
                  const SizedBox(height: 36),
                  Text('Tell people what you',
                      textAlign: TextAlign.center, style: AppTheme.display(30, color: AppTheme.primary)),
                  Text('actually want.',
                      textAlign: TextAlign.center, style: AppTheme.accentFont(30)),
                  const SizedBox(height: 14),
                  Text(
                    'Make a wishlist, share one link, and receive gifts you genuinely love.',
                    textAlign: TextAlign.center,
                    style: GoogleFonts.inter(fontSize: 15, height: 1.5, color: AppTheme.ink.withValues(alpha: 0.65)),
                  ),
                  const SizedBox(height: 36),
                  PrimaryActionButton(
                    label: 'Make a Wishlist',
                    onPressed: () => Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const CreateWishlistScreen(guestMode: true)),
                    ),
                  ),
                  const SizedBox(height: 14),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text('Already have an account?',
                          style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink.withValues(alpha: 0.6))),
                      TextButton(
                        style: TextButton.styleFrom(
                          padding: const EdgeInsets.symmetric(horizontal: 6),
                          minimumSize: Size.zero,
                          tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                        ),
                        onPressed: () => Navigator.of(context).push(
                          MaterialPageRoute(builder: (_) => const LoginScreen()),
                        ),
                        child: Text('Sign in',
                            style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w700, color: AppTheme.primary)),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
