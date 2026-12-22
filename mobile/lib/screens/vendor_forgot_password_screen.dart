import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/vendor_api_client.dart';
import '../theme/app_theme.dart';
import '../widgets/app_widgets.dart';

class VendorForgotPasswordScreen extends StatefulWidget {
  const VendorForgotPasswordScreen({super.key});

  @override
  State<VendorForgotPasswordScreen> createState() => _VendorForgotPasswordScreenState();
}

class _VendorForgotPasswordScreenState extends State<VendorForgotPasswordScreen> {
  int _step = 1;
  bool _busy = false;

  String _email = '';
  String _maskedEmail = '';
  String _maskedPhone = '';
  String? _otpMethod;
  String _otp = '';
  String _newPassword = '';
  bool _showPassword = false;

  final _api = VendorApiClient.instance;

  Future<void> _handleLookup() async {
    if (!_email.contains('@')) return;
    setState(() => _busy = true);
    try {
      final res = await _api.post('/vendor-auth/forgot-password', body: {'email': _email});
      setState(() {
        _maskedEmail = _maskEmail(res['email'] ?? '');
        _maskedPhone = _maskPhone(res['whatsapp'] ?? '');
        _step = 2;
      });
    } catch (e) {
      if (mounted) showAppToast(context, 'Vendor not found', isError: true);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _handleSendOtp(String method) async {
    setState(() => _busy = true);
    try {
      await _api.post('/vendor-auth/send-otp', body: {'email': _email, 'method': method});
      setState(() {
        _otpMethod = method;
        _step = 3;
      });
      if (mounted) showAppToast(context, 'OTP sent to your ${method == 'whatsapp' ? 'WhatsApp' : 'Email'}!');
    } catch (e) {
      if (mounted) showAppToast(context, 'Failed to send OTP', isError: true);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _handleReset() async {
    if (_otp.length != 6) {
      showAppToast(context, 'OTP must be 6 digits', isError: true);
      return;
    }
    if (_newPassword.length < 8) {
      showAppToast(context, 'Password must be at least 8 characters', isError: true);
      return;
    }

    setState(() => _busy = true);
    try {
      final res = await _api.post('/vendor-auth/reset-password', body: {
        'email': _email,
        'otp': _otp,
        'newPassword': _newPassword,
      });
      if (res['token'] != null) {
        await _api.saveToken(res['token']);
        if (!mounted) return;
        showAppToast(context, 'Password reset successfully!');
        // Pop back to shell or dashboard
        Navigator.popUntil(context, (route) => route.isFirst);
      }
    } catch (e) {
      if (mounted) showAppToast(context, 'Invalid OTP or request failed', isError: true);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  String _maskEmail(String email) {
    if (email.isEmpty) return "";
    final parts = email.split("@");
    if (parts.length != 2) return email;
    final name = parts[0];
    final domain = parts[1];
    if (name.length <= 2) return "$name***@$domain";
    return "${name[0]}${name[1]}***@$domain";
  }

  String _maskPhone(String phone) {
    if (phone.isEmpty) return "";
    final clean = phone.replaceAll(RegExp(r'\D'), "");
    if (clean.length < 4) return clean;
    return "+** *** *** ${clean.substring(clean.length - 4)}";
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.cream,
      appBar: AppBar(
        title: const Text('Reset Password', style: TextStyle(color: AppTheme.ink)),
        backgroundColor: Colors.transparent,
        elevation: 0,
        iconTheme: const IconThemeData(color: AppTheme.ink),
      ),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Icon(Icons.storefront, size: 48, color: AppTheme.primary),
              const SizedBox(height: 16),
              Text('Vendor Portal', textAlign: TextAlign.center, style: GoogleFonts.inter(fontWeight: FontWeight.bold, color: AppTheme.primary, letterSpacing: 1.5)),
              const SizedBox(height: 32),

              if (_step == 1) ...[
                Text('Enter your registered business email to find your account.', style: GoogleFonts.inter(color: AppTheme.ink.withValues(alpha: 0.6))),
                const SizedBox(height: 24),
                TextField(
                  onChanged: (v) => _email = v,
                  keyboardType: TextInputType.emailAddress,
                  decoration: InputDecoration(
                    prefixIcon: const Icon(Icons.mail_outline),
                    hintText: 'business@example.com',
                    filled: true,
                    fillColor: Colors.white,
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
                  ),
                ),
                const SizedBox(height: 24),
                ElevatedButton(
                  onPressed: _busy ? null : _handleLookup,
                  style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    backgroundColor: AppTheme.primary,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  child: _busy 
                      ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                      : const Text('Find account', style: TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.bold)),
                ),
              ],

              if (_step == 2) ...[
                Text('How do you want to receive your reset OTP?', style: GoogleFonts.inter(color: AppTheme.ink.withValues(alpha: 0.6))),
                const SizedBox(height: 24),
                
                _buildMethodCard('Send to Email', _maskedEmail, Icons.mail_outline, () => _handleSendOtp('email')),
                if (_maskedPhone.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  _buildMethodCard('Send to WhatsApp', _maskedPhone, Icons.message_outlined, () => _handleSendOtp('whatsapp'), color: const Color(0xFF25D366)),
                ],
                const SizedBox(height: 24),
                TextButton(
                  onPressed: () => setState(() => _step = 1),
                  child: const Text('Use a different email'),
                ),
              ],

              if (_step == 3) ...[
                Text('Enter the 6-digit OTP sent to your ${_otpMethod == 'whatsapp' ? 'WhatsApp' : 'Email'} and set a new password.', style: GoogleFonts.inter(color: AppTheme.ink.withValues(alpha: 0.6))),
                const SizedBox(height: 24),
                TextField(
                  onChanged: (v) => _otp = v,
                  keyboardType: TextInputType.number,
                  maxLength: 6,
                  textAlign: TextAlign.center,
                  style: const TextStyle(letterSpacing: 8, fontSize: 24, fontWeight: FontWeight.bold),
                  decoration: InputDecoration(
                    hintText: '000000',
                    filled: true,
                    fillColor: Colors.white,
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
                  ),
                ),
                const SizedBox(height: 16),
                TextField(
                  onChanged: (v) => _newPassword = v,
                  obscureText: !_showPassword,
                  decoration: InputDecoration(
                    prefixIcon: const Icon(Icons.lock_outline),
                    suffixIcon: IconButton(
                      icon: Icon(_showPassword ? Icons.visibility_off : Icons.visibility),
                      onPressed: () => setState(() => _showPassword = !_showPassword),
                    ),
                    hintText: 'New password (min. 8 characters)',
                    filled: true,
                    fillColor: Colors.white,
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
                  ),
                ),
                const SizedBox(height: 24),
                ElevatedButton(
                  onPressed: _busy ? null : _handleReset,
                  style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    backgroundColor: AppTheme.primary,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  child: _busy 
                      ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                      : const Text('Verify & Reset', style: TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.bold)),
                ),
                const SizedBox(height: 16),
                TextButton(
                  onPressed: () => setState(() => _step = 2),
                  child: const Text('Go back'),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildMethodCard(String title, String subtitle, IconData icon, VoidCallback onTap, {Color color = AppTheme.primary}) {
    return InkWell(
      onTap: _busy ? null : onTap,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: AppTheme.line),
        ),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: color.withValues(alpha: 0.1),
                shape: BoxShape.circle,
              ),
              child: Icon(icon, color: color),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                  Text(subtitle, style: TextStyle(color: AppTheme.ink.withValues(alpha: 0.6), fontSize: 12)),
                ],
              ),
            ),
            const Icon(Icons.arrow_forward_ios, size: 16, color: Colors.grey),
          ],
        ),
      ),
    );
  }
}
