import 'dart:convert';
import 'dart:math';
import 'package:http/http.dart' as http;
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:flutter/services.dart';
import '../config/app_config.dart';
import '../providers/auth_provider.dart';
import '../services/api_client.dart';
import '../models/wishlist.dart';
import '../models/wish_item.dart';
import '../models/owner_commitment.dart';
import '../models/cheer.dart';
import '../theme/app_theme.dart';
import '../widgets/app_widgets.dart';
import '../widgets/skeleton.dart';
import '../widgets/settings_panel.dart';
import 'add_item_screen.dart';

class WishlistDetailScreen extends StatefulWidget {
  final Wishlist wishlist;
  const WishlistDetailScreen({super.key, required this.wishlist});

  @override
  State<WishlistDetailScreen> createState() => _WishlistDetailScreenState();
}

class _WishlistDetailScreenState extends State<WishlistDetailScreen> {
  final _api = ApiClient.instance;
  List<WishItem> _items = [];
  List<OwnerCommitment> _commitments = [];
  List<Cheer> _cheers = [];
  List<Map<String, dynamic>> _cohosts = [];
  bool _loading = true;
  String? _error;
  http.Client? _sseClient;

  late Wishlist _currentWishlist;

  // Local copies so the wrap-up state updates without leaving the screen.
  late String _status;
  late bool _creditAwarded;
  late int _viewsCount;
  late int _shareCount;

  @override
  void initState() {
    super.initState();
    _currentWishlist = widget.wishlist;
    _status = _currentWishlist.status;
    _creditAwarded = _currentWishlist.creditAwarded;
    _viewsCount = _currentWishlist.viewsCount;
    _shareCount = _currentWishlist.shareCount;
    _load();
    _connectTopicStream();
  }

  void _connectTopicStream() async {
    final base = AppConfig.baseUrl;
    final url = '$base/notifications/stream/topic/wishlist_${_currentWishlist.slug}';
    _sseClient = http.Client();
    try {
      final request = http.Request('GET', Uri.parse(url));
      final response = await _sseClient!.send(request);
      if (response.statusCode == 200) {
        response.stream.transform(utf8.decoder).transform(const LineSplitter()).listen((line) {
          if (line.startsWith('event: refresh')) {
            Future.delayed(Duration(milliseconds: Random().nextInt(1500)), () {
              if (mounted) _load(background: true);
            });
          }
        }, onDone: () {}, onError: (e) {});
      }
    } catch (e) {
      // Background sync, ignore error
    }
  }

  @override
  void dispose() {
    _sseClient?.close();
    super.dispose();
  }

  bool get _isPast {
    final d = _currentWishlist.daysUntil;
    return d != null && d < 0;
  }

  Future<void> _markComplete() async {
    try {
      await _api.put('/wishlists/${_currentWishlist.id}', body: {'status': 'closed'});
      if (!mounted) return;
      setState(() => _status = 'closed');
      _snack('Event marked complete. Confirm your gifts to claim your credit.');
    } on ApiException catch (e) {
      _snack(e.message, isError: true);
    } catch (_) {
      _snack('Could not update the wishlist. Please try again.', isError: true);
    }
  }

  Future<void> _claimCredit() async {
    try {
      await _api.put('/wishlists/${_currentWishlist.id}', body: {'credit_awarded': true});
      if (!mounted) return;
      setState(() => _creditAwarded = true);
      await context.read<AuthProvider>().refresh(); // update the credits chip
      _snack('≡ƒÄë 1 credit added to your account!');
    } on ApiException catch (e) {
      _snack(e.message, isError: true);
    } catch (_) {
      _snack('Could not claim the credit. Please try again.', isError: true);
    }
  }

  // The wrap-up prompt shown for a past event: mark complete ΓåÆ claim credit ΓåÆ done.
  Widget? _wrapUp() {
    if (_creditAwarded) {
      return _WrapUpCard(
        icon: Icons.verified_rounded,
        tone: const Color(0xFF2E7D32),
        title: 'Wrapped up',
        subtitle: 'This wishlist is complete and your credit is claimed.',
      );
    }
    if (!_isPast) return null;
    if (_status == 'closed') {
      return _WrapUpCard(
        icon: Icons.stars_rounded,
        tone: AppTheme.accent,
        title: 'Claim your credit',
        subtitle: 'Confirmed your gifts above? Wrap up this wishlist and get 1 credit back.',
        actionLabel: 'Claim 1 credit',
        onAction: _claimCredit,
      );
    }
    return _WrapUpCard(
      icon: Icons.event_available_rounded,
      tone: AppTheme.primary,
      title: 'Event over?',
      subtitle: 'Mark it complete to confirm the gifts you received and claim your credit.',
      actionLabel: 'Mark event complete',
      onAction: _markComplete,
    );
  }

