import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../theme/app_theme.dart';

/// The Pickabuuu badge logo. It carries its own dark backdrop, so it reads
/// well directly on the cream auth background.
class BrandLogo extends StatelessWidget {
  final double height;
  const BrandLogo({super.key, this.height = 76});

  @override
  Widget build(BuildContext context) {
    return Image.asset(
      'assets/images/icon.png',
      height: height,
      fit: BoxFit.contain,
    );
  }
}

/// A modern labelled text field — small caption label above a rounded, white,
/// icon-prefixed input. Inherits the app's input theme (rounded, maroon focus).
class AuthField extends StatelessWidget {
  final String label;
  final String hint;
  final IconData icon;
  final TextEditingController controller;
  final TextInputType keyboardType;
  final bool obscure;
  final Widget? trailing;
  final String? Function(String?)? validator;
  final void Function(String)? onSubmitted;
  final TextInputAction textInputAction;
  final bool autocorrect;
  final TextCapitalization textCapitalization;

  const AuthField({
    super.key,
    required this.label,
    required this.hint,
    required this.icon,
    required this.controller,
    this.keyboardType = TextInputType.text,
    this.obscure = false,
    this.trailing,
    this.validator,
    this.onSubmitted,
    this.textInputAction = TextInputAction.next,
    this.autocorrect = true,
    this.textCapitalization = TextCapitalization.none,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(left: 4, bottom: 7),
          child: Text(
            label,
            style: GoogleFonts.inter(
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color: AppTheme.ink.withValues(alpha: 0.8),
            ),
          ),
        ),
        TextFormField(
          controller: controller,
          keyboardType: keyboardType,
          obscureText: obscure,
          validator: validator,
          autocorrect: autocorrect,
          textCapitalization: textCapitalization,
          textInputAction: textInputAction,
          onFieldSubmitted: onSubmitted,
          style: GoogleFonts.inter(fontSize: 15, color: AppTheme.ink),
          decoration: InputDecoration(
            hintText: hint,
            hintStyle: GoogleFonts.inter(color: AppTheme.ink.withValues(alpha: 0.35), fontSize: 14),
            prefixIcon: Icon(icon, size: 20, color: AppTheme.ink.withValues(alpha: 0.4)),
            suffixIcon: trailing,
            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
          ),
        ),
      ],
    );
  }
}

/// Full-width maroon pill CTA with a trailing arrow and an inline busy spinner.
class PrimaryActionButton extends StatelessWidget {
  final String label;
  final VoidCallback? onPressed;
  final bool busy;
  final IconData? icon;

  const PrimaryActionButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.busy = false,
    this.icon = Icons.arrow_forward_rounded,
  });

  @override
  Widget build(BuildContext context) {
    final disabled = onPressed == null && !busy;
    return AnimatedOpacity(
      duration: const Duration(milliseconds: 200),
      opacity: disabled ? 0.75 : 1.0,
      child: ElevatedButton(
        onPressed: busy ? null : onPressed,
        style: disabled
            ? ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF555555),
                foregroundColor: Colors.white70,
                disabledBackgroundColor: const Color(0xFF555555),
                disabledForegroundColor: Colors.white70,
                elevation: 0,
                shadowColor: Colors.transparent,
              )
            : null,
        child: busy
            ? const SizedBox(height: 22, width: 22, child: CircularProgressIndicator(strokeWidth: 2.2, color: Colors.white))
            : Row(
                mainAxisAlignment: MainAxisAlignment.center,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Flexible(
                    child: Text(
                      label,
                      overflow: TextOverflow.ellipsis,
                      maxLines: 1,
                    ),
                  ),
                  if (icon != null) ...[const SizedBox(width: 8), Icon(icon, size: 18)],
                ],
              ),
      ),
    );
  }
}
