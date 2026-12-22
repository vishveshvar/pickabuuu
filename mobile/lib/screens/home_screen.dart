import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import 'package:share_plus/share_plus.dart';
import '../config/app_config.dart';
import '../providers/auth_provider.dart';
import '../services/api_client.dart';
import '../models/wishlist.dart';
import '../models/commitment.dart';
import '../theme/app_theme.dart';
import '../widgets/app_widgets.dart';
import 'wishlist_detail_screen.dart';
import 'create_wishlist_screen.dart';
import 'credits_screen.dart';
import '../widgets/skeleton.dart';
import 'planner_home_screen.dart' as planner;

enum _Tab { active, past, gifts }



IconData _eventIcon(String type) {
  switch (type) {
    case 'birthday':
    case 'milestone_birthday':
    case 'first_birthday':
      return Icons.cake_outlined;
    case 'wedding':
    case 'engagement':
    case 'reception':
    case 'anniversary':
    case 'valentines':
      return Icons.favorite_outline;
    case 'baby_shower':
    case 'godh_bharai':
    case 'naming':
      return Icons.child_friendly_outlined;
    case 'house_warming':
    case 'housewarming':
      return Icons.home_outlined;
    case 'graduation':
      return Icons.school_outlined;
    case 'new_job':
      return Icons.work_outline;
    default:
      return Icons.card_giftcard;
  }
}

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _api = ApiClient.instance;
  List<Wishlist> _lists = [];
  List<MyCommitment> _commitments = [];
  bool _loading = true;
  String? _error;
  _Tab _tab = _Tab.active;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; });
    try {
      final wls = await _api.get('/wishlists');
      final cms = await _api.get('/commitments/mine');
      if (!mounted) return;
      setState(() {
        _lists = (wls as List).map((e) => Wishlist.fromJson(Map<String, dynamic>.from(e))).toList();
        _commitments = (cms as List).map((e) => MyCommitment.fromJson(Map<String, dynamic>.from(e))).toList();
        _loading = false;
      });
    } catch (e) {
      if (mounted) setState(() { _error = '$e'; _loading = false; });
    }
  }

  Future<void> _newList() async {
    final created = await Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => const CreateWishlistScreen()),
    );
    if (created == true) _load();
  }

  Future<void> _shareList(Wishlist l) async {
    final url = '${AppConfig.webAppUrl}/w/${l.slug}';
    final text = 'Check out my wishlist "${l.title}" on Pickabuuu — pick a gift you\'d love to give: $url';
    await Share.share(text, subject: l.title);
  }

  void _open(Wishlist l) {
    Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => WishlistDetailScreen(wishlist: l)),
    ).then((_) => _load());
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;
    final firstName = (user?.name?.isNotEmpty == true)
        ? user!.name!.split(' ').first
        : (user?.email.split('@').first ?? 'there');

    final active = _lists.where((l) => l.isActive).toList();
    final past = _lists.where((l) => !l.isActive).toList();
    // Past lists not yet wrapped up — likely have gifts to confirm.
    final unconfirmedPast = past.where((l) => !l.creditAwarded && l.status != 'closed').toList();
    final totalViews = _lists.fold<int>(0, (s, l) => s + l.viewsCount);
    final totalItems = _lists.fold<int>(0, (s, l) => s + l.itemsCount);
    final totalGifted = _lists.fold<int>(0, (s, l) => s + l.fulfilledCount);
    final totalCommitted = _lists.fold<int>(0, (s, l) => s + l.committedCount);
    final giftedPct = totalItems > 0 ? ((totalGifted / totalItems) * 100).round() : 0;
    final committedPct = totalItems > 0 ? ((totalCommitted / totalItems) * 100).round() : 0;
    final credits = user?.totalCredits ?? 0;
    final photo = user?.photoUrl;
    final hasPhoto = photo != null && photo.isNotEmpty;

    return Scaffold(
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _newList,
        icon: const Icon(Icons.add),
        label: const Text('New list'),
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 96),
          children: [
            const CenteredHeaderLogo(),
            // ── Greeting ──
            Text('Hey $firstName', style: AppTheme.accentFont(22)),
            const SizedBox(height: 2),
            Text(
              active.isNotEmpty
                  ? 'Your ${active.length} active wishlist${active.length == 1 ? '' : 's'}'
                  : "Let's make gifting easy",
              style: AppTheme.display(28),
            ),
            const SizedBox(height: 16),

            if (_loading)
              const SkeletonBlock(hero: true, cards: 2)
            else if (_error != null)
              EmptyState(
                icon: Icons.error_outline,
                title: "Couldn't load",
                subtitle: _error!,
                action: OutlinedButton.icon(
                  onPressed: _load,
                  icon: const Icon(Icons.refresh_rounded, size: 18),
                  label: const Text('Try again'),
                ),
              )
            else if (_lists.isEmpty) ...[
              // First-time: no wishlists yet — a warm CTA instead of zeros.
              _EmptyHero(onCreate: _newList),
              if (_commitments.isNotEmpty) ...[
                const SizedBox(height: 20),
                const SectionHeader(label: 'Your gifts', title: 'Gifts you have given'),
                const SizedBox(height: 12),
                ..._commitments.map((c) => _CommitmentCard(commitment: c, onChanged: _load).padded()),
              ],
            ]
            else ...[
              // ── Hero / profile banner ──
              _ProfileBanner(
                firstName: firstName,
                photo: photo,
                credits: credits,
                listsCount: _lists.length,
                views: totalViews,
                items: totalItems,
                gifted: totalGifted,
                committed: totalCommitted,
                activeCount: active.length,
                pastCount: past.length,
                giftedPct: giftedPct,
                committedPct: committedPct,
                onNewList: _newList,
                onCredits: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const CreditsScreen()),
                ),
              ),
              const SizedBox(height: 16),

              // ── Planner Nudge ──
              AppCard(
                child: InkWell(
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const planner.PlannerHomeScreen()),
                  ),
                  borderRadius: BorderRadius.circular(16),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    child: Row(
                      children: [
                        Container(
                          height: 40, width: 40,
                          decoration: BoxDecoration(color: AppTheme.accent.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(12)),
                          child: const Icon(Icons.event_note_outlined, size: 20, color: AppTheme.accent),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('Event Planner', style: AppTheme.display(16)),
                              const SizedBox(height: 2),
                              Text('Plan your next celebration completely free', style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.6))),
                            ],
                          ),
                        ),
                        const Icon(Icons.chevron_right_rounded, size: 20, color: AppTheme.primary),
                      ],
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 16),

              // ── Confirm past gifts nudge ──
              if (unconfirmedPast.isNotEmpty) ...[
                _ConfirmGiftsNudge(
                  list: unconfirmedPast.first,
                  onOpen: () => _open(unconfirmedPast.first),
                ),
                const SizedBox(height: 16),
              ],

              // ── Add-a-photo nudge ──
              if (!hasPhoto) ...[
                AppCard(
                  child: Row(
                    children: [
                      Container(
                        height: 36, width: 36,
                        decoration: BoxDecoration(color: AppTheme.accent.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(12)),
                        child: const Icon(Icons.camera_alt_outlined, size: 18, color: AppTheme.accent),
                      ),
                      const SizedBox(width: 12),
                      const Expanded(child: Text('Add a profile photo so friends recognise you', style: TextStyle(fontSize: 13))),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
              ],

              // ── Tabs ──
              _TabBar(
                tab: _tab,
                activeCount: active.length,
                pastCount: past.length,
                giftsCount: _commitments.length,
                onChanged: (t) => setState(() => _tab = t),
              ),
              const SizedBox(height: 14),

              // ── Tab content ──
              if (_tab == _Tab.active)
                _lists.isEmpty
                    ? const _EmptyBlock(icon: Icons.card_giftcard, title: 'No wishlists yet', subtitle: 'Tap "New list" to create your first one.')
                    : Column(children: active.map((l) => _ListCard(list: l, onOpen: () => _open(l), onShare: () => _shareList(l)).padded()).toList())
              else if (_tab == _Tab.past)
                past.isEmpty
                    ? const _EmptyBlock(icon: Icons.history, title: 'No closed wishlists yet', subtitle: 'Past events will show up here.')
                    : Column(children: past.map((l) => _ListCard(list: l, onOpen: () => _open(l), onShare: () => _shareList(l)).padded()).toList())
              else
                _commitments.isEmpty
                    ? const _EmptyBlock(icon: Icons.volunteer_activism_outlined, title: 'No gifts yet', subtitle: "When you commit on a friend's wishlist, it'll appear here.")
                    : Column(children: _commitments.map((c) => _CommitmentCard(commitment: c, onChanged: _load).padded()).toList()),
            ],
          ],
        ),
      ),
    );
  }
}

