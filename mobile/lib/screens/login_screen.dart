import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api_client.dart';
import '../services/auth_service.dart';
import '../theme/app_theme.dart';
import '../widgets/auth_widgets.dart';
import 'signup_screen.dart';
import 'forgot_password_screen.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> with SingleTickerProviderStateMixin {
  final _formKey = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _obscure = true;
  bool _isValid = false;
  
  late final AnimationController _shakeController;
  late final Animation<double> _shakeAnimation;
  String? _passwordError;

  @override
  void initState() {
    super.initState();
    _email.addListener(_validateForm);
    _password.addListener(_validateForm);
    
    _shakeController = AnimationController(vsync: this, duration: const Duration(milliseconds: 400));
    _shakeAnimation = TweenSequence<double>([
      TweenSequenceItem(tween: Tween(begin: 0.0, end: 10.0), weight: 1),
      TweenSequenceItem(tween: Tween(begin: 10.0, end: -10.0), weight: 2),
      TweenSequenceItem(tween: Tween(begin: -10.0, end: 10.0), weight: 2),
      TweenSequenceItem(tween: Tween(begin: 10.0, end: -10.0), weight: 2),
      TweenSequenceItem(tween: Tween(begin: -10.0, end: 0.0), weight: 1),
    ]).animate(CurvedAnimation(parent: _shakeController, curve: Curves.linear));
  }

  void _validateForm() {
    final emailValid = _email.text.contains('@') && _email.text.contains('.');
    final passValid = _password.text.isNotEmpty;
    if (_isValid != (emailValid && passValid)) {
      setState(() => _isValid = emailValid && passValid);
    }
  }

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    _shakeController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    setState(() => _passwordError = null);
    final auth = context.read<AuthProvider>();
    try {
      await auth.login(_email.text, _password.text);
      if (mounted) Navigator.of(context).popUntil((r) => r.isFirst);
    } on ApiException catch (e) {
      if (e.message.toLowerCase().contains('credential') || e.message.toLowerCase().contains('password') || e.message.toLowerCase().contains('invalid')) {
        setState(() => _passwordError = 'Invalid email or password');
        _shakeController.forward(from: 0.0);
      } else {
        _snack(e.message);
      }
    } catch (_) {
      _snack('Something went wrong. Please try again.');
    }
  }

  void _snack(String msg) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg, style: GoogleFonts.inter(color: Colors.white)),
        backgroundColor: Colors.red.shade800,
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  Widget _buildGiftPattern() {
    return IgnorePointer(
      child: Opacity(
        opacity: 0.04,
        child: SingleChildScrollView(
          physics: const NeverScrollableScrollPhysics(),
          child: Wrap(
            spacing: 30,
            runSpacing: 40,
            children: List.generate(
              120,
              (index) => const Icon(Icons.card_giftcard, color: Colors.white, size: 28),
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final busy = context.watch<AuthProvider>().busy;

    return Scaffold(
      backgroundColor: const Color(0xFF2E0911), // Dark maroon background
      body: Stack(
        children: [
          // Subtle gift box background pattern
          Positioned.fill(child: _buildGiftPattern()),

          SafeArea(
            bottom: false,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // Top Header (Logo & Welcome)
                Expanded(
                  child: SingleChildScrollView(
                    physics: const BouncingScrollPhysics(),
                    padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 20),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const SizedBox(height: 20),
                        // The Pickabuuu Logo (assuming BrandLogo asset has the ribbon style)
                        const BrandLogo(height: 180),
                        const SizedBox(height: 24),
                        Text(
                          'Welcome back',
                          style: AppTheme.display(32, color: Colors.white),
                          textAlign: TextAlign.center,
                        ),
                        const SizedBox(height: 10),
                        Text(
                          'Create wishlists. Grant wishes. Never guess again.',
                          style: GoogleFonts.inter(fontSize: 13, color: Colors.white.withValues(alpha: 0.85), fontWeight: FontWeight.w400),
                          textAlign: TextAlign.center,
                        ),
                        const SizedBox(height: 30),
                      ],
                    ),
                  ),
                ),

                // Bottom Sheet (Auth Form)
                Container(
                  decoration: const BoxDecoration(
                    color: Color(0xFFFBF8F5), // Creamy white
                    borderRadius: BorderRadius.vertical(top: Radius.circular(32)),
                  ),
                  padding: const EdgeInsets.fromLTRB(24, 32, 24, 40),
                  child: Form(
                    key: _formKey,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          'Continue with email',
                          style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w700, color: const Color(0xFF2A0912)),
                        ),
                        const SizedBox(height: 16),
                        
                        // Email Input
                        TextFormField(
                          controller: _email,
                          keyboardType: TextInputType.emailAddress,
                          cursorColor: const Color(0xFF671424),
                          style: GoogleFonts.inter(fontSize: 15, color: const Color(0xFF2A0912)),
                          decoration: InputDecoration(
                            hintText: 'Email address',
                            hintStyle: GoogleFonts.inter(color: Colors.grey.shade400, fontSize: 14),
                            filled: true,
                            fillColor: Colors.white,
                            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
                            enabledBorder: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(8),
                              borderSide: BorderSide(color: Colors.grey.shade300),
                            ),
                            focusedBorder: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(8),
                              borderSide: const BorderSide(color: Color(0xFF671424), width: 1.5),
                            ),
                            errorBorder: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(8),
                              borderSide: const BorderSide(color: Colors.red),
                            ),
                            focusedErrorBorder: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(8),
                              borderSide: const BorderSide(color: Colors.red, width: 1.5),
                            ),
                          ),
                          validator: (v) => (v == null || !v.contains('@')) ? 'Enter a valid email' : null,
                        ),
                        const SizedBox(height: 12),
                        
                        // Password Input
                        AnimatedBuilder(
                          animation: _shakeController,
                          builder: (context, child) {
                            return Transform.translate(
                              offset: Offset(_shakeAnimation.value, 0),
                              child: child,
                            );
                          },
                          child: TextFormField(
                            controller: _password,
                            obscureText: _obscure,
                            cursorColor: const Color(0xFF671424),
                            style: GoogleFonts.inter(fontSize: 15, color: const Color(0xFF2A0912)),
                            decoration: InputDecoration(
                              hintText: 'Password',
                              hintStyle: GoogleFonts.inter(color: Colors.grey.shade400, fontSize: 14),
                              errorText: _passwordError,
                              filled: true,
                              fillColor: Colors.white,
                              contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
                              enabledBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(8),
                                borderSide: BorderSide(color: Colors.grey.shade300),
                              ),
                              focusedBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(8),
                                borderSide: const BorderSide(color: Color(0xFF671424), width: 1.5),
                              ),
                              errorBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(8),
                                borderSide: const BorderSide(color: Colors.red),
                              ),
                              focusedErrorBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(8),
                                borderSide: const BorderSide(color: Colors.red, width: 1.5),
                              ),
                              suffixIcon: IconButton(
                                icon: Icon(_obscure ? Icons.visibility_off_outlined : Icons.visibility_outlined, color: Colors.grey.shade400, size: 20),
                                onPressed: () => setState(() => _obscure = !_obscure),
                              ),
                            ),
                            validator: (v) => (v == null || v.isEmpty) ? 'Enter your password' : null,
                            onFieldSubmitted: (_) => _submit(),
                          ),
                        ),
                        
                        // Forgot Password Link
                        Align(
                          alignment: Alignment.centerRight,
                          child: TextButton(
                            onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => ForgotPasswordScreen(initialEmail: _email.text.trim()))),
                            style: TextButton.styleFrom(
                              padding: const EdgeInsets.symmetric(vertical: 8),
                              minimumSize: Size.zero,
                              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                            ),
                            child: Text(
                              'Forgot password?',
                              style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.w600, color: const Color(0xFF671424)),
                            ),
                          ),
                        ),
                        const SizedBox(height: 16),
                        
                        // Continue Button
                        ElevatedButton(
                          onPressed: (busy || !_isValid) ? null : _submit,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF580F1C),
                            foregroundColor: Colors.white,
                            disabledBackgroundColor: Colors.grey.shade300,
                            disabledForegroundColor: Colors.grey.shade500,
                            padding: const EdgeInsets.symmetric(vertical: 16),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                            elevation: 0,
                          ),
                          child: busy 
                              ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                              : Text('CONTINUE', style: GoogleFonts.inter(fontSize: 15, fontWeight: FontWeight.bold, letterSpacing: 1.0)),
                        ),
                        const SizedBox(height: 24),
                        
                        // Divider
                        Row(
                          children: [
                            Expanded(child: Divider(color: const Color(0xFFC8A97E).withValues(alpha: 0.6), thickness: 1)),
                            Padding(
                              padding: const EdgeInsets.symmetric(horizontal: 16),
                              child: Text('or', style: GoogleFonts.inter(fontSize: 13, color: Colors.grey.shade600, fontWeight: FontWeight.w500)),
                            ),
                            Expanded(child: Divider(color: const Color(0xFFC8A97E).withValues(alpha: 0.6), thickness: 1)),
                          ],
                        ),
                        const SizedBox(height: 24),
                        
                        // Google Sign In
                        OutlinedButton.icon(
                          onPressed: busy ? null : () async {
                            final auth = context.read<AuthProvider>();
                            final success = await AuthService.signInWithGoogle();
                            if (!context.mounted) return;
                            if (success) {
                              await auth.bootstrap();
                              if (context.mounted) Navigator.of(context).popUntil((r) => r.isFirst);
                            }
                          },
                          icon: Image.network('https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Google_%22G%22_logo.svg/120px-Google_%22G%22_logo.svg.png', height: 18),
                          label: Text('Continue with Google', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600, color: const Color(0xFF2A0912))),
                          style: OutlinedButton.styleFrom(
                            backgroundColor: Colors.transparent,
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                            side: BorderSide(color: Colors.grey.shade400, width: 1),
                            elevation: 0,
                          ),
                        ),
                        /*
                        const SizedBox(height: 12),
                        
                        // Apple Sign In
                        OutlinedButton.icon(
                          onPressed: busy ? null : () {
                            _snack('Apple Sign-In coming soon!');
                          },
                          icon: const Icon(Icons.apple, color: Colors.black, size: 22),
                          label: Text('Continue with Apple', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600, color: const Color(0xFF2A0912))),
                          style: OutlinedButton.styleFrom(
                            backgroundColor: Colors.transparent,
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                            side: BorderSide(color: Colors.grey.shade400, width: 1),
                            elevation: 0,
                          ),
                        ),
                        */
                        
                        const SizedBox(height: 32),
                        
                        // Terms
                        Text(
                          'By continuing, you agree to our\nTerms & Privacy Policy.',
                          textAlign: TextAlign.center,
                          style: GoogleFonts.inter(fontSize: 12, color: Colors.grey.shade600, height: 1.5, fontWeight: FontWeight.w500),
                        ),
                        
                        const SizedBox(height: 24),
                        
                        // Sign Up
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              'New to Pickabuuu? ',
                              style: GoogleFonts.inter(fontSize: 14, color: Colors.grey.shade700),
                            ),
                            GestureDetector(
                              onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const SignUpScreen())),
                              child: Text(
                                'Sign up',
                                style: GoogleFonts.inter(
                                  fontSize: 14, 
                                  fontWeight: FontWeight.bold, 
                                  color: const Color(0xFF671424),
                                  decoration: TextDecoration.underline,
                                  decorationColor: const Color(0xFF671424),
                                ),
                              ),
                            ),
                          ],
                        ),
                        
                        // SafeArea bottom spacing
                        SizedBox(height: MediaQuery.of(context).padding.bottom),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
