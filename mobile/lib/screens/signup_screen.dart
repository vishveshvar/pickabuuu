import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';
import '../widgets/auth_widgets.dart';
import '../widgets/app_widgets.dart';
import 'verify_email_screen.dart';

class SignUpScreen extends StatefulWidget {
  const SignUpScreen({super.key});

  @override
  State<SignUpScreen> createState() => _SignUpScreenState();
}

class _SignUpScreenState extends State<SignUpScreen> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  final _referralCode = TextEditingController();
  bool _obscure = true;
  bool _done = false;
  String _doneMsg = "";

  @override
  void dispose() {
    _name.dispose();
    _email.dispose();
    _password.dispose();
    _referralCode.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    final auth = context.read<AuthProvider>();
    try {
      final ref = _referralCode.text.trim();
      final msg = await auth.register({
        "name": _name.text.trim(),
        "email": _email.text.trim(),
        "password": _password.text,
        if (ref.isNotEmpty) "referral_code": ref,
      });
      if (mounted) setState(() { _done = true; _doneMsg = msg; });
    } on ApiException catch (e) {
      _snack(e.message);
    } catch (_) {
      _snack("Something went wrong. Please try again.");
    }
  }

  void _snack(String m) {
    if (!mounted) return;
    showAppToast(context, m, isError: true);
  }

  @override
  Widget build(BuildContext context) {
    final busy = context.watch<AuthProvider>().busy;
    return Scaffold(
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded),
          onPressed: () => Navigator.of(context).pop(),
        ),
      ),
      extendBodyBehindAppBar: true,
      body: SafeArea(
        child: _done ? _success() : _form(busy),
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
              height: 72,
              width: 72,
              decoration: BoxDecoration(
                color: AppTheme.accent.withValues(alpha: 0.14),
                shape: BoxShape.circle,
              ),
              child: const Icon(Icons.mark_email_read_outlined, size: 34, color: AppTheme.accent),
            ),
            const SizedBox(height: 22),
            Text("Check your email", style: AppTheme.display(28, color: AppTheme.primary)),
            const SizedBox(height: 10),
            Text(
              _doneMsg,
              textAlign: TextAlign.center,
              style: GoogleFonts.inter(fontSize: 14, height: 1.5, color: AppTheme.ink.withValues(alpha: 0.65)),
            ),
            SizedBox(
              width: double.infinity,
              child: PrimaryActionButton(
                label: "Verify Email Code",
                icon: Icons.verified_user_outlined,
                onPressed: () {
                  Navigator.of(context).pushReplacement(
                    MaterialPageRoute(builder: (_) => const VerifyEmailScreen()),
                  );
                },
              ),
            ),
            const SizedBox(height: 12),
            TextButton(
              onPressed: () => Navigator.of(context).pop(),
              child: Text(
                "Back to sign in",
                style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600, color: AppTheme.primary),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _form(bool busy) {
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
                const Center(child: BrandLogo(height: 116)),
                const SizedBox(height: 26),
                Text("Let's begin",
                    textAlign: TextAlign.center,
                    style: AppTheme.display(30, color: AppTheme.primary)),
                const SizedBox(height: 6),
                Text("Create your account and wish out loud",
                    textAlign: TextAlign.center,
                    style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink.withValues(alpha: 0.6))),
                const SizedBox(height: 28),
                AuthField(
                  label: "Full name",
                  hint: "Your name",
                  icon: Icons.person_outline_rounded,
                  controller: _name,
                  textCapitalization: TextCapitalization.words,
                  validator: (v) => (v == null || v.trim().length < 2) ? "Enter your name" : null,
                ),
                const SizedBox(height: 16),
                AuthField(
                  label: "Email address",
                  hint: "you@example.com",
                  icon: Icons.mail_outline_rounded,
                  controller: _email,
                  keyboardType: TextInputType.emailAddress,
                  autocorrect: false,
                  validator: (v) => (v == null || !v.contains("@")) ? "Enter a valid email" : null,
                ),
                const SizedBox(height: 16),
                AuthField(
                  label: "Referral code (optional)",
                  hint: "e.g. 4c78f8488c",
                  icon: Icons.confirmation_number_outlined,
                  controller: _referralCode,
                  autocorrect: false,
                ),
                const SizedBox(height: 16),
                AuthField(
                  label: "Password",
                  hint: "At least 6 characters",
                  icon: Icons.lock_outline_rounded,
                  controller: _password,
                  obscure: _obscure,
                  autocorrect: false,
                  textInputAction: TextInputAction.done,
                  onSubmitted: (_) => _submit(),
                  validator: (v) => (v == null || v.length < 6) ? "At least 6 characters" : null,
                  trailing: IconButton(
                    icon: Icon(_obscure ? Icons.visibility_off_outlined : Icons.visibility_outlined,
                        size: 20, color: AppTheme.ink.withValues(alpha: 0.4)),
                    onPressed: () => setState(() => _obscure = !_obscure),
                  ),
                ),
                const SizedBox(height: 22),
                PrimaryActionButton(label: "Create account", busy: busy, onPressed: _submit),
                const SizedBox(height: 22),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text("Already have an account?",
                        style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink.withValues(alpha: 0.6))),
                    TextButton(
                      style: TextButton.styleFrom(
                        padding: const EdgeInsets.symmetric(horizontal: 6),
                        minimumSize: Size.zero,
                        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      ),
                      onPressed: () => Navigator.of(context).pop(),
                      child: Text("Sign in",
                          style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w700, color: AppTheme.primary)),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