extension _Pad on Widget {
  Widget padded() => Padding(padding: const EdgeInsets.only(bottom: 12), child: this);
}

// ── Hero / profile banner ───────────────────────────────────────────────────
class _ProfileBanner extends StatelessWidget {
  final String firstName;
  final String? photo;
  final int credits, listsCount, views, items, gifted, committed, activeCount, pastCount, giftedPct, committedPct;
  final VoidCallback onNewList;
  final VoidCallback onCredits;

  const _ProfileBanner({
    required this.firstName,
    required this.photo,
    required this.credits,
    required this.listsCount,
    required this.views,
    required this.items,
    required this.gifted,
    required this.committed,
    required this.activeCount,
    required this.pastCount,
    required this.giftedPct,
    required this.committedPct,
    required this.onNewList,
    required this.onCredits,
  });

  @override
  Widget build(BuildContext context) {
    return BrandPanel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Top row: avatar + name + credits
          Row(
            children: [
              _avatar(),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('$listsCount wish list${listsCount == 1 ? '' : 's'}'.toUpperCase(),
                        style: GoogleFonts.inter(fontSize: 10, letterSpacing: 2, fontWeight: FontWeight.w600, color: AppTheme.cream.withValues(alpha: 0.6))),
                    const SizedBox(height: 2),
                    Text("$firstName's Wish Lists", style: AppTheme.display(20, color: AppTheme.cream)),
                  ],
                ),
              ),
              _creditsChip(),
            ],
          ),
          const SizedBox(height: 16),

          // Stat tiles (2×2)
          Row(children: [
            Expanded(child: _StatTile(icon: Icons.visibility_outlined, label: 'Total views', value: '$views')),
            const SizedBox(width: 10),
            Expanded(child: _StatTile(icon: Icons.checklist_rtl, label: 'Total items', value: '$items')),
          ]),
          const SizedBox(height: 10),
          Row(children: [
            Expanded(child: _StatTile(icon: Icons.favorite_outline, label: 'Gifted', value: '$gifted')),
            const SizedBox(width: 10),
            Expanded(child: _StatTile(icon: Icons.group_outlined, label: 'Committed', value: '$committed')),
          ]),
          const SizedBox(height: 16),

          Container(height: 1, color: AppTheme.cream.withValues(alpha: 0.12)),
          const SizedBox(height: 12),

          // Summary + new list
          Row(
            children: [
              Expanded(
                child: Wrap(
                  spacing: 14,
                  runSpacing: 4,
                  children: [
                    _summary('$activeCount', 'active'),
                    _summary('$pastCount', 'past'),
                    if (items > 0) _summary('$giftedPct%', 'gifted'),
                    if (items > 0 && committed > 0) _summary('$committedPct%', 'committed'),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              TextButton.icon(
                onPressed: onNewList,
                style: TextButton.styleFrom(
                  backgroundColor: AppTheme.cream,
                  foregroundColor: AppTheme.primary,
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                ),
                icon: const Icon(Icons.add, size: 16),
                label: Text('New list', style: GoogleFonts.inter(fontWeight: FontWeight.w600, fontSize: 12)),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _summary(String value, String label) => RichText(
        text: TextSpan(
          children: [
            TextSpan(text: value, style: GoogleFonts.inter(color: AppTheme.cream, fontWeight: FontWeight.w700, fontSize: 13)),
            TextSpan(text: ' $label', style: GoogleFonts.inter(color: AppTheme.cream.withValues(alpha: 0.7), fontSize: 13)),
          ],
        ),
      );

  Widget _creditsChip() => GestureDetector(
        onTap: onCredits,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          decoration: BoxDecoration(color: AppTheme.cream.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(20)),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.stars_rounded, size: 14, color: AppTheme.accent),
              const SizedBox(width: 4),
              Text('$credits', style: GoogleFonts.inter(color: AppTheme.cream, fontWeight: FontWeight.w600, fontSize: 13)),
              const SizedBox(width: 2),
              Icon(Icons.chevron_right, size: 14, color: AppTheme.cream.withValues(alpha: 0.6)),
            ],
          ),
        ),
      );

  Widget _avatar() {
    final initial = Center(
      child: Text(firstName.isNotEmpty ? firstName[0].toUpperCase() : 'U', style: AppTheme.display(20, color: AppTheme.cream)),
    );
    return Container(
      height: 52, width: 52,
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(color: AppTheme.cream.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(16)),
      child: (photo != null && photo!.isNotEmpty)
          ? Image.network(photo!, fit: BoxFit.cover, errorBuilder: (_, _, _) => initial)
          : initial,
    );
  }
}

class _StatTile extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  const _StatTile({required this.icon, required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppTheme.cream.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            height: 30, width: 30,
            decoration: BoxDecoration(color: AppTheme.cream.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(10)),
            child: Icon(icon, size: 16, color: AppTheme.cream.withValues(alpha: 0.85)),
          ),
          const SizedBox(height: 10),
          Text(value, style: GoogleFonts.inter(fontSize: 24, fontWeight: FontWeight.w500, color: AppTheme.cream, height: 1)),
          const SizedBox(height: 3),
          Text(label.toUpperCase(),
              style: GoogleFonts.inter(fontSize: 9, letterSpacing: 1, color: AppTheme.cream.withValues(alpha: 0.5))),
        ],
      ),
    );
  }
}