  Future<void> _load({bool background = false}) async {
    if (mounted && !background) setState(() { _loading = true; _error = null; });
    try {
      final itemsData = await _api.get('/wish-items', query: {'wishlist_id': _currentWishlist.id});
      final cmData = await _api.get('/commitments', query: {'wishlist_id': _currentWishlist.id});
      List<Cheer> cheers = [];
      try {
        final cData = await _api.get('/cheers/${_currentWishlist.id}');
        cheers = (cData as List? ?? []).map((e) => Cheer.fromJson(Map<String, dynamic>.from(e))).toList();
      } catch (_) {}
      
      List<Map<String, dynamic>> cohosts = [];
      try {
        final chData = await _api.get('/cohosts/${_currentWishlist.id}');
        cohosts = List<Map<String, dynamic>>.from(chData as List);
      } catch (_) {}

      try {
        final wData = await _api.get('/wishlists/${_currentWishlist.id}');
        if (wData is Map) {
          final w = Wishlist.fromJson(Map<String, dynamic>.from(wData));
          if (mounted) {
            setState(() {
              _currentWishlist = w;
              _viewsCount = w.viewsCount;
              _shareCount = w.shareCount;
            });
          }
        }
      } catch (_) {}

      if (!mounted) return;
      setState(() {
        _items = (itemsData as List).map((e) => WishItem.fromJson(Map<String, dynamic>.from(e))).toList();
        _commitments = (cmData as List).map((e) => OwnerCommitment.fromJson(Map<String, dynamic>.from(e))).toList();
        _cheers = cheers;
        _cohosts = cohosts;
        _loading = false;
      });
    } catch (e) {
      if (mounted) setState(() { _error = '$e'; _loading = false; });
    }
  }

  Future<void> _refresh() => _load(background: true);

  Future<void> _deleteCheer(Cheer c) async {
    setState(() => _cheers = _cheers.where((x) => x.id != c.id).toList());
    try {
      await _api.delete('/cheers/${c.id}');
      _snack('Cheer deleted.');
    } on ApiException catch (e) {
      _snack(e.message, isError: true);
      _load();
    } catch (_) {
      _snack('Could not delete cheer.', isError: true);
      _load();
    }
  }

