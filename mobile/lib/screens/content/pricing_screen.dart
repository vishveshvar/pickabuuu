import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../theme/app_theme.dart';
import '../../widgets/app_widgets.dart';

class PricingScreen extends StatefulWidget {
  const PricingScreen({super.key});

  @override
  State<PricingScreen> createState() => _PricingScreenState();
}

class _PricingScreenState extends State<PricingScreen> {
  String? _purchasing;

  final List<Map<String, dynamic>> _plans = [
    {
      'id': 'free',
      'name': 'Free',
      'price': 0,
      'tagline': 'No card needed.',
      'features': ['3 wishlists on sign-up', 'Never expires', 'All features'],
      'highlight': false,
    },
    {
      'id': 'starter',
      'name': 'Starter',
      'price': 199,
      'tagline': 'Top up whenever you need.',
      'features': ['3 more wishlists', 'Never expires', 'All features'],
      'highlight': false,
    },
    {
      'id': 'popular',
      'name': 'Popular',
      'price': 499,
      'tagline': 'Enough for every occasion.',
      'features': ['10 wishlists', 'Never expires', 'All features'],
      'highlight': true,
    },
    {
      'id': 'unlimited',
      'name': 'Unlimited',
      'price': 1499,
      'tagline': 'One year. No limits.',
      'features': ['Unlimited wishlists for 1 year', 'All features included', 'Valid from date of purchase'],
      'highlight': false,
    },
  ];

