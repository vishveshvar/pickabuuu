import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:share_plus/share_plus.dart';
import '../services/api_client.dart';
import '../models/credit.dart';
import '../theme/app_theme.dart';
import '../widgets/app_widgets.dart';
import '../widgets/skeleton.dart';

class CreditsScreen extends StatefulWidget {
  const CreditsScreen({super.key});

  @override
  State<CreditsScreen> createState() => _CreditsScreenState();
}

class _CreditsScreenState extends State<CreditsScreen> {
  final _api = ApiClient.instance;
  CreditSummary? _summary;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    if (mounted) setState(() { _loading = true; _error = null; });
    try {
      final data = await _api.get('/credits/summary');
      if (!mounted) return;
      setState(() {
        _summary = data == null ? null : CreditSummary.fromJson(Map<String, dynamic>.from(data));
        _loading = false;
      });
    } catch (e) {
      if (mounted) setState(() { _error = '$e'; _loading = false; });
    }
  }

  String _ago(String? iso) {
    if (iso == null) return '';
    final t = DateTime.tryParse(iso);
    if (t == null) return '';
    final d = DateTime.now().difference(t);
    if (d.inDays >= 1) return '${d.inDays}d ago';
    if (d.inHours >= 1) return '${d.inHours}h ago';
    if (d.inMinutes >= 1) return '${d.inMinutes}m ago';
    return 'just now';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Credits')),
      body: RefreshIndicator(
        onRefresh: _load,
        child: _loading
            ? const SkeletonList(hero: true, cards: 3)
            : _error != null
                ? ErrorState(message: _error, onRetry: _load)
                : _body(),
      ),
    );
  }

  Widget _body() {
    final s = _summary;
    if (s == null) {
      return ListView(children: const [Padding(padding: EdgeInsets.all(40), child: Center(child: Text('No credit info available.')))]);
    }
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
      children: [
        // ── Balance hero ──
        BrandPanel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('YOUR BALANCE',
                  style: GoogleFonts.inter(fontSize: 10, letterSpacing: 2, fontWeight: FontWeight.w700, color: AppTheme.cream.withValues(alpha: 0.6))),
              const SizedBox(height: 6),
              Row(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text('${s.total}', style: AppTheme.display(56, color: AppTheme.cream)),
                  const SizedBox(width: 8),
                  Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: Text('credit${s.total == 1 ? '' : 's'}',
                        style: GoogleFonts.inter(fontSize: 15, color: AppTheme.cream.withValues(alpha: 0.7))),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(child: _balancePill(Icons.card_giftcard, 'Free', s.free, 'on sign-up')),
                  const SizedBox(width: 10),
                  Expanded(child: _balancePill(Icons.stars_rounded, 'Earned / paid', s.paid, 'earned back or bought')),
                ],
              ),
              const SizedBox(height: 14),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                decoration: BoxDecoration(color: AppTheme.cream.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(12)),
                child: Row(
                  children: [
                    const Icon(Icons.auto_awesome, size: 15, color: AppTheme.accent),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        s.nextBonusIn == 1
                            ? 'Your next completed wishlist earns a bonus credit!'
                            : '${s.nextBonusIn} more completions → a bonus credit',
                        style: GoogleFonts.inter(fontSize: 12.5, color: AppTheme.cream.withValues(alpha: 0.85)),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 20),

        // ── How to earn ──
        const SectionHeader(label: 'Earn free credits', title: 'Two ways to earn'),
        const SizedBox(height: 12),
        _earnCard(
          icon: Icons.verified_outlined,
          title: 'Complete your wishlists',
          body: 'Get 1 credit back each time you wrap up a wishlist. Every 3rd completion earns a bonus.',
        ),
        const SizedBox(height: 10),
        _earnCard(
          icon: Icons.group_add_outlined,
          title: 'Refer a friend',
          body: s.referralsCompleted > 0
              ? '${s.referralsCompleted} friend${s.referralsCompleted == 1 ? '' : 's'} joined. You both earn a credit when they sign up.'
              : 'Share your link — you both earn a credit when they join.',
          trailing: s.referralCode == null
              ? null
              : OutlinedButton.icon(
                  onPressed: () => Share.share(s.referralLink ?? 'Join me on Pickabuuu with code ${s.referralCode}'),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: AppTheme.primary,
                    side: BorderSide(color: AppTheme.primary.withValues(alpha: 0.3)),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                  ),
                  icon: const Icon(Icons.ios_share_rounded, size: 15),
                  label: Text(s.referralCode!, style: const TextStyle(fontWeight: FontWeight.w700, letterSpacing: 1)),
                ),
        ),
        const SizedBox(height: 24),

        // ── Recent activity ──
        if (s.recent.isNotEmpty) ...[
          const SectionHeader(label: 'History', title: 'Recent activity'),
          const SizedBox(height: 12),
          Container(
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18), border: Border.all(color: AppTheme.line)),
            clipBehavior: Clip.antiAlias,
            child: Column(
              children: [
                for (int i = 0; i < s.recent.length; i++) ...[
                  if (i > 0) Container(height: 1, color: AppTheme.line, margin: const EdgeInsets.symmetric(horizontal: 14)),
                  _txRow(s.recent[i]),
                ],
              ],
            ),
          ),
          const SizedBox(height: 20),
        ],

        // ── Buy more (packs live on web for now) ──
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: AppTheme.accent.withValues(alpha: 0.08),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: AppTheme.accent.withValues(alpha: 0.25)),
          ),
          child: Row(
            children: [
              const Icon(Icons.shopping_bag_outlined, size: 20, color: AppTheme.accent),
              const SizedBox(width: 12),
              Expanded(
                child: Text('Need more? Credit packs are available on pickabuuu.com — in-app purchase is coming soon.',
                    style: GoogleFonts.inter(fontSize: 13, height: 1.4, color: AppTheme.ink.withValues(alpha: 0.75))),
              ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        Center(
          child: Text('Credits never expire.',
              style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.5))),
        ),
      ],
    );
  }

  Widget _balancePill(IconData icon, String label, int value, String desc) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: AppTheme.cream.withValues(alpha: 0.08), borderRadius: BorderRadius.circular(14)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, size: 15, color: AppTheme.cream.withValues(alpha: 0.8)),
              const SizedBox(width: 6),
              Text('$value', style: GoogleFonts.inter(fontSize: 20, fontWeight: FontWeight.w600, color: AppTheme.cream)),
            ],
          ),
          const SizedBox(height: 4),
          Text(label.toUpperCase(), style: GoogleFonts.inter(fontSize: 9, letterSpacing: 1, fontWeight: FontWeight.w600, color: AppTheme.cream.withValues(alpha: 0.7))),
          Text(desc, style: GoogleFonts.inter(fontSize: 10, color: AppTheme.cream.withValues(alpha: 0.5))),
        ],
      ),
    );
  }

  Widget _earnCard({required IconData icon, required String title, required String body, Widget? trailing}) {
    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                height: 38, width: 38,
                decoration: BoxDecoration(color: AppTheme.primary.withValues(alpha: 0.08), borderRadius: BorderRadius.circular(12)),
                child: Icon(icon, size: 19, color: AppTheme.primary),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: AppTheme.display(16)),
                    const SizedBox(height: 3),
                    Text(body, style: GoogleFonts.inter(fontSize: 12.5, height: 1.4, color: AppTheme.ink.withValues(alpha: 0.65))),
                  ],
                ),
              ),
            ],
          ),
          if (trailing != null) ...[
            const SizedBox(height: 12),
            Align(alignment: Alignment.centerLeft, child: trailing),
          ],
        ],
      ),
    );
  }

  Widget _txRow(CreditTransaction tx) {
    final positive = tx.amount >= 0;
    return Padding(
      padding: const EdgeInsets.all(14),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(tx.reason.isNotEmpty ? tx.reason : tx.type,
                    style: GoogleFonts.inter(fontSize: 13.5, fontWeight: FontWeight.w500, color: AppTheme.ink)),
                const SizedBox(height: 2),
                Text(_ago(tx.createdAt), style: GoogleFonts.inter(fontSize: 11, color: AppTheme.ink.withValues(alpha: 0.45))),
              ],
            ),
          ),
          Text('${positive ? '+' : ''}${tx.amount}',
              style: GoogleFonts.inter(fontSize: 15, fontWeight: FontWeight.w700, color: positive ? const Color(0xFF2E7D32) : const Color(0xFFB3261E))),
        ],
      ),
    );
  }
}