  Future<void> _flagCheer(Cheer c) async {
    final reasonCtrl = TextEditingController();
    final formKey = GlobalKey<FormState>();
    final flag = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Report cheer'),
        content: Form(
          key: formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text('Why are you reporting this cheer? It will be hidden immediately and sent for review.'),
              const SizedBox(height: 12),
              TextFormField(
                controller: reasonCtrl,
                decoration: const InputDecoration(labelText: 'Reason'),
                validator: (v) => (v == null || v.trim().isEmpty) ? 'Please enter a reason' : null,
              ),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(false), child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () { if (formKey.currentState!.validate()) Navigator.of(ctx).pop(true); },
            child: const Text('Report'),
          ),
        ],
      ),
    );
    
    if (flag != true) return;
    
    setState(() => _cheers = _cheers.where((x) => x.id != c.id).toList());
    try {
      await _api.post('/cheers/${c.id}/flag', body: {'reason': reasonCtrl.text.trim()});
      _snack('Cheer reported and hidden.');
    } on ApiException catch (e) {
      _snack(e.message, isError: true);
      _load();
    } catch (_) {
      _snack('Could not report cheer.', isError: true);
      _load();
    }
  }

  String get _shareUrl => '${AppConfig.webAppUrl}/w/${_currentWishlist.slug}';

  void _snack(String m, {bool isError = false}) {
    if (!mounted) return;
    showAppToast(context, m, isError: isError);
  }

  Future<void> _share() async {
    final title = _currentWishlist.title;
    final text =
        'Check out my wishlist "$title" on Pickabuuu ΓÇö pick a gift you\'d love to give: $_shareUrl';
    await Share.share(text, subject: title);
  }

  Future<void> _addItem() async {
    final added = await Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => AddItemScreen(wishlistId: _currentWishlist.id)),
    );
    if (added == true) _refresh();
  }

  Future<void> _editItem(WishItem item) async {
    final saved = await Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => AddItemScreen(wishlistId: _currentWishlist.id, existing: item)),
    );
    if (saved == true) _refresh();
  }

  Future<void> _deleteItem(WishItem item) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete item?'),
        content: Text('"${item.name}" will be removed from this wishlist. This can\'t be undone.'),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(false), child: const Text('Cancel')),
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            style: TextButton.styleFrom(foregroundColor: const Color(0xFFB3261E)),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
    try {
      await _api.delete('/wish-items/${item.id}');
      _snack('Item deleted');
      _refresh();
    } on ApiException catch (e) {
      _snack(e.message, isError: true);
    } catch (_) {
      _snack('Could not delete the item. Please try again.', isError: true);
    }
  }

  String _getEventBanner(String eventType) {
    if (_currentWishlist.heroImageUrl != null && _currentWishlist.heroImageUrl!.isNotEmpty) return _currentWishlist.heroImageUrl!;
    if (_currentWishlist.coverImageUrl != null && _currentWishlist.coverImageUrl!.isNotEmpty) return _currentWishlist.coverImageUrl!;
    final banners = {
      'birthday': '/banners/birthday.jpg',
      'anniversary': '/banners/anniversary.jpg',
      'just_because': '/banners/just_because.jpg',
      'baby_shower': '/banners/baby_shower.jpg',
      'wedding': '/banners/wedding.jpg',
      'other': '/banners/other.jpg',
    };
    final path = banners[eventType] ?? '/banners/other.jpg';
    return '${AppConfig.webAppUrl}$path';
  }

  @override
  Widget build(BuildContext context) {
    final w = _currentWishlist;
    final days = w.daysUntil ?? 0;
    String dateStr = '';
    if (w.eventDate != null && DateTime.tryParse(w.eventDate!) != null) {
      final d = DateTime.tryParse(w.eventDate!)!;
      final map = {1: 'Jan', 2: 'Feb', 3: 'Mar', 4: 'Apr', 5: 'May', 6: 'Jun', 7: 'Jul', 8: 'Aug', 9: 'Sep', 10: 'Oct', 11: 'Nov', 12: 'Dec'};
      dateStr = '${d.day} ${map[d.month]}';
      if (days > 0) {
        dateStr = 'In $days days · $dateStr';
      } else if (days == 0) {
        dateStr = 'Today! · $dateStr';
      } else {
        dateStr = '${days.abs()} days ago · $dateStr';
      }
    } else if (w.eventDate != null) {
      dateStr = w.eventDate!;
    }

    return DefaultTabController(
      length: 3,
      child: Scaffold(
        backgroundColor: AppTheme.cream,
        appBar: AppBar(
          title: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(w.title, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              if (dateStr.isNotEmpty) Text(dateStr, style: const TextStyle(fontSize: 12, color: Colors.grey)),
            ],
          ),
          actions: [
            IconButton(icon: const Icon(Icons.ios_share_rounded), onPressed: _share),
          ],
          bottom: const TabBar(
            labelColor: AppTheme.primary,
            unselectedLabelColor: Colors.grey,
            indicatorColor: AppTheme.primary,
            tabs: [
              Tab(text: 'Wishes'),
              Tab(text: 'Activity'),
              Tab(text: 'Manage'),
            ],
          ),
        ),
        floatingActionButton: FloatingActionButton.extended(
          onPressed: _addItem,
          backgroundColor: AppTheme.ink,
          foregroundColor: Colors.white,
          icon: const Icon(Icons.add),
          label: const Text('Add Wish'),
        ),
        body: RefreshIndicator(
          onRefresh: _refresh,
          child: _loading
              ? const SkeletonList(hero: false, cards: 4)
              : _error != null
                  ? ErrorState(message: _error, onRetry: _load)
                  : TabBarView(
                      children: [
                        _buildWishesTab(),
                        _buildActivityTab(),
                        _buildManageTab(),
                      ],
                    ),
        ),
      ),
    );
  }

  Widget _buildWishesTab() {
    final w = _currentWishlist;
    return CustomScrollView(
      slivers: [
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Small Hero Banner
                Container(
                  height: 140,
                  width: double.infinity,
                  margin: const EdgeInsets.only(bottom: 16),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(20),
                    image: DecorationImage(
                      image: NetworkImage(_getEventBanner(w.eventType)),
                      fit: BoxFit.cover,
                    ),
                  ),
                ),
                // Compact Hero Info
                Row(
                  children: [
                    CircleAvatar(
                      radius: 20,
                      backgroundImage: (w.ownerPhotoUrl != null && w.ownerPhotoUrl!.isNotEmpty) ? NetworkImage(w.ownerPhotoUrl!) : null,
                      child: (w.ownerPhotoUrl == null || w.ownerPhotoUrl!.isEmpty) ? Text((w.ownerName ?? 'U')[0].toUpperCase()) : null,
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(w.ownerName ?? 'Unknown', style: const TextStyle(fontWeight: FontWeight.bold)),
                          Text(w.eventType.toUpperCase(), style: const TextStyle(fontSize: 12, color: Colors.grey)),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(color: AppTheme.accent, borderRadius: BorderRadius.circular(12)),
                      child: Row(
                        children: [
                          Icon(w.visibility == 'private' ? Icons.lock : Icons.public, size: 12),
                          const SizedBox(width: 4),
                          Text(w.visibility.toUpperCase(), style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold)),
                        ],
                      ),
                    ),
                  ],
                ),
                if (w.wishmakerMessage != null && w.wishmakerMessage!.isNotEmpty) ...[
                  const SizedBox(height: 16),
                  Text('"${w.wishmakerMessage}"', style: GoogleFonts.inter(fontStyle: FontStyle.italic, color: AppTheme.ink.withValues(alpha: 0.7))),
                ],
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(child: _buildStatCard('Items', '${_items.length}')),
                    const SizedBox(width: 8),
                    Expanded(child: _buildStatCard('Committed', '${_items.where((i) => i.status == 'committed').length}')),
                    const SizedBox(width: 8),
                    Expanded(child: _buildStatCard('Available', '${_items.where((i) => i.status != 'committed').length}')),
                  ],
                ),
                const SizedBox(height: 16),
                if (_wrapUp() != null) ...[
                  _wrapUp()!,
                  const SizedBox(height: 16),
                ],
                // AI Assistant
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(color: AppTheme.primary.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(16)),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const Icon(Icons.auto_awesome, color: AppTheme.primary),
                          const SizedBox(width: 8),
                          Text('AI Gift Assistant', style: TextStyle(fontWeight: FontWeight.bold, color: AppTheme.primary)),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Text('Stuck for ideas? Tell us a little, get a thoughtful gift suggestion you can add with one tap.', style: TextStyle(fontSize: 12, color: AppTheme.primary.withValues(alpha: 0.8))),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Expanded(
                            flex: 2,
                            child: TextField(
                              decoration: InputDecoration(
                                hintText: 'Tell us about you (optional)',
                                hintStyle: const TextStyle(fontSize: 12),
                                isDense: true,
                                contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                                border: OutlineInputBorder(borderRadius: BorderRadius.circular(8), borderSide: BorderSide.none),
                                filled: true,
                                fillColor: Colors.white.withValues(alpha: 0.7),
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            flex: 1,
                            child: TextField(
                              keyboardType: TextInputType.number,
                              decoration: InputDecoration(
                                hintText: 'Budget (₹)',
                                hintStyle: const TextStyle(fontSize: 12),
                                isDense: true,
                                contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                                border: OutlineInputBorder(borderRadius: BorderRadius.circular(8), borderSide: BorderSide.none),
                                filled: true,
                                fillColor: Colors.white.withValues(alpha: 0.7),
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      ElevatedButton.icon(
                        onPressed: () => _snack('AI Suggestions coming soon in v1.1!'),
                        icon: const Icon(Icons.auto_awesome, size: 16),
                        label: const Text('Suggest gifts'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppTheme.ink,
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        if (_items.isEmpty)
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(32),
              child: Center(
                child: Column(
                  children: [
                    Icon(Icons.card_giftcard, size: 48, color: Colors.grey[300]),
                    const SizedBox(height: 16),
                    Text('Add your first wish', style: AppTheme.display(18)),
                    const SizedBox(height: 8),
                    const Text('Anything you\'d love, big or small.', style: TextStyle(color: Colors.grey)),
                  ],
                ),
              ),
            ),
          )
        else
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 80),
            sliver: SliverGrid(
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 2,
                childAspectRatio: 0.75,
                crossAxisSpacing: 12,
                mainAxisSpacing: 12,
              ),
              delegate: SliverChildBuilderDelegate(
                (ctx, i) => _ItemCard(
                  item: _items[i],
                  onTap: () => _editItem(_items[i]),
                  onEdit: () => _editItem(_items[i]),
                  onDelete: () => _deleteItem(_items[i]),
                ),
                childCount: _items.length,
              ),
            ),
          ),
      ],
    );
  }

  Widget _buildActivityTab() {
    final pending = _commitments.where((c) => !c.isReceived).toList();
    final received = _commitments.where((c) => c.isReceived).toList();

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        if (pending.isEmpty && received.isEmpty && _cheers.isEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 48),
            child: Center(
              child: Column(
                children: [
                  Icon(Icons.history, size: 48, color: Colors.grey[300]),
                  const SizedBox(height: 16),
                  Text('No activity yet', style: AppTheme.display(18)),
                  const SizedBox(height: 8),
                  const Text('Gifts and cheers will appear here.', style: TextStyle(color: Colors.grey)),
                ],
              ),
            ),
          ),
        if (pending.isNotEmpty || received.isNotEmpty) ...[
          Text('Commitments', style: AppTheme.display(20)),
          const SizedBox(height: 12),
          ...pending.map((c) => Padding(padding: const EdgeInsets.only(bottom: 8), child: _PendingGiftCard(c: c, onMarkReceived: () => _markReceived(c)))),
          ...received.map((c) => Padding(padding: const EdgeInsets.only(bottom: 8), child: _ReceivedGiftChip(c: c))),
          const SizedBox(height: 32),
        ],
        if (_cheers.isNotEmpty) ...[
          Row(
            children: [
              const Icon(Icons.favorite_border, size: 18, color: AppTheme.primary),
              const SizedBox(width: 8),
              Text('Cheers (${_cheers.length})', style: AppTheme.display(18)),
            ],
          ),
          const SizedBox(height: 12),
          ..._cheers.map((c) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: _OwnerCheerCard(
                  c: c,
                  onDelete: () => _deleteCheer(c),
                  onReport: () => _flagCheer(c),
                ),
              )),
          const SizedBox(height: 32),
        ],
      ],
    );
  }

  Widget _buildManageTab() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text('Analytics', style: AppTheme.display(20)),
        const SizedBox(height: 12),
        _AnalyticsPanel(views: _viewsCount, shares: _shareCount),
        const SizedBox(height: 32),
        
        Text('Share Event', style: AppTheme.display(20)),
        const SizedBox(height: 12),
        _ShareSection(url: _shareUrl, onShareLink: _share),
        const SizedBox(height: 32),

        Text('Settings & Privacy', style: AppTheme.display(20)),
        const SizedBox(height: 12),
        SettingsPanel(wishlist: _currentWishlist, onRefresh: _refresh, onWishlistUpdated: (w) { if (mounted) setState(() { _currentWishlist = w; }); }, api: _api, onSnack: _snack),
        const SizedBox(height: 32),

        Text('Co-Hosts', style: AppTheme.display(20)),
        const SizedBox(height: 12),
        _CoHostsPanel(wishlistId: _currentWishlist.id, cohosts: _cohosts, onRefresh: _refresh, api: _api, onSnack: _snack),
        const SizedBox(height: 32),

        _DeleteWishlistButton(
          onDelete: () async {
            final confirm = await showDialog<bool>(
              context: context,
              builder: (ctx) => AlertDialog(
                title: const Text('Delete wishlist?'),
                content: const Text('This action cannot be undone.'),
                actions: [
                  TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
                  TextButton(onPressed: () => Navigator.pop(ctx, true), style: TextButton.styleFrom(foregroundColor: Colors.red), child: const Text('Delete')),
                ],
              ),
            );
            if (confirm != true) return;
            try {
              await _api.delete('/wishlists/${_currentWishlist.id}');
              if (mounted) Navigator.pop(context, true);
            } catch (e) {
              _snack('Failed', isError: true);
            }
          }
        ),
        const SizedBox(height: 48),
      ],
    );
  }

  Widget _buildStatCard(String label, String value) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.line),
      ),
      child: Column(
        children: [
          Text(value, style: AppTheme.display(20)),
          Text(label, style: const TextStyle(fontSize: 12, color: Colors.grey)),
        ],
      ),
    );
  }

  // Mark a gift received (+ optional thank-you) ΓåÆ PUT /commitments/:id.
  Future<void> _markReceived(OwnerCommitment c) async {
    final controller = TextEditingController();
    final send = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.cream,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (sheetCtx) => Padding(
        padding: EdgeInsets.fromLTRB(20, 16, 20, MediaQuery.of(sheetCtx).viewInsets.bottom + 20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(height: 4, width: 40, decoration: BoxDecoration(color: AppTheme.ink.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(2))),
            ),
            const SizedBox(height: 16),
            Text('Mark "${c.itemName}" received', style: AppTheme.display(20)),
            const SizedBox(height: 4),
            Text('We\'ll send ${c.gifterLabel} a thank-you note.',
                style: GoogleFonts.inter(fontSize: 13, color: AppTheme.ink.withValues(alpha: 0.6))),
            const SizedBox(height: 16),
            TextField(
              controller: controller,
              maxLines: 3,
              maxLength: 500,
              decoration: const InputDecoration(
                labelText: 'Your thank-you (optional)',
                hintText: "Thank you so much ΓÇö it means the world!",
                alignLabelWithHint: true,
              ),
            ),
            const SizedBox(height: 8),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: () => Navigator.of(sheetCtx).pop(true),
                style: ElevatedButton.styleFrom(minimumSize: const Size(0, 52)),
                icon: const Icon(Icons.favorite, size: 18),
                label: const Text('Mark received & send thank-you'),
              ),
            ),
          ],
        ),
      ),
    );

    if (send != true) return;
    final msg = controller.text.trim().isEmpty
        ? 'Thank you so much for ${c.itemName}. It means the world!'
        : controller.text.trim();
    final nowIso = DateTime.now().toIso8601String();
    try {
      await _api.put('/commitments/${c.id}', body: {
        'received_at': nowIso,
        'thank_you_message': msg,
        'thank_you_sent_at': nowIso,
      });
      _snack('Marked received ΓÇö thank-you sent to ${c.gifterLabel}.');
      _load();
    } on ApiException catch (e) {
      _snack(e.message, isError: true);
    } catch (_) {
      _snack('Could not mark this received. Please try again.', isError: true);
    }
  }
}