  Future<void> _purchase(String id) async {
    if (id == 'free') return;
    setState(() => _purchasing = id);
    await Future.delayed(const Duration(milliseconds: 600));
    if (!mounted) return;
    setState(() => _purchasing = null);
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Payment gateway coming soon. Credits will be added automatically.')),
    );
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
      body: SingleChildScrollView(
        padding: const EdgeInsets.only(bottom: 40),
        child: Column(
          children: [
            // Hero
            Container(
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  colors: [Color(0xFF530D18), Color(0xFF3F0A12)], // matching --gradient-ink
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
              ),
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 48),
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Container(height: 1, width: 40, color: AppTheme.accent.withValues(alpha: 0.55)),
                      const SizedBox(width: 12),
                      const Text('♦', style: TextStyle(fontSize: 10, color: AppTheme.accent)),
                      const SizedBox(width: 12),
                      Container(height: 1, width: 40, color: AppTheme.accent.withValues(alpha: 0.55)),
                    ],
                  ),
                  const SizedBox(height: 24),
                  Text(
                    'PICKABUUU · PRICING',
                    style: GoogleFonts.inter(
                      fontSize: 10,
                      fontWeight: FontWeight.bold,
                      letterSpacing: 2.5,
                      color: AppTheme.cream.withValues(alpha: 0.5),
                    ),
                  ),
                  const SizedBox(height: 20),
                  Text(
                    'Simple, honest',
                    textAlign: TextAlign.center,
                    style: AppTheme.display(42, color: AppTheme.cream),
                  ),
                  Text(
                    'pricing.',
                    textAlign: TextAlign.center,
                    style: GoogleFonts.playfairDisplay(
                      fontSize: 42,
                      fontStyle: FontStyle.italic,
                      color: AppTheme.accent,
                      height: 1.1,
                    ),
                  ),
                  const SizedBox(height: 20),
                  Text(
                    'Pay once. Credits never expire. Start free — no card required.',
                    textAlign: TextAlign.center,
                    style: GoogleFonts.inter(fontSize: 15, color: AppTheme.cream.withValues(alpha: 0.6)),
                  ),
                  const SizedBox(height: 32),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Container(height: 1, width: 40, color: AppTheme.accent.withValues(alpha: 0.55)),
                      const SizedBox(width: 12),
                      const Text('♦', style: TextStyle(fontSize: 10, color: AppTheme.accent)),
                      const SizedBox(width: 12),
                      Container(height: 1, width: 40, color: AppTheme.accent.withValues(alpha: 0.55)),
                    ],
                  ),
                ],
              ),
            ),

            const SizedBox(height: 32),

            // Plans
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Column(
                children: _plans.map((p) => _buildPlanCard(p)).toList(),
              ),
            ),

            const SizedBox(height: 40),
            
            // Earn Free
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: AppCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'EARN CREDITS FREE',
                      style: GoogleFonts.inter(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                        letterSpacing: 2,
                        color: AppTheme.primary,
                      ),
                    ),
                    const SizedBox(height: 16),
                    _buildFeatureRow(Icons.check, 'Refer a friend.', 'When someone you refer signs up and creates their first wishlist, you get 1 free credit.'),
                    const SizedBox(height: 12),
                    _buildFeatureRow(Icons.check, 'Complete 3 wishlists.', 'Mark all items on 3 past wishlists as received or not received, and earn 1 free credit.'),
                  ],
                ),
              ),
            )
          ],
        ),
      ),
    );
  }

  Widget _buildPlanCard(Map<String, dynamic> plan) {
    final bool isHighlighted = plan['highlight'];
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      decoration: BoxDecoration(
        color: isHighlighted ? AppTheme.primary.withValues(alpha: 0.05) : Colors.white,
        border: Border.all(
          color: isHighlighted ? AppTheme.primary : AppTheme.line,
          width: isHighlighted ? 2 : 1,
        ),
        borderRadius: BorderRadius.circular(16),
      ),
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (isHighlighted)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Row(
                children: [
                  const Icon(Icons.star, size: 14, color: AppTheme.primary),
                  const SizedBox(width: 4),
                  Text(
                    'MOST POPULAR',
                    style: GoogleFonts.inter(
                      fontSize: 10,
                      fontWeight: FontWeight.bold,
                      letterSpacing: 1.5,
                      color: AppTheme.primary,
                    ),
                  ),
                ],
              ),
            ),
          Text(plan['name'], style: AppTheme.display(24, color: AppTheme.primary)),
          const SizedBox(height: 4),
          Text(plan['tagline'], style: GoogleFonts.inter(fontSize: 13, color: AppTheme.ink.withValues(alpha: 0.6))),
          const SizedBox(height: 16),
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                plan['price'] == 0 ? 'Free' : '₹${plan['price']}',
                style: AppTheme.display(36),
              ),
              if (plan['id'] == 'unlimited')
                Padding(
                  padding: const EdgeInsets.only(bottom: 6, left: 4),
                  child: Text('/yr', style: GoogleFonts.inter(color: AppTheme.ink.withValues(alpha: 0.6))),
                ),
            ],
          ),
          const SizedBox(height: 24),
          ...List<String>.from(plan['features']).map((f) => Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Icon(Icons.check, size: 16, color: AppTheme.primary),
                    const SizedBox(width: 8),
                    Expanded(child: Text(f, style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink.withValues(alpha: 0.8)))),
                  ],
                ),
              )),
          const SizedBox(height: 24),
          SizedBox(
            width: double.infinity,
            height: 48,
            child: ElevatedButton(
              onPressed: plan['id'] == 'free' || _purchasing == plan['id'] ? null : () => _purchase(plan['id']),
              style: ElevatedButton.styleFrom(
                backgroundColor: isHighlighted ? AppTheme.primary : AppTheme.ink,
                foregroundColor: Colors.white,
                elevation: 0,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
              ),
              child: _purchasing == plan['id']
                  ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                  : Text(
                      plan['id'] == 'free' ? 'INCLUDED ON SIGNUP' : 'BUY NOW',
                      style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.bold, letterSpacing: 1.5),
                    ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFeatureRow(IconData icon, String title, String desc) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 18, color: AppTheme.primary),
        const SizedBox(width: 8),
        Expanded(
          child: RichText(
            text: TextSpan(
              style: GoogleFonts.inter(fontSize: 13, color: AppTheme.ink.withValues(alpha: 0.7), height: 1.4),
              children: [
                TextSpan(text: '$title ', style: const TextStyle(fontWeight: FontWeight.bold, color: AppTheme.ink)),
                TextSpan(text: desc),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
