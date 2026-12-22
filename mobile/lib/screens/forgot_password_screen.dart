import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';
import '../widgets/auth_widgets.dart';
import '../widgets/app_widgets.dart';

/// Request a password-reset email. The link in that email opens the web reset
/// page (no in-app deep link yet), after which the user signs in normally.
class ForgotPasswordScreen extends StatefulWidget {
  final String? initialEmail;
  const ForgotPasswordScreen({super.key, this.initialEmail});

  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _email;
  bool _busy = false;
  bool _sent = false;

  @override
  void initState() {
    super.initState();
    _email = TextEditingController(text: widget.initialEmail ?? '');
  }

  @override
  void dispose() {
    _email.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    setState(() => _busy = true);
    try {
      await ApiClient.instance.post('/auth/forgot-password', body: {'email': _email.text.trim().toLowerCase()});
      if (mounted) setState(() => _sent = true);
    } on ApiException catch (e) {
      if (mounted) showAppToast(context, e.message, isError: true);
    } catch (_) {
      if (mounted) showAppToast(context, 'Something went wrong. Please try again.', isError: true);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        leading: IconButton(icon: const Icon(Icons.arrow_back_rounded), onPressed: () => Navigator.of(context).pop()),
      ),
      extendBodyBehindAppBar: true,
      body: SafeArea(child: _sent ? _success() : _form()),
    );
  }

  Widget _form() {
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 440),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Center(child: BrandLogo(height: 108)),
                const SizedBox(height: 28),
                Text('Reset your password', textAlign: TextAlign.center, style: AppTheme.display(28, color: AppTheme.primary)),
                const SizedBox(height: 8),
                Text("Enter your email and we'll send you a link to reset it.",
                    textAlign: TextAlign.center,
                    style: GoogleFonts.inter(fontSize: 14, height: 1.4, color: AppTheme.ink.withValues(alpha: 0.6))),
                const SizedBox(height: 28),
                AuthField(
                  label: 'Email address',
                  hint: 'you@example.com',
                  icon: Icons.mail_outline_rounded,
                  controller: _email,
                  keyboardType: TextInputType.emailAddress,
                  autocorrect: false,
                  textInputAction: TextInputAction.done,
                  onSubmitted: (_) => _submit(),
                  validator: (v) => (v == null || !v.contains('@')) ? 'Enter a valid email' : null,
                ),
                const SizedBox(height: 22),
                PrimaryActionButton(label: 'Send reset link', busy: _busy, onPressed: _submit),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _success() {
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(horizontal: 28, vertical: 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              height: 72, width: 72,
              decoration: BoxDecoration(color: AppTheme.accent.withValues(alpha: 0.14), shape: BoxShape.circle),
              child: const Icon(Icons.mark_email_read_outlined, size: 34, color: AppTheme.accent),
            ),
            const SizedBox(height: 22),
            Text('Check your email', style: AppTheme.display(28, color: AppTheme.primary)),
            const SizedBox(height: 10),
            Text(
              "If an account exists for ${_email.text.trim()}, we've sent a link to reset your password. Open it, choose a new password, then come back and sign in.",
              textAlign: TextAlign.center,
              style: GoogleFonts.inter(fontSize: 14, height: 1.5, color: AppTheme.ink.withValues(alpha: 0.65)),
            ),
            const SizedBox(height: 28),
            SizedBox(
              width: double.infinity,
              child: PrimaryActionButton(label: 'Back to sign in', icon: null, onPressed: () => Navigator.of(context).pop()),
            ),
          ],
        ),
      ),
    );
  }
}