// ── Tab bar ─────────────────────────────────────────────────────────────────
class _TabBar extends StatelessWidget {
  final _Tab tab;
  final int activeCount, pastCount, giftsCount;
  final ValueChanged<_Tab> onChanged;
  const _TabBar({required this.tab, required this.activeCount, required this.pastCount, required this.giftsCount, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        _pill('Active', activeCount, _Tab.active),
        const SizedBox(width: 8),
        _pill('Past', pastCount, _Tab.past),
        const SizedBox(width: 8),
        _pill('Gifts', giftsCount, _Tab.gifts),
      ],
    );
  }

  Widget _pill(String label, int count, _Tab t) {
    final selected = tab == t;
    return GestureDetector(
      onTap: () => onChanged(t),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
        decoration: BoxDecoration(
          color: selected ? AppTheme.primary : Colors.white,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: selected ? AppTheme.primary : AppTheme.line),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(label,
                style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w600, color: selected ? AppTheme.cream : AppTheme.ink)),
            if (count > 0) ...[
              const SizedBox(width: 5),
              Text('· $count',
                  style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.w600, color: selected ? AppTheme.cream.withValues(alpha: 0.75) : AppTheme.ink.withValues(alpha: 0.5))),
            ],
          ],
        ),
      ),
    );
  }
}

