import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:url_launcher/url_launcher.dart';
import '../theme/app_theme.dart';
import '../widgets/auth_widgets.dart';
import '../config/app_config.dart';

class VendorSubscriptionScreen extends StatelessWidget {
  final Map<String, dynamic> vendor;
  const VendorSubscriptionScreen({super.key, required this.vendor});

  Future<void> _launchSubscriptionWeb() async {
    final url = Uri.parse('${AppConfig.webAppUrl}/vendor/subscription');
    if (!await launchUrl(url, mode: LaunchMode.externalApplication)) {
      debugPrint('Could not launch $url');
    }
  }

  @override
  Widget build(BuildContext context) {
    final isActive = vendor['subscription_active'] == true;

    return Scaffold(
      backgroundColor: AppTheme.cream,
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        title: Text('My Subscription', style: GoogleFonts.inter(color: AppTheme.ink, fontSize: 16, fontWeight: FontWeight.w700)),
        iconTheme: const IconThemeData(color: AppTheme.ink),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: isActive ? _buildActiveState() : _buildUpgradeState(context),
      ),
    );
  }

  Widget _buildActiveState() {
    return Column(
      children: [
        const SizedBox(height: 32),
        Container(
          padding: const EdgeInsets.all(32),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(24),
            border: Border.all(color: AppTheme.primary.withValues(alpha: 0.3)),
            boxShadow: [
              BoxShadow(color: AppTheme.primary.withValues(alpha: 0.1), blurRadius: 20, offset: const Offset(0, 10)),
            ],
          ),
          child: Column(
            children: [
              const Icon(Icons.check_circle, size: 64, color: AppTheme.primary),
              const SizedBox(height: 24),
              Text(
                'You\'re a Pro Member!',
                style: AppTheme.display(28),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 16),
              Text(
                'Your profile is supercharged. You have unlimited access to all buyer leads and maximum visibility to couples.',
                style: GoogleFonts.inter(fontSize: 15, color: AppTheme.ink.withValues(alpha: 0.7)),
                textAlign: TextAlign.center,
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildUpgradeState(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          padding: const EdgeInsets.all(24),
          decoration: BoxDecoration(
            color: const Color(0xFFC4933A).withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(24),
            border: Border.all(color: const Color(0xFFC4933A).withValues(alpha: 0.3)),
          ),
          child: Column(
            children: [
              const Icon(Icons.workspace_premium, size: 48, color: Color(0xFFC4933A)),
              const SizedBox(height: 16),
              Text(
                'Upgrade to Pro',
                style: AppTheme.display(24).copyWith(color: AppTheme.ink),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 8),
              Text(
                'Get unlimited leads and zero commission on your bookings.',
                style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink.withValues(alpha: 0.7)),
                textAlign: TextAlign.center,
              ),
            ],
          ),
        ),
        const SizedBox(height: 32),
        _buildFeatureItem(Icons.all_inclusive, 'Unlimited Lead Access', 'See contact details of every couple who inquires.'),
        _buildFeatureItem(Icons.visibility, 'Priority Placement', 'Rank higher in search results across your city.'),
        _buildFeatureItem(Icons.percent, 'Zero Commission', 'Keep 100% of what you earn. We don\'t take a cut.'),
        const SizedBox(height: 48),
        PrimaryActionButton(
          onPressed: _launchSubscriptionWeb,
          label: 'Subscribe Now',
        ),
        const SizedBox(height: 16),
        Text(
          'You will be securely redirected to our website to complete the payment via Razorpay.',
          style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.5)),
          textAlign: TextAlign.center,
        ),
      ],
    );
  }

  Widget _buildFeatureItem(IconData icon, String title, String description) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 24),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: AppTheme.primary.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(icon, color: AppTheme.primary, size: 24),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: GoogleFonts.inter(fontSize: 16, fontWeight: FontWeight.w700, color: AppTheme.ink)),
                const SizedBox(height: 4),
                Text(description, style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink.withValues(alpha: 0.6))),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