Future<void> _openExternalUrl(String? rawUrl) async {
  if (rawUrl == null || rawUrl.trim().isEmpty) return;
  String urlStr = rawUrl.trim();
  if (!urlStr.startsWith('http://') && !urlStr.startsWith('https://')) {
    urlStr = 'https://$urlStr';
  }
  final uri = Uri.tryParse(urlStr);
  if (uri == null) return;
  try {
    await launchUrl(
      uri,
      mode: LaunchMode.externalApplication,
      webOnlyWindowName: '_blank',
    );
  } catch (_) {
    try {
      await launchUrl(
        uri,
        mode: LaunchMode.platformDefault,
        webOnlyWindowName: '_blank',
      );
    } catch (_) {}
  }
}

/// The past-event wrap-up prompt (mark complete / claim credit / done).
class _WrapUpCard extends StatelessWidget {
  final IconData icon;
  final Color tone;
  final String title;
  final String subtitle;
  final String? actionLabel;
  final VoidCallback? onAction;
  const _WrapUpCard({
    required this.icon,
    required this.tone,
    required this.title,
    required this.subtitle,
    this.actionLabel,
    this.onAction,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: tone.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: tone.withValues(alpha: 0.3)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                height: 40, width: 40,
                decoration: BoxDecoration(color: tone.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(12)),
                child: Icon(icon, size: 20, color: tone),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: AppTheme.display(17)),
                    const SizedBox(height: 2),
                    Text(subtitle, style: GoogleFonts.inter(fontSize: 12.5, height: 1.35, color: AppTheme.ink.withValues(alpha: 0.65))),
                  ],
                ),
              ),
            ],
          ),
          if (actionLabel != null && onAction != null) ...[
            const SizedBox(height: 12),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: onAction,
                style: ElevatedButton.styleFrom(backgroundColor: tone, foregroundColor: Colors.white, minimumSize: const Size(0, 46)),
                child: Text(actionLabel!),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

/// A cheer displayed to the owner with delete and report actions.
class _OwnerCheerCard extends StatelessWidget {
  final Cheer c;
  final VoidCallback onDelete;
  final VoidCallback onReport;
  const _OwnerCheerCard({required this.c, required this.onDelete, required this.onReport});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Text('"${c.message}"',
                    style: GoogleFonts.cormorantGaramond(fontSize: 17, fontStyle: FontStyle.italic, height: 1.3, color: AppTheme.ink)),
              ),
              const SizedBox(width: 8),
              PopupMenuButton<String>(
                icon: const Icon(Icons.more_vert, size: 18, color: AppTheme.ink),
                padding: EdgeInsets.zero,
                onSelected: (val) {
                  if (val == 'delete') onDelete();
                  if (val == 'report') onReport();
                },
                itemBuilder: (ctx) => [
                  PopupMenuItem(
                    value: 'report',
                    child: Row(
                      children: [
                        const Icon(Icons.flag_outlined, size: 18),
                        const SizedBox(width: 8),
                        Text('Report', style: GoogleFonts.inter(fontSize: 14)),
                      ],
                    ),
                  ),
                  PopupMenuItem(
                    value: 'delete',
                    child: Row(
                      children: [
                        const Icon(Icons.delete_outline, size: 18, color: Color(0xFFB3261E)),
                        const SizedBox(width: 8),
                        Text('Delete', style: GoogleFonts.inter(fontSize: 14, color: const Color(0xFFB3261E))),
                      ],
                    ),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 2),
          Text('ΓÇö ${c.name}', style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.w600, color: AppTheme.ink.withValues(alpha: 0.6))),
        ],
      ),
    );
  }
}