// ── Wishlist card ───────────────────────────────────────────────────────────
class _ListCard extends StatelessWidget {
  final Wishlist list;
  final VoidCallback onOpen;
  final VoidCallback onShare;
  const _ListCard({required this.list, required this.onOpen, required this.onShare});

  String _when() {
    final d = list.daysUntil;
    if (d == null) return '';
    if (d > 0) return 'In $d day${d == 1 ? '' : 's'}';
    if (d == 0) return 'Today';
    return '${d.abs()}d ago';
  }

  @override
  Widget build(BuildContext context) {
    final progress = list.itemsCount > 0 ? (list.fulfilledCount / list.itemsCount) : 0.0;
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppTheme.line),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          InkWell(
            onTap: onOpen,
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                children: [
                  Row(
                    children: [
                      Container(
                        height: 52, width: 52,
                        decoration: BoxDecoration(color: AppTheme.primary.withValues(alpha: 0.08), borderRadius: BorderRadius.circular(14)),
                        child: Icon(_eventIcon(list.eventType), color: AppTheme.primary),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(list.title, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppTheme.display(17)),
                                ),
                                StatusChip(list.status, list.isActive ? AppTheme.accent : Colors.blueGrey),
                              ],
                            ),
                            const SizedBox(height: 5),
                            Row(
                              children: [
                                Icon(Icons.calendar_today, size: 12, color: AppTheme.ink.withValues(alpha: 0.45)),
                                const SizedBox(width: 5),
                                Text(_when(), style: TextStyle(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.55))),
                                if (list.itemsCount > 0) ...[
                                  Text('  ·  ', style: TextStyle(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.4))),
                                  Text('${list.fulfilledCount}/${list.itemsCount} gifted',
                                      style: TextStyle(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.55))),
                                ],
                              ],
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  if (list.itemsCount > 0) ...[
                    const SizedBox(height: 12),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(6),
                      child: LinearProgressIndicator(
                        value: progress, minHeight: 6,
                        backgroundColor: AppTheme.primary.withValues(alpha: 0.1),
                        color: AppTheme.primary,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
          Container(height: 1, color: AppTheme.line),
          Row(
            children: [
              Expanded(
                child: TextButton.icon(
                  onPressed: onOpen,
                  style: TextButton.styleFrom(foregroundColor: AppTheme.primary, padding: const EdgeInsets.symmetric(vertical: 12)),
                  icon: const Text('View list', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                  label: const Icon(Icons.arrow_forward, size: 15),
                ),
              ),
              Container(width: 1, height: 24, color: AppTheme.line),
              Expanded(
                child: TextButton.icon(
                  onPressed: onShare,
                  style: TextButton.styleFrom(foregroundColor: AppTheme.ink.withValues(alpha: 0.6), padding: const EdgeInsets.symmetric(vertical: 12)),
                  icon: const Icon(Icons.ios_share_rounded, size: 15),
                  label: const Text('Share', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

// ── Commitment (gift) card ──────────────────────────────────────────────────
class _CommitmentCard extends StatelessWidget {
  final MyCommitment commitment;
  final VoidCallback onChanged;
  const _CommitmentCard({required this.commitment, required this.onChanged});

  Future<void> _cancel(BuildContext context) async {
    final messenger = ScaffoldMessenger.of(context);
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Cancel this gift?'),
        content: Text('"${commitment.itemName}" will become available again for others to gift.'),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(false), child: const Text('Keep it')),
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            style: TextButton.styleFrom(foregroundColor: const Color(0xFFB3261E)),
            child: const Text('Cancel gift'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
    try {
      await ApiClient.instance.delete('/commitments/${commitment.id}');
      messenger.showSnackBar(const SnackBar(content: Text('Gift cancelled — the item is free again.')));
      onChanged();
    } on ApiException catch (e) {
      messenger.showSnackBar(SnackBar(content: Text(e.message)));
    } catch (_) {
      messenger.showSnackBar(const SnackBar(content: Text("Couldn't cancel this gift.")));
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = commitment;
    final eventName = (c.eventName != null && c.eventName!.isNotEmpty) ? c.eventName! : c.eventType;
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppTheme.line),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (c.itemImage != null && c.itemImage!.isNotEmpty)
            AspectRatio(
              aspectRatio: 16 / 9,
              child: Image.network(c.itemImage!, fit: BoxFit.cover,
                  errorBuilder: (_, _, _) => Container(color: AppTheme.cream, child: const Icon(Icons.card_giftcard, color: AppTheme.primary))),
            ),
          Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(c.itemName, style: AppTheme.display(17), maxLines: 2, overflow: TextOverflow.ellipsis),
                const SizedBox(height: 3),
                Text('For $eventName',
                    style: TextStyle(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.6))),
                if (c.pledgeAmount != null) ...[
                  const SizedBox(height: 6),
                  Text('Pledged ₹${c.pledgeAmount!.toStringAsFixed(0)}',
                      style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
                ],
                if (c.giftMessage != null && c.giftMessage!.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Text('"${c.giftMessage}"',
                      maxLines: 2, overflow: TextOverflow.ellipsis,
                      style: TextStyle(fontSize: 12, fontStyle: FontStyle.italic, color: AppTheme.ink.withValues(alpha: 0.6))),
                ],
                if (c.thankYouMessage != null && c.thankYouMessage!.isNotEmpty) ...[
                  const SizedBox(height: 10),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: AppTheme.accent.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: AppTheme.accent.withValues(alpha: 0.2)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Icon(Icons.favorite, size: 11, color: AppTheme.accent),
                            const SizedBox(width: 4),
                            Text('THANK-YOU RECEIVED',
                                style: GoogleFonts.inter(fontSize: 9, letterSpacing: 1, fontWeight: FontWeight.w700, color: AppTheme.accent)),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Text('"${c.thankYouMessage}"',
                            style: TextStyle(fontSize: 12, fontStyle: FontStyle.italic, color: AppTheme.ink.withValues(alpha: 0.8))),
                      ],
                    ),
                  ),
                ],
                const SizedBox(height: 12),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    if (c.slug != null && c.slug!.isNotEmpty)
                      TextButton.icon(
                        onPressed: () async {
                          await Share.share('${AppConfig.webAppUrl}/w/${c.slug}');
                        },
                        style: TextButton.styleFrom(foregroundColor: AppTheme.primary, padding: const EdgeInsets.symmetric(horizontal: 4), minimumSize: const Size(44, 32), tapTargetSize: MaterialTapTargetSize.shrinkWrap),
                        icon: const Text('View wishlist', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                        label: const Icon(Icons.open_in_new, size: 13),
                      )
                    else
                      const SizedBox(),
                    if (!c.isReceived)
                      TextButton.icon(
                        onPressed: () => _cancel(context),
                        style: TextButton.styleFrom(foregroundColor: AppTheme.ink.withValues(alpha: 0.55), padding: const EdgeInsets.symmetric(horizontal: 4), minimumSize: const Size(44, 32), tapTargetSize: MaterialTapTargetSize.shrinkWrap),
                        icon: const Icon(Icons.close, size: 13),
                        label: const Text('Cancel gift', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// ── "Confirm your gifts" nudge (past events) ────────────────────────────────
class _ConfirmGiftsNudge extends StatelessWidget {
  final Wishlist list;
  final VoidCallback onOpen;
  const _ConfirmGiftsNudge({required this.list, required this.onOpen});

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onOpen,
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: AppTheme.accent.withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: AppTheme.accent.withValues(alpha: 0.3)),
          ),
          child: Row(
            children: [
              Container(
                height: 38, width: 38,
                decoration: BoxDecoration(color: AppTheme.accent.withValues(alpha: 0.2), borderRadius: BorderRadius.circular(12)),
                child: const Icon(Icons.volunteer_activism_outlined, size: 18, color: AppTheme.accent),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Confirm gifts for "${list.title}"',
                        maxLines: 1, overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w700, color: AppTheme.ink)),
                    const SizedBox(height: 1),
                    Text('Mark what you received to thank your gifters.',
                        style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.6))),
                  ],
                ),
              ),
              Icon(Icons.chevron_right, color: AppTheme.ink.withValues(alpha: 0.35)),
            ],
          ),
        ),
      ),
    );
  }
}

