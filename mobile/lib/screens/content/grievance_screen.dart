import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../theme/app_theme.dart';
import '../../widgets/auth_widgets.dart';

class GrievanceScreen extends StatelessWidget {
  const GrievanceScreen({super.key});

  Future<void> _sendEmail() async {
    final url = Uri.parse('mailto:support@pickabuuu.app?subject=Support%20Request');
    if (!await launchUrl(url)) {
      debugPrint('Could not launch mail client');
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.cream,
      appBar: AppBar(
        backgroundColor: AppTheme.cream,
        elevation: 0,
        title: Text('Grievance Redressal', style: GoogleFonts.inter(color: AppTheme.ink, fontSize: 16, fontWeight: FontWeight.w700)),
        iconTheme: const IconThemeData(color: AppTheme.ink),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Pickabuuu', style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w700, letterSpacing: 1.5, color: AppTheme.primary)),
            const SizedBox(height: 8),
            Text('Grievance Redressal', style: AppTheme.display(32)),
            const SizedBox(height: 16),
            Text(
              'We take complaints, content reports and account issues seriously. Per the Information Technology Rules, 2021, you can reach our designated Grievance Officer using the details below.',
              style: GoogleFonts.inter(fontSize: 15, color: AppTheme.ink.withValues(alpha: 0.8), height: 1.5),
            ),
            const SizedBox(height: 32),
            Container(
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AppTheme.line),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('GRIEVANCE OFFICER', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.w700, letterSpacing: 1.2, color: AppTheme.primary)),
                  const SizedBox(height: 8),
                  Text('Pickabuuu Support Team', style: AppTheme.display(24)),
                  const SizedBox(height: 16),
                  GestureDetector(
                    onTap: _sendEmail,
                    child: Row(
                      children: [
                        const Icon(Icons.mail_outline, size: 20, color: AppTheme.primary),
                        const SizedBox(width: 8),
                        Text(
                          'support@pickabuuu.app',
                          style: GoogleFonts.inter(fontSize: 16, color: AppTheme.primary, decoration: TextDecoration.underline),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 24),
                  _buildBullet('Acknowledgement within 24 hours.'),
                  _buildBullet('Resolution within 15 days of receipt.'),
                  _buildBullet('For unlawful content, we act within 36 hours.'),
                ],
              ),
            ),
            const SizedBox(height: 24),
            Text(
              'Please include the wishlist link, screenshots and a clear description of the issue so we can investigate quickly. For payment issues include the order ID.',
              style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.5), height: 1.5),
            ),
            const SizedBox(height: 32),
            PrimaryActionButton(
              onPressed: _sendEmail,
              label: 'Email Support Now',
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildBullet(String text) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('• ', style: TextStyle(color: AppTheme.primary, fontSize: 16, fontWeight: FontWeight.bold)),
          Expanded(child: Text(text, style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink.withValues(alpha: 0.8)))),
        ],
      ),
    );
  }
}