/// A committed gift awaiting the owner's confirmation.
class _PendingGiftCard extends StatelessWidget {
  final OwnerCommitment c;
  final VoidCallback onMarkReceived;
  const _PendingGiftCard({required this.c, required this.onMarkReceived});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppTheme.accent.withValues(alpha: 0.07),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.accent.withValues(alpha: 0.3)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(10),
                child: SizedBox(
                  height: 44, width: 44,
                  child: c.itemImage != null && c.itemImage!.isNotEmpty
                      ? Image.network(c.itemImage!, fit: BoxFit.cover,
                          errorBuilder: (_, _, _) => Container(color: AppTheme.cream, child: const Icon(Icons.card_giftcard, color: AppTheme.primary, size: 20)))
                      : Container(color: AppTheme.cream, child: const Icon(Icons.card_giftcard, color: AppTheme.primary, size: 20)),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(c.itemName, maxLines: 1, overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
                    const SizedBox(height: 2),
                    Text('From ${c.gifterLabel}${c.pledgeAmount != null ? ' · ₹${c.pledgeAmount!.toStringAsFixed(0)}' : ''}',
                        style: TextStyle(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.6))),
                  ],
                ),
              ),
            ],
          ),
          if (c.giftMessage != null && c.giftMessage!.trim().isNotEmpty) ...[
            const SizedBox(height: 8),
            Text('"${c.giftMessage!.trim()}"',
                maxLines: 2, overflow: TextOverflow.ellipsis,
                style: TextStyle(fontSize: 12, fontStyle: FontStyle.italic, color: AppTheme.ink.withValues(alpha: 0.6))),
          ],
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              onPressed: onMarkReceived,
              style: ElevatedButton.styleFrom(minimumSize: const Size(0, 44)),
              icon: const Icon(Icons.check_rounded, size: 18),
              label: const Text('Mark received & send thank-you'),
            ),
          ),
        ],
      ),
    );
  }
}

