import 'package:flutter/material.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';
import '../widgets/app_widgets.dart';
import '../widgets/auth_widgets.dart';
import 'auth_gate.dart';

class VerifyEmailScreen extends StatefulWidget {
  final String? token;
  const VerifyEmailScreen({super.key, this.token});

  @override
  State<VerifyEmailScreen> createState() => _VerifyEmailScreenState();
}

class _VerifyEmailScreenState extends State<VerifyEmailScreen> {
  bool _verifying = true;
  String? _error;

  final _tokenCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    if (widget.token != null && widget.token!.isNotEmpty) {
      _verify(widget.token!);
    } else {
      _verifying = false;
    }
  }

  Future<void> _verify(String tokenStr) async {
    if (tokenStr.isEmpty) return;
    setState(() {
      _verifying = true;
      _error = null;
    });
    try {
      await ApiClient.instance.post('/auth/verify-email', body: {'token': tokenStr});
      if (!mounted) return;
      setState(() {
        _verifying = false;
        _error = null;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _verifying = false;
        _error = '$e';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: const BrandAppBar(automaticallyImplyLeading: false),
      body: Center(
        child: _verifying
            ? const Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  CircularProgressIndicator(),
                  SizedBox(height: 16),
                  Text('Verifying email...'),
                ],
              )
            : widget.token == null && _error == null
                ? Padding(
                    padding: const EdgeInsets.all(24.0),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const Icon(Icons.mark_email_read_outlined, size: 48, color: AppTheme.primary),
                        const SizedBox(height: 16),
                        Text('Verify your email', textAlign: TextAlign.center, style: AppTheme.display(24)),
                        const SizedBox(height: 8),
                        Text('Paste the verification token sent to your email address.', textAlign: TextAlign.center, style: TextStyle(color: AppTheme.ink.withValues(alpha: 0.6))),
                        const SizedBox(height: 24),
                        AuthField(
                          controller: _tokenCtrl,
                          label: 'Verification Token',
                          hint: 'Enter token here',
                          icon: Icons.vpn_key_outlined,
                        ),
                        const SizedBox(height: 24),
                        PrimaryActionButton(
                          label: 'Verify',
                          onPressed: () => _verify(_tokenCtrl.text.trim()),
                        ),
                      ],
                    ),
                  )
                : EmptyState(
                icon: _error == null ? Icons.check_circle_outline : Icons.error_outline,
                title: _error == null ? 'Email Verified!' : 'Verification Failed',
                subtitle: _error ?? 'Your email address has been successfully verified.',
                action: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppTheme.primary,
                    foregroundColor: AppTheme.cream,
                    padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
                  ),
                  onPressed: () {
                    Navigator.of(context).pushAndRemoveUntil(
                      MaterialPageRoute(builder: (_) => const AuthGate()),
                      (route) => false,
                    );
                  },
                  child: const Text('Continue to App'),
                ),
              ),
      ),
    );
  }
}