// ── First-run empty hero ────────────────────────────────────────────────────
class _EmptyHero extends StatelessWidget {
  final VoidCallback onCreate;
  const _EmptyHero({required this.onCreate});

  @override
  Widget build(BuildContext context) {
    return BrandPanel(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.auto_awesome, color: AppTheme.accent, size: 28),
          const SizedBox(height: 16),
          Text('Your first wishlist\nis waiting', style: AppTheme.display(28, color: AppTheme.cream)),
          const SizedBox(height: 10),
          Text('Pick the occasion, add your wishes, share one link.',
              style: GoogleFonts.inter(fontSize: 14, height: 1.4, color: AppTheme.cream.withValues(alpha: 0.75))),
          const SizedBox(height: 22),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: onCreate,
              style: ElevatedButton.styleFrom(
                backgroundColor: AppTheme.cream,
                foregroundColor: AppTheme.primary,
                minimumSize: const Size(0, 50),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Text('Create my wishlist'),
                  const SizedBox(width: 8),
                  Icon(Icons.arrow_forward_rounded, size: 18, color: AppTheme.primary),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ── Small empty block ───────────────────────────────────────────────────────
class _EmptyBlock extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  const _EmptyBlock({required this.icon, required this.title, required this.subtitle});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(vertical: 44, horizontal: 24),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppTheme.line),
      ),
      child: Column(
        children: [
          Container(
            height: 52, width: 52,
            decoration: BoxDecoration(color: AppTheme.primary.withValues(alpha: 0.08), borderRadius: BorderRadius.circular(16)),
            child: Icon(icon, color: AppTheme.primary),
          ),
          const SizedBox(height: 14),
          Text(title, style: AppTheme.display(20)),
          const SizedBox(height: 6),
          Text(subtitle, textAlign: TextAlign.center, style: TextStyle(color: AppTheme.ink.withValues(alpha: 0.6))),
        ],
      ),
    );
  }
}
