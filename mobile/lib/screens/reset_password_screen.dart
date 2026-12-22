import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';
import '../widgets/app_widgets.dart';
import '../widgets/auth_widgets.dart';

class ResetPasswordScreen extends StatefulWidget {
  final String token;
  const ResetPasswordScreen({super.key, required this.token});

  @override
  State<ResetPasswordScreen> createState() => _ResetPasswordScreenState();
}

class _ResetPasswordScreenState extends State<ResetPasswordScreen> {
  final _api = ApiClient.instance;
  final _passwordController = TextEditingController();
  final _confirmController = TextEditingController();
  bool _loading = false;
  bool _obscure1 = true;
  bool _obscure2 = true;

  @override
  void dispose() {
    _passwordController.dispose();
    _confirmController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final p1 = _passwordController.text;
    final p2 = _confirmController.text;
    
    if (p1.isEmpty || p1.length < 6) {
      showAppToast(context, 'Password must be at least 6 characters', isError: true);
      return;
    }
    if (p1 != p2) {
      showAppToast(context, 'Passwords do not match', isError: true);
      return;
    }

    setState(() => _loading = true);
    try {
      await _api.post('/auth/reset-password', body: {
        'token': widget.token,
        'password': p1,
      });
      if (!mounted) return;
      showAppToast(context, 'Password reset successful. Please log in.');
      Navigator.of(context).popUntil((route) => route.isFirst);
    } on ApiException catch (e) {
      if (mounted) showAppToast(context, e.message, isError: true);
    } catch (_) {
      if (mounted) showAppToast(context, 'Could not reset password. Link may be expired.', isError: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.cream,
      appBar: AppBar(
        backgroundColor: AppTheme.cream,
        elevation: 0,
        iconTheme: const IconThemeData(color: AppTheme.ink),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const CenteredHeaderLogo(),
              const SizedBox(height: 32),
              Text(
                'Reset Password',
                style: AppTheme.display(32),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 12),
              Text(
                'Enter your new password below.',
                style: GoogleFonts.inter(
                  fontSize: 16,
                  color: AppTheme.ink.withValues(alpha: 0.7),
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 48),
              AuthField(
                controller: _passwordController,
                label: 'New Password',
                hint: 'At least 6 characters',
                icon: Icons.lock_outline,
                obscure: _obscure1,
                trailing: IconButton(
                  icon: Icon(_obscure1 ? Icons.visibility_off : Icons.visibility, color: AppTheme.ink.withValues(alpha: 0.5)),
                  onPressed: () => setState(() => _obscure1 = !_obscure1),
                ),
              ),
              const SizedBox(height: 16),
              AuthField(
                controller: _confirmController,
                label: 'Confirm Password',
                hint: 'Must match new password',
                icon: Icons.lock_outline,
                obscure: _obscure2,
                trailing: IconButton(
                  icon: Icon(_obscure2 ? Icons.visibility_off : Icons.visibility, color: AppTheme.ink.withValues(alpha: 0.5)),
                  onPressed: () => setState(() => _obscure2 = !_obscure2),
                ),
              ),
              const SizedBox(height: 32),
              PrimaryActionButton(
                onPressed: _loading ? null : _submit,
                label: _loading ? 'Resetting...' : 'Reset Password',
                busy: _loading,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