/// A gift already confirmed ΓÇö compact row.
class _ReceivedGiftChip extends StatelessWidget {
  final OwnerCommitment c;
  const _ReceivedGiftChip({required this.c});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppTheme.line),
      ),
      child: Row(
        children: [
          const Icon(Icons.check_circle_rounded, size: 18, color: Color(0xFF2E7D32)),
          const SizedBox(width: 10),
          Expanded(
            child: Text('${c.itemName} · ${c.gifterLabel}',
                maxLines: 1, overflow: TextOverflow.ellipsis,
                style: GoogleFonts.inter(fontSize: 13, color: AppTheme.ink.withValues(alpha: 0.75))),
          ),
        ],
      ),
    );
  }
}



class _ItemCard extends StatelessWidget {
  final WishItem item;
  final VoidCallback onTap;
  final VoidCallback onEdit;
  final VoidCallback onDelete;
  const _ItemCard({
    required this.item,
    required this.onTap,
    required this.onEdit,
    required this.onDelete,
  });

  @override
  Widget build(BuildContext context) {
    final priorityLabel = _getPriorityLabel(item.priority);
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: onTap,
        child: Container(
          width: double.infinity,
          height: double.infinity,
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: AppTheme.line),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.03),
                blurRadius: 8,
                offset: const Offset(0, 3),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // ── Top Image Hero with Badge ──
              Expanded(
                child: Stack(
                  children: [
                    Positioned.fill(
                      child: item.imageUrl != null && item.imageUrl!.isNotEmpty
                          ? Image.network(item.imageUrl!, fit: BoxFit.cover,
                              errorBuilder: (_, _, _) => _placeholder())
                          : _placeholder(),
                    ),
                    if (priorityLabel.isNotEmpty)
                      Positioned(
                        top: 8,
                        left: 8,
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(
                            color: const Color(0xFFF7F4EF),
                            borderRadius: BorderRadius.circular(20),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withValues(alpha: 0.08),
                                blurRadius: 4,
                                offset: const Offset(0, 2),
                              ),
                            ],
                          ),
                          child: Text(
                            priorityLabel,
                            style: GoogleFonts.inter(
                              fontSize: 10,
                              fontWeight: FontWeight.w600,
                              color: const Color(0xFF5E4B3C),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              // ── Middle Content ──
              Padding(
                padding: const EdgeInsets.fromLTRB(12, 10, 12, 8),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item.name,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: AppTheme.display(14),
                    ),
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        if (item.cost != null)
                          Text(
                            '₹${item.cost!.toStringAsFixed(0)}',
                            style: GoogleFonts.inter(
                              fontSize: 14,
                              fontWeight: FontWeight.w700,
                              color: AppTheme.ink,
                            ),
                          ),
                        const Spacer(),
                        if (item.isGroupGift && item.groupTarget != null && item.groupTarget! > 0)
                          _badgeChip('${((item.groupPledged / item.groupTarget!) * 100).clamp(0, 100).toStringAsFixed(0)}%',
                              const Color(0xFFE6E1D8), const Color(0xFF5E4B3C))
                        else
                          _statusChip(item.status),
                      ],
                    ),
                  ],
                ),
              ),
              const Spacer(),
              // ── Bottom Action Row ──
              Divider(color: AppTheme.line.withValues(alpha: 0.6), height: 1),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                child: Row(
                  children: [
                    if (item.externalLink != null && item.externalLink!.isNotEmpty)
                      InkWell(
                        onTap: () => _openExternalUrl(item.externalLink!),
                        borderRadius: BorderRadius.circular(6),
                        child: const Padding(
                          padding: EdgeInsets.symmetric(horizontal: 6, vertical: 4),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text('Link', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 11, color: Color(0xFF902D23))),
                              SizedBox(width: 2),
                              Icon(Icons.open_in_new_rounded, size: 12, color: Color(0xFF902D23)),
                            ],
                          ),
                        ),
                      )
                    else
                      const Spacer(),
                    if (item.externalLink != null && item.externalLink!.isNotEmpty)
                      const Spacer(),
                    InkWell(
                      onTap: onEdit,
                      borderRadius: BorderRadius.circular(20),
                      child: Padding(
                        padding: const EdgeInsets.all(6),
                        child: Icon(Icons.edit_outlined, size: 18, color: AppTheme.ink.withValues(alpha: 0.7)),
                      ),
                    ),
                    const SizedBox(width: 4),
                    InkWell(
                      onTap: onDelete,
                      borderRadius: BorderRadius.circular(20),
                      child: Padding(
                        padding: const EdgeInsets.all(6),
                        child: Icon(Icons.delete_outline, size: 18, color: const Color(0xFF902D23).withValues(alpha: 0.8)),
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

  String _getPriorityLabel(String p) {
    switch (p) {
      case 'most_wanted':
        return 'Most Wanted';
      case 'would_love':
        return 'Would Love';
      case 'nice_to_have':
        return 'Nice to Have';
      default:
        return '';
    }
  }

  Widget _placeholder() => Container(
        color: AppTheme.cream,
        child: const Center(
          child: Icon(Icons.card_giftcard, size: 36, color: AppTheme.primary),
        ),
      );

  Widget _badgeChip(String label, Color bg, Color fg) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(20)),
      child: Text(label, style: GoogleFonts.inter(fontSize: 10, color: fg, fontWeight: FontWeight.w600)),
    );
  }

  Widget _statusChip(String status) {
    final map = {
      'open': ('Available', Colors.blueGrey),
      'partial': ('Partly', Colors.orange),
      'committed': ('Committed', AppTheme.primary),
      'received': ('Received', Colors.green),
      'not_received': ('Not rcvd', Colors.red),
    };
    final (label, color) = map[status] ?? ('ΓÇö', Colors.grey);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(color: color.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(20)),
      child: Text(label, style: GoogleFonts.inter(fontSize: 10, color: color, fontWeight: FontWeight.w600)),
    );
  }
}

