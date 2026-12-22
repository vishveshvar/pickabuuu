import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/api_client.dart';
import '../models/app_notification.dart';
import '../theme/app_theme.dart';
import '../widgets/app_widgets.dart';
import '../widgets/skeleton.dart';

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});

  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  final _api = ApiClient.instance;
  List<AppNotification> _items = [];
  bool _loading = true;
  String? _error;
  
  int _offset = 0;
  bool _hasMore = true;
  bool _loadingMore = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; _offset = 0; _hasMore = true; });
    try {
      final data = await _api.get('/notifications', query: {'limit': 10, 'offset': 0});
      if (!mounted) return;
      final newItems = (data as List).map((e) => AppNotification.fromJson(Map<String, dynamic>.from(e))).toList();
      setState(() {
        _items = newItems;
        _hasMore = newItems.length == 10;
        _offset = newItems.length;
        _loading = false;
      });
    } catch (e) {
      if (mounted) setState(() { _error = '$e'; _loading = false; });
    }
  }

  Future<void> _loadMore() async {
    if (_loadingMore || !_hasMore) return;
    setState(() { _loadingMore = true; });
    try {
      final data = await _api.get('/notifications', query: {'limit': 10, 'offset': _offset});
      if (!mounted) return;
      final newItems = (data as List).map((e) => AppNotification.fromJson(Map<String, dynamic>.from(e))).toList();
      setState(() {
        _items.addAll(newItems);
        _hasMore = newItems.length == 10;
        _offset = _items.length;
        _loadingMore = false;
      });
    } catch (e) {
      if (mounted) setState(() { _loadingMore = false; });
    }
  }

  Future<void> _markRead(AppNotification n) async {
    if (n.isRead) return;
    setState(() {
      _items = _items.map((x) => x.id == n.id
          ? AppNotification(id: x.id, type: x.type, title: x.title, body: x.body, link: x.link, isRead: true, createdAt: x.createdAt)
          : x).toList();
    });
    try {
      await _api.put('/notifications/${n.id}/read');
    } catch (_) {/* optimistic; ignore */}
  }

  Future<void> _markAllRead() async {
    setState(() {
      _items = _items.map((x) => AppNotification(id: x.id, type: x.type, title: x.title, body: x.body, link: x.link, isRead: true, createdAt: x.createdAt)).toList();
    });
    try {
      await _api.post('/notifications/read-all');
    } catch (_) {}
  }

  String _ago(String? iso) {
    if (iso == null) return '';
    final t = DateTime.tryParse(iso);
    if (t == null) return '';
    final diff = DateTime.now().difference(t);
    if (diff.inMinutes < 1) return 'just now';
    if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
    if (diff.inHours < 24) return '${diff.inHours}h ago';
    if (diff.inDays < 7) return '${diff.inDays}d ago';
    return '${(diff.inDays / 7).floor()}w ago';
  }

  @override
  Widget build(BuildContext context) {
    final hasUnread = _items.any((n) => !n.isRead);
    return Scaffold(
      body: RefreshIndicator(
        onRefresh: _load,
        child: _loading
            ? const SkeletonList(cards: 4)
            : _error != null
                ? ErrorState(message: _error, onRetry: _load)
                : ListView(
                    padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
                    children: [
                      const CenteredHeaderLogo(),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('Notifications', style: AppTheme.display(28)),
                              const SizedBox(height: 2),
                              Text('Updates on your wishlists & gifts.', style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink.withValues(alpha: 0.6))),
                            ],
                          ),
                          Row(
                            children: [

                              if (hasUnread)
                                TextButton(
                                  onPressed: _markAllRead,
                                  child: Text('Mark all read', style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w600, color: AppTheme.primary)),
                                ),
                            ],
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      if (_items.isEmpty)
                        Padding(
                          padding: const EdgeInsets.symmetric(vertical: 90, horizontal: 24),
                          child: Column(
                            children: [
                              Icon(Icons.notifications_none_rounded, size: 48, color: AppTheme.primary.withValues(alpha: 0.35)),
                              const SizedBox(height: 14),
                              Text('No notifications yet', style: AppTheme.display(20)),
                              const SizedBox(height: 6),
                              Text("We'll let you know when something happens on your wishlists.",
                                  textAlign: TextAlign.center, style: TextStyle(color: AppTheme.ink.withValues(alpha: 0.6))),
                            ],
                          ),
                        )
                      else
                        ..._items.map((n) => Padding(
                          padding: const EdgeInsets.only(bottom: 8),
                          child: _NotificationTile(
                            n: n,
                            ago: _ago(n.createdAt),
                            onTap: () => _markRead(n),
                          ),
                        )),
                      if (_hasMore && _items.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.symmetric(vertical: 16),
                          child: _loadingMore
                              ? const Column(
                                  children: [
                                    SkeletonCard(),
                                    SizedBox(height: 8),
                                    SkeletonCard(),
                                  ],
                                )
                              : Center(
                                  child: TextButton(
                                    onPressed: _loadMore,
                                    child: Text('Show More', style: GoogleFonts.inter(fontWeight: FontWeight.w600, color: AppTheme.primary)),
                                  ),
                                ),
                        )
                    ],
                  ),
      ),
    );
  }
}

class _NotificationTile extends StatelessWidget {
  final AppNotification n;
  final String ago;
  final VoidCallback onTap;
  const _NotificationTile({required this.n, required this.ago, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: n.isRead ? Colors.white : AppTheme.accent.withValues(alpha: 0.07),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: n.isRead ? AppTheme.line : AppTheme.accent.withValues(alpha: 0.3)),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                height: 38, width: 38,
                decoration: BoxDecoration(color: AppTheme.primary.withValues(alpha: 0.08), borderRadius: BorderRadius.circular(12)),
                child: Icon(_iconFor(n.type), size: 18, color: AppTheme.primary),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(n.title,
                              style: GoogleFonts.inter(fontSize: 14, fontWeight: n.isRead ? FontWeight.w500 : FontWeight.w700, color: AppTheme.ink)),
                        ),
                        if (!n.isRead)
                          Container(height: 8, width: 8, decoration: const BoxDecoration(color: AppTheme.accent, shape: BoxShape.circle)),
                      ],
                    ),
                    if (n.body != null && n.body!.isNotEmpty) ...[
                      const SizedBox(height: 3),
                      Text(n.body!, style: TextStyle(fontSize: 13, color: AppTheme.ink.withValues(alpha: 0.65))),
                    ],
                    const SizedBox(height: 5),
                    Text(ago, style: GoogleFonts.inter(fontSize: 11, color: AppTheme.ink.withValues(alpha: 0.4))),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  IconData _iconFor(String type) {
    if (type.contains('commit')) return Icons.card_giftcard;
    if (type.contains('cheer')) return Icons.favorite;
    if (type.contains('thank')) return Icons.volunteer_activism;
    if (type.contains('cancel')) return Icons.undo;
    return Icons.notifications_outlined;
  }
}
