import 'dart:convert';
import 'dart:math';
import 'package:http/http.dart' as http;
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../providers/auth_provider.dart';
import '../config/app_config.dart';
import '../services/api_client.dart';
import '../models/wish_item.dart';
import '../models/cheer.dart';
import '../theme/app_theme.dart';
import '../widgets/app_widgets.dart';
import '../widgets/skeleton.dart';
import 'commit_screen.dart';

class PublicWishlistScreen extends StatefulWidget {
  final String slug;
  const PublicWishlistScreen({super.key, required this.slug});

  @override
  State<PublicWishlistScreen> createState() => _PublicWishlistScreenState();
}

class _PublicWishlistScreenState extends State<PublicWishlistScreen> {
  final _api = ApiClient.instance;
  Map<String, dynamic>? _wl;
  List<WishItem> _items = [];
  List<Cheer> _cheers = [];
  bool _loading = true;
  String? _error;
  http.Client? _sseClient;

  @override
  void initState() {
    super.initState();
    _load();
    _connectTopicStream();
  }

  void _connectTopicStream() async {
    final base = AppConfig.baseUrl;
    final url = '$base/notifications/stream/topic/wishlist_${widget.slug}';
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

  Future<void> _load({bool background = false}) async {
    if (mounted && !background) setState(() { _loading = true; _error = null; });
    try {
      final data = await _api.get('/wishlists/slug/${widget.slug}');
      if (!mounted) return;
      final map = Map<String, dynamic>.from(data as Map);
      final wl = Map<String, dynamic>.from(map['wishlist'] as Map);
      // Approved cheers for this wishlist (best-effort — don't fail the page).
      List<Cheer> cheers = [];
      try {
        final cData = await _api.get('/cheers/${wl['id']}');
        cheers = (cData as List? ?? []).map((e) => Cheer.fromJson(Map<String, dynamic>.from(e))).toList();
      } catch (_) {}
      if (!mounted) return;
      setState(() {
        _wl = wl;
        _items = (map['items'] as List? ?? []).map((e) => WishItem.fromJson(Map<String, dynamic>.from(e))).toList();
        _cheers = cheers;
        _loading = false;
      });
    } catch (e) {
      if (mounted && !background) setState(() { _error = '$e'; _loading = false; });
    }
  }

  Future<void> _leaveCheer() async {
    final user = context.read<AuthProvider>().user;
    final nameCtrl = TextEditingController(text: user?.name ?? '');
    final msgCtrl = TextEditingController();
    final formKey = GlobalKey<FormState>();
    final send = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.cream,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (ctx) => Padding(
        padding: EdgeInsets.fromLTRB(20, 16, 20, MediaQuery.of(ctx).viewInsets.bottom + 20),
        child: Form(
          key: formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(child: Container(height: 4, width: 40, decoration: BoxDecoration(color: AppTheme.ink.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(2)))),
              const SizedBox(height: 16),
              Text('Leave a cheer', style: AppTheme.display(20)),
              const SizedBox(height: 12),
              TextFormField(
                controller: nameCtrl,
                textCapitalization: TextCapitalization.words,
                maxLength: 60,
                decoration: const InputDecoration(labelText: 'Your name'),
                validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter your name' : null,
              ),
              TextFormField(
                controller: msgCtrl,
                maxLines: 3,
                maxLength: 280,
                decoration: const InputDecoration(labelText: 'Your message', hintText: 'Wishing you the best!', alignLabelWithHint: true),
                validator: (v) => (v == null || v.trim().isEmpty) ? 'Write a short message' : null,
              ),
              const SizedBox(height: 8),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  onPressed: () { if (formKey.currentState!.validate()) Navigator.of(ctx).pop(true); },
                  style: ElevatedButton.styleFrom(minimumSize: const Size(0, 50)),
                  icon: const Icon(Icons.favorite, size: 17),
                  label: const Text('Send cheer'),
                ),
              ),
            ],
          ),
        ),
      ),
    );
    if (send != true) return;
    try {
      await _api.post('/cheers', body: {
        'wishlist_id': _wl!['id'].toString(),
        'guest_name': nameCtrl.text.trim(),
        'message': msgCtrl.text.trim(),
      });
      if (mounted) {
        showAppToast(context, 'Cheer posted!');
        _load();
      }
    } on ApiException catch (e) {
      if (mounted) showAppToast(context, e.message, isError: true);
    } catch (_) {
      if (mounted) showAppToast(context, 'Could not send your cheer. Please try again.', isError: true);
    }
  }

  String? _s(String k) {
    final v = _wl?[k];
    if (v == null) return null;
    final s = v.toString().trim();
    return s.isEmpty ? null : s;
  }

  bool get _isClosed {
    final status = _s('status');
    if (status == 'closed' || status == 'unpublished') return true;
    final close = _s('closing_date');
    final d = close == null ? null : DateTime.tryParse(close);
    return d != null && d.isBefore(DateTime.now());
  }

  Future<void> _gift(WishItem item) async {
    final done = await Navigator.of(context).push<bool>(
      MaterialPageRoute(builder: (_) => CommitScreen(
        wishlistId: _wl!['id'].toString(),
        item: item,
        eventTitle: _s('event_name') ?? _s('event_type') ?? 'this wishlist',
      )),
    );
    if (done == true) _load(background: true);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(_s('event_name') ?? 'Wishlist')),
      body: RefreshIndicator(
        onRefresh: _load,
        child: _loading
            ? const SkeletonList(hero: true, cards: 4)
            : _error != null
                ? ErrorState(message: _error, onRetry: _load)
                : _body(),
      ),
    );
  }

  Widget _body() {
    final occasion = _s('event_name') ?? _s('event_type') ?? 'Wishlist';
    final owner = _s('owner_name');
    final message = _s('wishmaker_message');
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
      children: [
        // Header
        BrandPanel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    height: 48, width: 48,
                    clipBehavior: Clip.antiAlias,
                    decoration: BoxDecoration(color: AppTheme.cream.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(14)),
                    child: (_s('owner_photo_url') != null)
                        ? Image.network(_s('owner_photo_url')!, fit: BoxFit.cover, errorBuilder: (_, _, _) => Icon(occasionIconFor(_s('event_type') ?? ''), color: AppTheme.cream))
                        : Icon(occasionIconFor(_s('event_type') ?? ''), color: AppTheme.cream),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (owner != null)
                          Text("${owner.toUpperCase()}'S WISHLIST",
                              style: GoogleFonts.inter(fontSize: 10, letterSpacing: 1.5, fontWeight: FontWeight.w600, color: AppTheme.cream.withValues(alpha: 0.6))),
                        Text(occasion, style: AppTheme.display(20, color: AppTheme.cream), maxLines: 2, overflow: TextOverflow.ellipsis),
                      ],
                    ),
                  ),
                ],
              ),
              if (message != null) ...[
                const SizedBox(height: 12),
                Text('"$message"',
                    style: GoogleFonts.cormorantGaramond(fontSize: 16, fontStyle: FontStyle.italic, color: AppTheme.cream.withValues(alpha: 0.85), height: 1.3)),
              ],
            ],
          ),
        ),
        const SizedBox(height: 16),

        if (_isClosed)
          Container(
            margin: const EdgeInsets.only(bottom: 16),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: AppTheme.ink.withValues(alpha: 0.05),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: AppTheme.line),
            ),
            child: Row(
              children: [
                Icon(Icons.lock_clock, size: 18, color: AppTheme.ink.withValues(alpha: 0.5)),
                const SizedBox(width: 10),
                Expanded(child: Text('This wishlist is closed and no longer accepting gifts.',
                    style: GoogleFonts.inter(fontSize: 13, color: AppTheme.ink.withValues(alpha: 0.7)))),
              ],
            ),
          ),

        Text('Pick a gift', style: AppTheme.display(18)),
        const SizedBox(height: 12),
        if (_items.isEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 40),
            child: Center(child: Text('No items on this wishlist yet.', style: TextStyle(color: AppTheme.ink.withValues(alpha: 0.6)))),
          )
        else
          LayoutBuilder(
            builder: (ctx, constraints) {
              final itemWidth = (constraints.maxWidth - 12) / 2;
              final rows = <Widget>[];
              for (int i = 0; i < _items.length; i += 2) {
                final left = _items[i];
                final right = i + 1 < _items.length ? _items[i + 1] : null;
                rows.add(
                  Padding(
                    padding: const EdgeInsets.only(bottom: 14),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        SizedBox(
                          width: itemWidth,
                          height: 285,
                          child: _PublicItemCard(item: left, closed: _isClosed, onGift: () => _gift(left)),
                        ),
                        const SizedBox(width: 12),
                        if (right != null)
                          SizedBox(
                            width: itemWidth,
                            height: 285,
                            child: _PublicItemCard(item: right, closed: _isClosed, onGift: () => _gift(right)),
                          )
                        else
                          SizedBox(width: itemWidth),
                      ],
                    ),
                  ),
                );
              }
              return Column(children: rows);
            },
          ),

        // ── Cheers ──
        const SizedBox(height: 24),
        Row(
          children: [
            Text('Cheers', style: AppTheme.display(18)),
            const Spacer(),
            TextButton.icon(
              onPressed: _leaveCheer,
              style: TextButton.styleFrom(foregroundColor: AppTheme.primary),
              icon: const Icon(Icons.favorite_border, size: 16),
              label: const Text('Leave a cheer', style: TextStyle(fontWeight: FontWeight.w600)),
            ),
          ],
        ),
        const SizedBox(height: 4),
        if (_cheers.isEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 14),
            child: Text('No cheers yet — be the first to leave a message.',
                style: TextStyle(fontSize: 13, color: AppTheme.ink.withValues(alpha: 0.55))),
          )
        else
          ..._cheers.map((c) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: _CheerCard(cheer: c),
              )),
      ],
    );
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