// ΓöÇΓöÇ Web-Parity Management Panels ΓöÇΓöÇ

class _ShareSection extends StatelessWidget {
  final String url;
  final VoidCallback onShareLink;
  const _ShareSection({required this.url, required this.onShareLink});

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            const Icon(Icons.share, size: 20, color: AppTheme.primary),
            const SizedBox(width: 8),
            Text('Share your wishlist', style: AppTheme.display(18)),
          ],
        ),
        const SizedBox(height: 4),
        Text(
          'Copy the link, share it anywhere, or download a QR code to print.',
          style: GoogleFonts.inter(fontSize: 13, color: AppTheme.ink.withValues(alpha: 0.6)),
        ),
        const SizedBox(height: 16),
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: AppTheme.line),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Share link', style: AppTheme.display(14)),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                      decoration: BoxDecoration(
                        color: AppTheme.cream,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(
                        url.replaceFirst('https://', ''),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.inter(fontSize: 13, color: AppTheme.ink.withValues(alpha: 0.8)),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  InkWell(
                    onTap: () async {
                      await Clipboard.setData(ClipboardData(text: url));
                      if (context.mounted) showAppToast(context, 'Link copied!');
                    },
                    borderRadius: BorderRadius.circular(8),
                    child: Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: AppTheme.accent,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: const Icon(Icons.copy, size: 18, color: Colors.white),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              ElevatedButton.icon(
                onPressed: onShareLink,
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppTheme.ink,
                  foregroundColor: Colors.white,
                  minimumSize: const Size(double.infinity, 44),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                ),
                icon: const Icon(Icons.ios_share, size: 16),
                label: const Text('Share Link'),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: AppTheme.line),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              Align(alignment: Alignment.centerLeft, child: Text('QR code', style: AppTheme.display(14))),
              const SizedBox(height: 16),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppTheme.line),
                ),
                child: QrImageView(
                  data: url,
                  version: QrVersions.auto,
                  size: 150.0,
                  backgroundColor: Colors.white,
                ),
              ),
              const SizedBox(height: 16),
              ElevatedButton.icon(
                onPressed: onShareLink,
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppTheme.primary.withValues(alpha: 0.1),
                  foregroundColor: AppTheme.primary,
                  minimumSize: const Size(double.infinity, 44),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                  elevation: 0,
                ),
                icon: const Icon(Icons.share, size: 16),
                label: const Text('Share QR Image'),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _CoHostsPanel extends StatefulWidget {
  final String wishlistId;
  final List<Map<String, dynamic>> cohosts;
  final VoidCallback onRefresh;
  final ApiClient api;
  final void Function(String, {bool isError}) onSnack;

  const _CoHostsPanel({
    required this.wishlistId,
    required this.cohosts,
    required this.onRefresh,
    required this.api,
    required this.onSnack,
  });

  @override
  State<_CoHostsPanel> createState() => _CoHostsPanelState();
}

