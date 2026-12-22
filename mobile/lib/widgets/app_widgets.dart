import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../theme/app_theme.dart';
import '../constants/brand_logo_base64.dart';

/// Full-body error state with a Retry button. Scrollable so it works inside a
/// RefreshIndicator and drops in where a screen's body would go.
class ErrorState extends StatelessWidget {
  final String? message;
  final VoidCallback onRetry;
  const ErrorState({super.key, this.message, required this.onRetry});

  bool get _offline =>
      (message ?? '').toLowerCase().contains('internet') ||
      (message ?? '').toLowerCase().contains('connection');

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 90),
      children: [
        Icon(
          _offline ? Icons.wifi_off_rounded : Icons.error_outline_rounded,
          size: 48,
          color: AppTheme.primary.withValues(alpha: 0.4),
        ),
        const SizedBox(height: 16),
        Text(
          _offline ? "You're offline" : 'Something went wrong',
          textAlign: TextAlign.center,
          style: AppTheme.display(22),
        ),
        const SizedBox(height: 8),
        Text(
          message?.isNotEmpty == true
              ? message!
              : 'Please try again in a moment.',
          textAlign: TextAlign.center,
          style: GoogleFonts.inter(
            fontSize: 14,
            height: 1.4,
            color: AppTheme.ink.withValues(alpha: 0.6),
          ),
        ),
        const SizedBox(height: 20),
        Center(
          child: OutlinedButton.icon(
            onPressed: onRetry,
            style: OutlinedButton.styleFrom(
              foregroundColor: AppTheme.primary,
              side: BorderSide(color: AppTheme.primary.withValues(alpha: 0.35)),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(24),
              ),
              padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 12),
            ),
            icon: const Icon(Icons.refresh_rounded, size: 18),
            label: const Text(
              'Try again',
              style: TextStyle(fontWeight: FontWeight.w600),
            ),
          ),
        ),
      ],
    );
  }
}

/// Maps an occasion/event value to a representative icon (shared across screens).
IconData occasionIconFor(String value) {
  switch (value) {
    case 'birthday':
    case 'milestone_birthday':
    case 'first_birthday':
      return Icons.cake_outlined;
    case 'wedding':
    case 'engagement':
    case 'reception':
    case 'anniversary':
    case 'valentines':
      return Icons.favorite_outline;
    case 'baby_shower':
    case 'godh_bharai':
    case 'naming':
    case 'annaprashan':
      return Icons.child_friendly_outlined;
    case 'house_warming':
    case 'housewarming':
      return Icons.home_outlined;
    case 'graduation':
      return Icons.school_outlined;
    case 'new_job':
    case 'retirement':
      return Icons.work_outline;
    case 'trip':
      return Icons.flight_takeoff;
    default:
      return Icons.celebration_outlined;
  }
}

/// Shows a styled floating toast. Red for errors, dark for info/success.
/// Clears any current toast first so messages don't stack.
void showAppToast(
  BuildContext context,
  String message, {
  bool isError = false,
}) {
  final messenger = ScaffoldMessenger.of(context);
  messenger.clearSnackBars();
  messenger.showSnackBar(
    SnackBar(
      behavior: SnackBarBehavior.floating,
      backgroundColor: isError ? const Color(0xFFB3261E) : AppTheme.ink,
      elevation: 6,
      duration: Duration(seconds: isError ? 4 : 3),
      margin: const EdgeInsets.fromLTRB(16, 0, 16, 16),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      content: Row(
        children: [
          Icon(
            isError
                ? Icons.error_outline_rounded
                : Icons.check_circle_outline_rounded,
            color: Colors.white,
            size: 20,
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              message,
              style: GoogleFonts.inter(
                color: Colors.white,
                fontSize: 13.5,
                height: 1.3,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
        ],
      ),
    ),
  );
}

/// Centered header logo widget for non-sticky scrolling headers.
class CenteredHeaderLogo extends StatelessWidget {
  final double height;
  const CenteredHeaderLogo({super.key, this.height = 42});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 6, bottom: 12),
      child: Align(
        alignment: Alignment.centerLeft,
        child: Image.memory(
          kBrandLogoBytes,
          height: height,
          fit: BoxFit.contain,
        ),
      ),
    );
  }
}

/// App bar that shows the Pickabuuu centered Colored logo in the nav,
/// with optional trailing [actions]. Used across the main tab screens.
class BrandAppBar extends StatelessWidget implements PreferredSizeWidget {
  final List<Widget>? actions;
  final bool automaticallyImplyLeading;

  const BrandAppBar({
    super.key,
    this.actions,
    this.automaticallyImplyLeading = true,
  });

  @override
  Size get preferredSize => const Size.fromHeight(62);

  @override
  Widget build(BuildContext context) {
    return AppBar(
      toolbarHeight: 62,
      centerTitle: false,
      titleSpacing: 16,
      elevation: 0,
      scrolledUnderElevation: 0,
      backgroundColor: Colors.transparent,
      automaticallyImplyLeading: automaticallyImplyLeading,
      title: Image.memory(
        kBrandLogoBytes,
        height: 34,
        fit: BoxFit.contain,
      ),
      actions: actions,
    );
  }
}

/// Uppercase tracked label + serif title — the web's section header look.
class SectionHeader extends StatelessWidget {
  final String label;
  final String title;
  const SectionHeader({super.key, required this.label, required this.title});

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label.toUpperCase(),
          style: GoogleFonts.inter(
            fontSize: 10,
            letterSpacing: 3,
            fontWeight: FontWeight.w600,
            color: AppTheme.accent,
          ),
        ),
        const SizedBox(height: 4),
        Text(title, style: AppTheme.display(24)),
      ],
    );
  }
}

/// White rounded card with a subtle border — the app's default surface.
class AppCard extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;
  final VoidCallback? onTap;
  const AppCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(16),
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final card = Container(
      padding: padding,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppTheme.line),
      ),
      child: child,
    );
    if (onTap == null) return card;
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: onTap,
        child: card,
      ),
    );
  }
}

/// Maroon gradient hero panel — like the web's `gradient-ink` sections.
class BrandPanel extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;
  const BrandPanel({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(20),
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: padding,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF5E0E1B), Color(0xFF3E0912)],
        ),
      ),
      child: child,
    );
  }
}

class EmptyState extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final Widget? action;
  const EmptyState({
    super.key,
    required this.icon,
    required this.title,
    required this.subtitle,
    this.action,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              icon,
              size: 44,
              color: AppTheme.primary.withValues(alpha: 0.4),
            ),
            const SizedBox(height: 14),
            Text(title, style: AppTheme.display(20)),
            const SizedBox(height: 6),
            Text(
              subtitle,
              textAlign: TextAlign.center,
              style: TextStyle(color: AppTheme.ink.withValues(alpha: 0.6)),
            ),
            if (action != null) ...[const SizedBox(height: 16), action!],
          ],
        ),
      ),
    );
  }
}

/// Small status pill (item/wishlist states).
class StatusChip extends StatelessWidget {
  final String label;
  final Color color;
  const StatusChip(this.label, this.color, {super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 11,
          color: color,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}
