import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import 'package:share_plus/share_plus.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import '../config/app_config.dart';
import '../providers/auth_provider.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';
import '../widgets/app_widgets.dart';
import 'credits_screen.dart';
import 'edit_profile_screen.dart';
import 'content/pricing_screen.dart';
import 'content/about_screen.dart';
import 'content/legal_screen.dart';
import 'content/careers_screen.dart';
import 'content/reviews_screen.dart';
import 'content/blog_screen.dart';
import 'content/grievance_screen.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  final _api = ApiClient.instance;
  Map<String, dynamic>? _profile;
  Map<String, dynamic>? _creditsSummary;
  bool _loading = true;
  bool _photoBusy = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final pData = await _api.get('/profiles/me');
      final cData = await _api.get('/credits/summary');
      if (!mounted) return;
      setState(() {
        _profile = pData is Map ? Map<String, dynamic>.from(pData) : null;
        _creditsSummary = cData is Map ? Map<String, dynamic>.from(cData) : null;
        _loading = false;
      });
    } catch (_) {
      if (mounted) setState(() => _loading = false);
    }
  }

  String? _str(String key) {
    final v = _profile?[key];
    if (v == null) return null;
    final s = v.toString().trim();
    return s.isEmpty ? null : s;
  }

  Future<void> _editProfile() async {
    if (_profile == null) return;
    final saved = await Navigator.of(context).push<bool>(
      MaterialPageRoute(builder: (_) => EditProfileScreen(profile: _profile!)),
    );
    if (saved == true) _load();
  }

  // Photo: bottom sheet → pick from gallery, or remove.
  Future<void> _photoOptions() async {
    final hasPhoto = (context.read<AuthProvider>().user?.photoUrl ?? '').isNotEmpty;
    final choice = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: AppTheme.cream,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (ctx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const SizedBox(height: 12),
            ListTile(
              leading: const Icon(Icons.photo_library_outlined, color: AppTheme.primary),
              title: const Text('Choose from gallery'),
              onTap: () => Navigator.of(ctx).pop('pick'),
            ),
            if (hasPhoto)
              ListTile(
                leading: const Icon(Icons.delete_outline, color: Color(0xFFB3261E)),
                title: const Text('Remove photo'),
                textColor: const Color(0xFFB3261E),
                onTap: () => Navigator.of(ctx).pop('remove'),
              ),
            const SizedBox(height: 8),
          ],
        ),
      ),
    );
    if (choice == 'pick') {
      await _pickPhoto();
    } else if (choice == 'remove') {
      await _setPhoto(null);
    }
  }

  Future<void> _pickPhoto() async {
    try {
      final picked = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 1024, imageQuality: 85);
      if (picked == null) return;
      setState(() => _photoBusy = true);
      final url = await _api.uploadImage(picked.path);
      await _setPhoto(url);
    } on ApiException catch (e) {
      if (mounted) showAppToast(context, e.message, isError: true);
    } catch (_) {
      if (mounted) showAppToast(context, 'Could not upload the photo.', isError: true);
    } finally {
      if (mounted) setState(() => _photoBusy = false);
    }
  }

  Future<void> _setPhoto(String? url) async {
    setState(() => _photoBusy = true);
    try {
      await _api.put('/profiles/me', body: {'profile_photo_url': url});
      if (!mounted) return;
      await context.read<AuthProvider>().refresh();
      if (mounted) showAppToast(context, url == null ? 'Photo removed' : 'Profile photo updated');
    } on ApiException catch (e) {
      if (mounted) showAppToast(context, e.message, isError: true);
    } catch (_) {
      if (mounted) showAppToast(context, 'Could not update the photo.', isError: true);
    } finally {
      if (mounted) setState(() => _photoBusy = false);
    }
  }

  Future<void> _confirmSignOut() async {
    final auth = context.read<AuthProvider>();
    final yes = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Sign out?'),
        content: const Text('You can sign back in anytime.'),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(false), child: const Text('Cancel')),
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            style: TextButton.styleFrom(foregroundColor: const Color(0xFFB3261E)),
            child: const Text('Sign out'),
          ),
        ],
      ),
    );
    if (yes == true) auth.logout();
  }

  Future<void> _confirmDeleteAccount() async {
    final auth = context.read<AuthProvider>();
    final yes = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Account?'),
        content: const Text(
          'Are you sure you want to permanently delete your account? All your wishlists, items, and gift commitments will be deleted. This action cannot be undone.',
        ),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(false), child: const Text('Cancel')),
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            style: TextButton.styleFrom(foregroundColor: Colors.red),
            child: const Text('Delete Permanently', style: TextStyle(fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );
    if (yes == true) {
      try {
        await _api.delete('/profiles/me');
        if (mounted) showAppToast(context, 'Account deleted successfully.');
        await auth.logout();
      } on ApiException catch (e) {
        if (mounted) showAppToast(context, e.message, isError: true);
      } catch (_) {
        if (mounted) showAppToast(context, 'Could not delete account. Please try again.', isError: true);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;
    final name = user?.name?.isNotEmpty == true ? user!.name! : (user?.email.split('@').first ?? 'You');
    final email = user?.email ?? '';
    final credits = user?.totalCredits ?? 0;
    final photo = user?.photoUrl;
    final referral = _str('referral_code');

    return Scaffold(
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
          children: [
            const CenteredHeaderLogo(),
            // Header card
            BrandPanel(
              child: Row(
                children: [
                  GestureDetector(
                    onTap: _photoBusy ? null : _photoOptions,
                    child: Stack(
                      clipBehavior: Clip.none,
                      children: [
                        Container(
                          height: 60, width: 60,
                          clipBehavior: Clip.antiAlias,
                          decoration: BoxDecoration(color: AppTheme.cream.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(18)),
                          child: _photoBusy
                              ? const Center(child: SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: AppTheme.cream)))
                              : (photo != null && photo.isNotEmpty)
                                  ? Image.network(photo, fit: BoxFit.cover, errorBuilder: (_, _, _) => _initial(name))
                                  : _initial(name),
                        ),
                        Positioned(
                          bottom: -4, right: -4,
                          child: Container(
                            height: 24, width: 24,
                            decoration: BoxDecoration(color: AppTheme.accent, shape: BoxShape.circle, border: Border.all(color: AppTheme.primary, width: 2)),
                            child: const Icon(Icons.camera_alt, size: 12, color: Colors.white),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(name, style: AppTheme.display(22, color: AppTheme.cream), maxLines: 1, overflow: TextOverflow.ellipsis),
                        const SizedBox(height: 2),
                        Text(email, style: GoogleFonts.inter(fontSize: 13, color: AppTheme.cream.withValues(alpha: 0.7)), maxLines: 1, overflow: TextOverflow.ellipsis),
                        const SizedBox(height: 8),
                        GestureDetector(
                          onTap: () => Navigator.of(context).push(
                            MaterialPageRoute(builder: (_) => const CreditsScreen()),
                          ),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                            decoration: BoxDecoration(color: AppTheme.cream.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(20)),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(Icons.stars_rounded, size: 14, color: AppTheme.accent),
                                const SizedBox(width: 5),
                                Text('$credits credit${credits == 1 ? '' : 's'}',
                                    style: GoogleFonts.inter(color: AppTheme.cream, fontWeight: FontWeight.w600, fontSize: 12)),
                                const SizedBox(width: 4),
                                Icon(Icons.chevron_right, size: 15, color: AppTheme.cream.withValues(alpha: 0.6)),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            if (_loading)
              const Padding(padding: EdgeInsets.symmetric(vertical: 24), child: Center(child: CircularProgressIndicator()))
            else ...[
              // Referral card
              if (referral != null)
                AppCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const SectionHeader(label: 'Invite friends', title: 'Your referral code'),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Expanded(
                            child: InkWell(
                              onTap: () {
                                Clipboard.setData(ClipboardData(text: referral));
                                showAppToast(context, 'Referral code copied!');
                              },
                              borderRadius: BorderRadius.circular(12),
                              child: Container(
                                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                                decoration: BoxDecoration(
                                  color: AppTheme.cream,
                                  borderRadius: BorderRadius.circular(12),
                                  border: Border.all(color: AppTheme.line),
                                ),
                                child: Text(
                                  referral,
                                  style: GoogleFonts.inter(
                                    fontSize: 16,
                                    fontWeight: FontWeight.w700,
                                    letterSpacing: 1.5,
                                    color: AppTheme.primary,
                                  ),
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 10),
                          ElevatedButton.icon(
                            onPressed: () => Share.share(
                                'Join me on Pickabuuu — use my code $referral when you sign up: ${AppConfig.webAppUrl}/auth?ref=$referral'),
                            style: ElevatedButton.styleFrom(
                              minimumSize: const Size(0, 48),
                              padding: const EdgeInsets.symmetric(horizontal: 16),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                            ),
                            icon: const Icon(Icons.ios_share_rounded, size: 16),
                            label: const Text('Share'),
                          ),
                        ],
                      ),
                      if (_creditsSummary?['referrals'] != null) ...[
                        const SizedBox(height: 16),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceAround,
                          children: [
                            _statItem('Sent', _creditsSummary!['referrals']['total'] ?? 0),
                            _statItem('Pending', _creditsSummary!['referrals']['pending'] ?? 0),
                            _statItem('Rewarded', _creditsSummary!['referrals']['completed'] ?? 0),
                          ],
                        ),
                      ]
                    ],
                  ),
                ),
              const SizedBox(height: 16),

              // Details
              AppCard(
                padding: EdgeInsets.zero,
                child: Column(
                  children: [
                    _row(Icons.phone_outlined, 'Phone', _str('phone') ?? 'Not added'),
                    _divider(),
                    _row(Icons.location_city_outlined, 'City', _str('city') ?? 'Not added'),
                    _divider(),
                    _row(Icons.cake_outlined, 'Date of birth', _formatDob(_str('dob'))),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              // More (content pages via in-app web view)
              const SectionHeader(label: 'More', title: 'About & help'),
              const SizedBox(height: 12),
              AppCard(
                padding: EdgeInsets.zero,
                child: Column(
                  children: [

                    _linkRow(Icons.sell_outlined, 'Pricing', () => const PricingScreen()),
                    _divider(),
                    _linkRow(Icons.info_outline, 'About Pickabuuu', () => const AboutScreen()),
                    _divider(),
                    _linkRow(Icons.article_outlined, 'Blog', () => const BlogScreen()),
                    _divider(),
                    _linkRow(Icons.star_outline, 'Reviews', () => const ReviewsScreen()),
                    _divider(),
                    _linkRow(Icons.work_outline, 'Careers', () => const CareersScreen()),
                    _divider(),
                    _linkRow(Icons.shield_outlined, 'Privacy Policy', () => const LegalScreen(title: 'Privacy Policy', date: 'Oct 2023', sections: LegalContent.privacySections)),
                    _divider(),
                    _linkRow(Icons.description_outlined, 'Terms of Service', () => const LegalScreen(title: 'Terms of Service', date: 'Oct 2023', sections: LegalContent.termsSections)),
                    _divider(),
                    _linkRow(Icons.support_agent_outlined, 'Grievance / Help', () => const GrievanceScreen()),
                  ],
                ),
              ),
              const SizedBox(height: 20),

              // Edit profile
              OutlinedButton.icon(
                onPressed: _editProfile,
                style: OutlinedButton.styleFrom(
                  foregroundColor: AppTheme.primary,
                  minimumSize: const Size(0, 50),
                  side: BorderSide(color: AppTheme.primary.withValues(alpha: 0.35)),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
                ),
                icon: const Icon(Icons.edit_outlined, size: 18),
                label: const Text('Edit profile', style: TextStyle(fontWeight: FontWeight.w600)),
              ),
              const SizedBox(height: 12),

              // Sign out
              OutlinedButton.icon(
                onPressed: _confirmSignOut,
                style: OutlinedButton.styleFrom(
                  foregroundColor: const Color(0xFFB3261E),
                  minimumSize: const Size(0, 52),
                  side: const BorderSide(color: Color(0x33B3261E)),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
                ),
                icon: const Icon(Icons.logout, size: 18),
                label: const Text('Sign out', style: TextStyle(fontWeight: FontWeight.w600)),
              ),
              const SizedBox(height: 12),

              // Delete Account (Danger Zone / Store Compliance)
              TextButton.icon(
                onPressed: _confirmDeleteAccount,
                style: TextButton.styleFrom(
                  foregroundColor: Colors.red[800],
                  minimumSize: const Size(0, 44),
                ),
                icon: const Icon(Icons.delete_forever_outlined, size: 18, color: Colors.red),
                label: const Text(
                  'Delete Account',
                  style: TextStyle(fontWeight: FontWeight.w600, color: Colors.red, fontSize: 13),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  String _formatDob(String? raw) {
    if (raw == null || raw.trim().isEmpty) return 'Not added';
    final dateOnly = raw.contains('T') ? raw.split('T')[0] : raw;
    try {
      final parsed = DateTime.parse(dateOnly);
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return "${parsed.day} ${months[parsed.month - 1]} ${parsed.year}";
    } catch (_) {
      return dateOnly;
    }
  }

  Widget _initial(String name) => Center(
        child: Text(name.isNotEmpty ? name[0].toUpperCase() : 'U', style: AppTheme.display(24, color: AppTheme.cream)),
      );

  Widget _divider() => Container(height: 1, color: AppTheme.line, margin: const EdgeInsets.symmetric(horizontal: 16));

  Widget _linkRow(IconData icon, String label, Widget Function() builder) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: () => Navigator.of(context).push(
          MaterialPageRoute(builder: (_) => builder()),
        ),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              Icon(icon, size: 20, color: AppTheme.ink.withValues(alpha: 0.55)),
              const SizedBox(width: 14),
              Expanded(child: Text(label, style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink))),
              Icon(Icons.chevron_right, size: 18, color: AppTheme.ink.withValues(alpha: 0.3)),
            ],
          ),
        ),
      ),
    );
  }

  Widget _row(IconData icon, String label, String value) {
    final muted = value == 'Not added';
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Row(
        children: [
          Icon(icon, size: 20, color: AppTheme.ink.withValues(alpha: 0.45)),
          const SizedBox(width: 14),
          Text(label, style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink.withValues(alpha: 0.7))),
          const Spacer(),
          Text(value,
              style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600, color: muted ? AppTheme.ink.withValues(alpha: 0.35) : AppTheme.ink)),
        ],
      ),
    );
  }

  Widget _statItem(String label, dynamic count) {
    return Column(
      children: [
        Text(count.toString(), style: GoogleFonts.inter(fontSize: 20, fontWeight: FontWeight.bold, color: AppTheme.primary)),
        const SizedBox(height: 2),
        Text(label, style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.6))),
      ],
    );
  }
}