class _CoHostsPanelState extends State<_CoHostsPanel> {
  final _emailCtrl = TextEditingController();
  bool _isLoading = false;

  Future<void> _invite() async {
    final email = _emailCtrl.text.trim();
    if (email.isEmpty) return;
    setState(() => _isLoading = true);
    try {
      await widget.api.post('/cohosts', body: {
        'wishlist_id': widget.wishlistId,
        'collaborator_email': email,
      });
      _emailCtrl.clear();
      widget.onSnack('Co-host invited successfully!');
      widget.onRefresh();
    } catch (e) {
      widget.onSnack('Failed to invite co-host', isError: true);
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _remove(String id) async {
    try {
      await widget.api.delete('/cohosts/$id');
      widget.onSnack('Co-host removed');
      widget.onRefresh();
    } catch (e) {
      widget.onSnack('Failed to remove co-host', isError: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.cream,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              const Icon(Icons.people_alt_outlined, size: 20, color: AppTheme.primary),
              const SizedBox(width: 8),
              Text('Co-Hosts', style: AppTheme.display(16)),
            ],
          ),
          const SizedBox(height: 8),
          Text('Co-hosts can add and edit items on this wishlist.', style: TextStyle(fontSize: 13, color: AppTheme.ink.withValues(alpha: 0.6))),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _emailCtrl,
                  decoration: InputDecoration(
                    hintText: 'Enter email address...',
                    isDense: true,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                  ),
                  keyboardType: TextInputType.emailAddress,
                ),
              ),
              const SizedBox(width: 8),
              ElevatedButton(
                onPressed: _isLoading ? null : _invite,
                child: _isLoading ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2)) : const Text('Invite'),
              ),
            ],
          ),
          if (widget.cohosts.isNotEmpty) ...[
            const SizedBox(height: 16),
            const Divider(),
            ...widget.cohosts.map((ch) {
              final email = ch['collaborator_email'] ?? ch['email'] ?? 'Unknown';
              return ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const CircleAvatar(backgroundColor: AppTheme.primary, child: Icon(Icons.person, color: Colors.white, size: 16)),
                title: Text(email, style: const TextStyle(fontSize: 14)),
                trailing: IconButton(
                  icon: const Icon(Icons.close, size: 18),
                  onPressed: () => _remove(ch['id'].toString()),
                ),
              );
            }),
          ],
        ],
      ),
    );
  }
}

class _AnalyticsPanel extends StatelessWidget {
  final int views;
  final int shares;
  const _AnalyticsPanel({required this.views, required this.shares});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.cream,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              const Icon(Icons.insights, size: 20, color: AppTheme.primary),
              const SizedBox(width: 8),
              Text('Analytics', style: AppTheme.display(16)),
            ],
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(child: _metricCard('Views', views.toString(), Icons.visibility_outlined)),
              const SizedBox(width: 12),
              Expanded(child: _metricCard('Shares', shares.toString(), Icons.ios_share)),
            ],
          ),
        ],
      ),
    );
  }

  Widget _metricCard(String label, String value, IconData icon) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppTheme.line),
      ),
      child: Column(
        children: [
          Icon(icon, color: AppTheme.ink.withValues(alpha: 0.6)),
          const SizedBox(height: 8),
          Text(value, style: AppTheme.display(24)),
          Text(label, style: TextStyle(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.6))),
        ],
      ),
    );
  }
}

class _DeleteWishlistButton extends StatelessWidget {
  final VoidCallback onDelete;
  const _DeleteWishlistButton({required this.onDelete});

  @override
  Widget build(BuildContext context) {
    return TextButton.icon(
      onPressed: onDelete,
      style: TextButton.styleFrom(
        foregroundColor: Colors.red,
        padding: const EdgeInsets.all(16),
      ),
      icon: const Icon(Icons.delete_forever),
      label: const Text('Delete Entire Wishlist'),
    );
  }
}


