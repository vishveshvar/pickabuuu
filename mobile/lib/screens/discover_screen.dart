import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/api_client.dart';
import '../models/discover_item.dart';
import '../theme/app_theme.dart';
import '../widgets/app_widgets.dart';
import '../widgets/skeleton.dart';
import 'public_wishlist_screen.dart';

final ValueNotifier<int> discoverRefreshSignal = ValueNotifier<int>(0);

class DiscoverScreen extends StatefulWidget {
  const DiscoverScreen({super.key});

  @override
  State<DiscoverScreen> createState() => _DiscoverScreenState();
}

class _DiscoverScreenState extends State<DiscoverScreen> {
  final _api = ApiClient.instance;
  List<DiscoverItem> _items = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
    discoverRefreshSignal.addListener(_onGlobalRefresh);
  }

  @override
  void dispose() {
    discoverRefreshSignal.removeListener(_onGlobalRefresh);
    super.dispose();
  }

  void _onGlobalRefresh() {
    if (mounted) _load();
  }

  Future<void> _load() async {
    if (mounted) setState(() { _loading = true; _error = null; });
    try {
      final data = await _api.get('/wishlists/discover', query: {'limit': 30});
      final list = (data is Map ? data['wishlists'] : data) as List? ?? [];
      if (!mounted) return;
      setState(() {
        _items = list.map((e) => DiscoverItem.fromJson(Map<String, dynamic>.from(e))).toList();
        _loading = false;
      });
    } catch (e) {
      if (mounted) setState(() { _error = '$e'; _loading = false; });
    }
  }

  void _open(DiscoverItem d) {
    Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => PublicWishlistScreen(slug: d.slug)),
    ).then((_) => _load());
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: RefreshIndicator(
        onRefresh: _load,
        child: _loading
            ? const SkeletonList(cards: 5)
            : _error != null
                ? ErrorState(message: _error, onRetry: _load)
                : ListView(
                    padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
                    children: [
                      const CenteredHeaderLogo(),
                      Text('Discover', style: AppTheme.display(28)),
                      const SizedBox(height: 2),
                      Text('Public wishlists you can gift to — no account needed.',
                          style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink.withValues(alpha: 0.6))),
                      const SizedBox(height: 16),
                      if (_items.isEmpty)
                        Padding(
                          padding: const EdgeInsets.symmetric(vertical: 70, horizontal: 24),
                          child: Column(
                            children: [
                              Icon(Icons.explore_outlined, size: 46, color: AppTheme.primary.withValues(alpha: 0.35)),
                              const SizedBox(height: 14),
                              Text('Nothing here yet', style: AppTheme.display(20)),
                              const SizedBox(height: 6),
                              Text('Public wishlists will show up here as people share them.',
                                  textAlign: TextAlign.center, style: TextStyle(color: AppTheme.ink.withValues(alpha: 0.6))),
                            ],
                          ),
                        )
                      else
                        ..._items.map((d) => Padding(
                              padding: const EdgeInsets.only(bottom: 12),
                              child: _DiscoverCard(item: d, onTap: () => _open(d)),
                            )),
                    ],
                  ),
      ),
    );
  }
}

class _DiscoverCard extends StatelessWidget {
  final DiscoverItem item;
  final VoidCallback onTap;
  const _DiscoverCard({required this.item, required this.onTap});

  String _when() {
    final d = item.eventDate == null ? null : DateTime.tryParse(item.eventDate!);
    if (d == null) return '';
    final days = d.difference(DateTime.now()).inHours ~/ 24;
    if (days > 0) return 'In $days day${days == 1 ? '' : 's'}';
    if (days == 0) return 'Today';
    return '${days.abs()}d ago';
  }

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: AppTheme.line),
          ),
          child: Row(
            children: [
              Container(
                height: 52, width: 52,
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(color: AppTheme.primary.withValues(alpha: 0.08), borderRadius: BorderRadius.circular(16)),
                child: (item.ownerPhotoUrl != null && item.ownerPhotoUrl!.isNotEmpty)
                    ? Image.network(item.ownerPhotoUrl!, fit: BoxFit.cover, errorBuilder: (_, _, _) => Icon(occasionIconFor(item.eventType), color: AppTheme.primary))
                    : Icon(occasionIconFor(item.eventType), color: AppTheme.primary),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(item.title, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppTheme.display(17)),
                    const SizedBox(height: 3),
                    Text(
                      [
                        if (item.ownerName != null && item.ownerName!.isNotEmpty) 'by ${item.ownerName}',
                        if (_when().isNotEmpty) _when(),
                        '${item.itemCount} item${item.itemCount == 1 ? '' : 's'}',
                      ].join('  ·  '),
                      maxLines: 1, overflow: TextOverflow.ellipsis,
                      style: TextStyle(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.55)),
                    ),
                  ],
                ),
              ),
              Icon(Icons.chevron_right, color: AppTheme.ink.withValues(alpha: 0.3)),
            ],
          ),
        ),
      ),
    );
  }
}
