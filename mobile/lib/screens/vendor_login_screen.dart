import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/vendor_api_client.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';
import '../constants/brand_logo_base64.dart';
import '../widgets/app_widgets.dart';
import 'vendor_dashboard_screen.dart';
import 'vendor_register_screen.dart';
import 'vendor_forgot_password_screen.dart';

class VendorLoginScreen extends StatefulWidget {
  const VendorLoginScreen({super.key});

  @override
  State<VendorLoginScreen> createState() => _VendorLoginScreenState();
}

class _VendorLoginScreenState extends State<VendorLoginScreen> {
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _obscure = true;
  bool _busy = false;

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _login() async {
    final e = _email.text.trim();
    final p = _password.text;
    if (e.isEmpty || p.isEmpty) return;
    
    setState(() => _busy = true);
    try {
      final res = await VendorApiClient.instance.post('/vendor-auth/login', body: {
        'email': e.toLowerCase(),
        'password': p,
      });
      if (res is Map && res['token'] != null) {
        await VendorApiClient.instance.saveToken(res['token']);
        if (!mounted) return;
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => const VendorDashboardScreen()),
        );
      }
    } on ApiException catch (err) {
      if (mounted) showAppToast(context, err.message, isError: true);
    } catch (_) {
      if (mounted) showAppToast(context, 'Invalid email or password.', isError: true);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.cream,
      appBar: AppBar(backgroundColor: Colors.transparent, elevation: 0),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 20),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Logo
              Center(child: Image.memory(kBrandLogoBytes, height: 64, fit: BoxFit.contain)),
              const SizedBox(height: 32),
              
              // Card
              Container(
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(24),
                  boxShadow: [
                    BoxShadow(color: Colors.black.withValues(alpha:0.04), blurRadius: 15, offset: const Offset(0, 5)),
                  ],
                  border: Border.all(color: AppTheme.line),
                ),
                padding: const EdgeInsets.all(32),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Icon(Icons.storefront_outlined, size: 20, color: AppTheme.primary),
                        const SizedBox(width: 8),
                        Text('VENDOR PORTAL', style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.w700, color: AppTheme.primary, letterSpacing: 1.2)),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Text('Vendor login', style: AppTheme.display(28)),
                    const SizedBox(height: 4),
                    Text('Enter your email and password to access your dashboard.', style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink.withValues(alpha:0.6))),
                    const SizedBox(height: 24),

                    // Email
                    TextField(
                      controller: _email,
                      keyboardType: TextInputType.emailAddress,
                      decoration: const InputDecoration(labelText: 'Email address', prefixIcon: Icon(Icons.email_outlined)),
                    ),
                    const SizedBox(height: 16),

                    // Password
                    TextField(
                      controller: _password,
                      obscureText: _obscure,
                      decoration: InputDecoration(
                        labelText: 'Password', 
                        prefixIcon: const Icon(Icons.lock_outline),
                        suffixIcon: IconButton(
                          icon: Icon(_obscure ? Icons.visibility_off : Icons.visibility, color: AppTheme.ink.withValues(alpha:0.5)),
                          onPressed: () => setState(() => _obscure = !_obscure),
                        ),
                      ),
                    ),
                    const SizedBox(height: 24),

                    // Forgot Password
                    Align(
                      alignment: Alignment.centerRight,
                      child: TextButton(
                        onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const VendorForgotPasswordScreen())),
                        child: Text('Forgot Password?', style: GoogleFonts.inter(fontSize: 13, color: AppTheme.primary, fontWeight: FontWeight.w600)),
                      ),
                    ),
                    const SizedBox(height: 16),
                    
                    // Submit
                    ElevatedButton(
                      onPressed: _busy ? null : _login,
                      child: _busy 
                        ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                        : const Text('Sign In to Dashboard'),
                    ),
                    const SizedBox(height: 16),
                    
                    // Register link
                    Center(
                      child: TextButton(
                        onPressed: () => Navigator.of(context).pushReplacement(
                          MaterialPageRoute(builder: (_) => const VendorRegisterScreen()),
                        ),
                        child: Text("Don't have a vendor account? Register", style: GoogleFonts.inter(fontSize: 13, color: AppTheme.primary, fontWeight: FontWeight.w600)),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