class _PublicItemCard extends StatelessWidget {
  final WishItem item;
  final bool closed;
  final VoidCallback onGift;
  const _PublicItemCard({required this.item, required this.closed, required this.onGift});

  @override
  Widget build(BuildContext context) {
    final canGift = !closed && item.isGiftable;
    final priorityLabel = _getPriorityLabel(item.priority);
    return Container(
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
          // ── Top Hero Image ──
          Stack(
            children: [
              SizedBox(
                height: 135,
                width: double.infinity,
                child: item.imageUrl != null && item.imageUrl!.isNotEmpty
                    ? Image.network(item.imageUrl!, fit: BoxFit.cover, errorBuilder: (_, _, _) => _ph())
                    : _ph(),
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
          // ── Middle Info ──
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 10, 12, 8),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(item.name, maxLines: 2, overflow: TextOverflow.ellipsis,
                    style: AppTheme.display(14)),
                const SizedBox(height: 6),
                Row(
                  children: [
                    if (item.cost != null)
                      Text('₹${item.cost!.toStringAsFixed(0)}',
                          style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w700, color: AppTheme.ink)),
                    const Spacer(),
                    if (item.isGroupGift && item.groupTarget != null)
                      Text('${((item.groupPledged / item.groupTarget!) * 100).clamp(0, 100).toStringAsFixed(0)}%',
                          style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: AppTheme.ink.withValues(alpha: 0.6)))
                  ],
                ),
                if (item.isGroupGift && item.groupTarget != null) ...[
                  const SizedBox(height: 6),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(4),
                    child: LinearProgressIndicator(
                      value: item.groupTarget! > 0 ? (item.groupPledged / item.groupTarget!).clamp(0, 1) : 0,
                      minHeight: 4,
                      backgroundColor: AppTheme.primary.withValues(alpha: 0.1),
                      color: AppTheme.accent,
                    ),
                  ),
                ],
              ],
            ),
          ),
          const Spacer(),
          // ── Bottom Action ──
          Divider(color: AppTheme.line.withValues(alpha: 0.6), height: 1),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            child: Row(
              children: [
                if (item.externalLink != null && item.externalLink!.isNotEmpty)
                  InkWell(
                    onTap: () => _openExternalUrl(item.externalLink!),
                    borderRadius: BorderRadius.circular(20),
                    child: const Padding(
                      padding: EdgeInsets.all(6),
                      child: Icon(Icons.open_in_new_rounded, size: 16, color: Color(0xFF902D23)),
                    ),
                  ),
                const Spacer(),
                if (canGift)
                  ElevatedButton(
                    onPressed: onGift,
                    style: ElevatedButton.styleFrom(
                      minimumSize: const Size(80, 30),
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                      textStyle: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w600),
                    ),
                    child: Text(item.isGroupGift ? 'Chip in' : 'Gift this'),
                  )
                else
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(color: AppTheme.cream, borderRadius: BorderRadius.circular(12)),
                    child: Text(
                      item.alreadyOwned ? 'Owned' : (item.status == 'received' ? 'Received' : 'Gifted'),
                      style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.w600, color: AppTheme.ink.withValues(alpha: 0.6)),
                    ),
                  ),
              ],
            ),
          ),
        ],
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

  Widget _ph() => Container(color: AppTheme.cream, child: const Center(child: Icon(Icons.card_giftcard, color: AppTheme.primary, size: 36)));
}

class _CheerCard extends StatelessWidget {
  final Cheer cheer;
  const _CheerCard({required this.cheer});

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
          Text('"${cheer.message}"',
              style: GoogleFonts.cormorantGaramond(fontSize: 17, fontStyle: FontStyle.italic, height: 1.3, color: AppTheme.ink)),
          const SizedBox(height: 8),
          Text('— ${cheer.name}',
              style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.w600, color: AppTheme.primary)),
        ],
      ),
    );
  }
}
