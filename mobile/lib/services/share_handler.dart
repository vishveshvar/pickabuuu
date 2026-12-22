import 'dart:async';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:flutter/foundation.dart';
import 'package:receive_sharing_intent/receive_sharing_intent.dart';
import '../main.dart';
import '../models/wishlist.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';
import '../widgets/app_widgets.dart';
import '../screens/create_wishlist_screen.dart';

class ShareHandler {
  static final ShareHandler instance = ShareHandler._internal();
  ShareHandler._internal();

  StreamSubscription? _intentDataStreamSubscription;
  String? pendingSharedLink;

  void init() {
    if (kIsWeb || (defaultTargetPlatform != TargetPlatform.android && defaultTargetPlatform != TargetPlatform.iOS)) return;

    _intentDataStreamSubscription = ReceiveSharingIntent.instance.getMediaStream().listen((List<SharedMediaFile> value) {
      _handleSharedMedia(value);
    }, onError: (err) {
      debugPrint("getMediaStream error: $err");
    });

    ReceiveSharingIntent.instance.getInitialMedia().then((List<SharedMediaFile> value) {
      _handleSharedMedia(value);
    });
  }

  void _handleSharedMedia(List<SharedMediaFile> value) {
    if (value.isEmpty) return;
    
    final file = value.first;
    String? linkToShare;

    if (file.type == SharedMediaType.url || file.type == SharedMediaType.text) {
      final rawText = file.path;
      // Extract the exact http/https URL from raw text (e.g. Flipkart share string)
      final urlRegExp = RegExp(r'https?://[^\s]+');
      final match = urlRegExp.firstMatch(rawText);
      linkToShare = match != null ? match.group(0) : rawText;
    }

    if (linkToShare != null && linkToShare.isNotEmpty) {
      pendingSharedLink = linkToShare;
      _attemptToHandlePendingShare();
    }
  }

  void _attemptToHandlePendingShare() {
    if (pendingSharedLink == null) return;
    final nav = navigatorKey.currentState;
    if (nav == null) return;

    final link = pendingSharedLink!;
    pendingSharedLink = null;

    showModalBottomSheet(
      context: nav.context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => _SelectWishlistForShareSheet(sharedLink: link),
    );
  }

  void dispose() {
    _intentDataStreamSubscription?.cancel();
  }
}

class _SelectWishlistForShareSheet extends StatefulWidget {
  final String sharedLink;
  const _SelectWishlistForShareSheet({required this.sharedLink});

  @override
  State<_SelectWishlistForShareSheet> createState() => _SelectWishlistForShareSheetState();
}

class _SelectWishlistForShareSheetState extends State<_SelectWishlistForShareSheet> {
  List<Wishlist> _wishlists = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadWishlists();
  }

  Future<void> _loadWishlists() async {
    try {
      final res = await ApiClient.instance.get('/wishlists');
      if (!mounted) return;
      if (res is List) {
        setState(() {
          _wishlists = res.map((e) => Wishlist.fromJson(Map<String, dynamic>.from(e))).toList();
          _loading = false;
        });
      } else {
        setState(() {
          _error = 'Could not load wishlists';
          _loading = false;
        });
      }
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = 'Please sign in to add shared items to your wishlist';
        _loading = false;
      });
    }
  }

  Future<void> _onWishlistSelected(Wishlist wishlist) async {
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => const Center(
        child: Card(
          child: Padding(
            padding: EdgeInsets.all(24.0),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                CircularProgressIndicator(),
                SizedBox(height: 16),
                Text('Fetching product details...'),
              ],
            ),
          ),
        ),
      ),
    );

    try {
      // 1. Extract clean URL from shared text (Flipkart / Amazon often share text + url)
      final urlMatch = RegExp(r'https?://[^\s]+').firstMatch(widget.sharedLink);
      final cleanUrl = urlMatch?.group(0) ?? widget.sharedLink.trim();

      // 2. If there was text before the URL, use it as initial fallback title
      String itemTitle = 'Shared Product';
      if (urlMatch != null && urlMatch.start > 0) {
        final textBefore = widget.sharedLink.substring(0, urlMatch.start).trim();
        if (textBefore.isNotEmpty) {
          itemTitle = textBefore.replaceAll(RegExp(r'\n+'), ' ');
          if (itemTitle.length > 50) itemTitle = '${itemTitle.substring(0, 47)}...';
        }
      }

      double? itemPrice;
      String? itemImage;

      try {
        final previewRes = await ApiClient.instance.post('/link-preview', body: {
          'url': cleanUrl,
        });

        if (previewRes is Map) {
          if (previewRes['title'] != null && previewRes['title'].toString().trim().isNotEmpty) {
            itemTitle = previewRes['title'].toString().trim();
          }
          if (previewRes['price'] != null) {
            itemPrice = double.tryParse(previewRes['price'].toString());
          }
          if (previewRes['image'] != null && previewRes['image'].toString().trim().isNotEmpty) {
            itemImage = previewRes['image'].toString().trim();
          }
        }
      } catch (e) {
        debugPrint('Link preview scrape failed, falling back to URL parsing: $e');
        if (cleanUrl.contains('amazon') || cleanUrl.contains('flipkart')) {
          final uri = Uri.tryParse(cleanUrl);
          if (uri != null && uri.pathSegments.isNotEmpty) {
            final seg = uri.pathSegments.firstWhere((s) => s.length > 5, orElse: () => 'Product');
            itemTitle = seg.replaceAll('-', ' ').replaceAll('_', ' ');
            if (itemTitle.length > 40) {
              itemTitle = '${itemTitle.substring(0, 37)}...';
            }
            itemTitle = itemTitle.split(' ').map((w) => w.isNotEmpty ? '${w[0].toUpperCase()}${w.substring(1)}' : '').join(' ');
          }
        }
      }

      // Ensure title fits within backend database's 120 character limit
      if (itemTitle.length > 105) {
        itemTitle = '${itemTitle.substring(0, 102)}...';
      }

      await ApiClient.instance.post('/wish-items', body: {
        'wishlist_id': wishlist.id,
        'name': itemTitle,
        'cost': itemPrice,
        'image_url': itemImage,
        'external_link': cleanUrl,
        'priority': 'would_love',
        'quantity': 1,
      });

      if (!mounted) return;
      Navigator.pop(context); // Pop loading dialog
      Navigator.pop(context); // Pop share bottom sheet
      final nav = navigatorKey.currentState;
      if (nav != null) {
        showAppToast(nav.context, '🎉 Saved "$itemTitle" to ${wishlist.title}!');
      }
    } on ApiException catch (e) {
      if (!mounted) return;
      Navigator.pop(context); // Pop loading
      final nav = navigatorKey.currentState;
      if (nav != null) {
        showAppToast(nav.context, e.message, isError: true);
      }
    } catch (_) {
      if (!mounted) return;
      Navigator.pop(context); // Pop loading
      final nav = navigatorKey.currentState;
      if (nav != null) {
        showAppToast(nav.context, 'Could not add wish. Please try again.', isError: true);
      }
    }
  }

  void _onCreateWishlist() async {
    Navigator.pop(context);
    final nav = navigatorKey.currentState;
    if (nav != null) {
      final created = await nav.push(
        MaterialPageRoute(builder: (_) => const CreateWishlistScreen()),
      );
      if (created == true) {
        // Re-trigger share sheet
        ShareHandler.instance.pendingSharedLink = widget.sharedLink;
        ShareHandler.instance._attemptToHandlePendingShare();
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      padding: EdgeInsets.only(
        left: 24,
        right: 24,
        top: 20,
        bottom: MediaQuery.of(context).padding.bottom + 20,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Drag handle bar
          Center(
            child: Container(
              width: 40,
              height: 4,
              decoration: BoxDecoration(
                color: AppTheme.line,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          ),
          const SizedBox(height: 16),

          // Header
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: AppTheme.primary.withValues(alpha: 0.1),
                  shape: BoxShape.circle,
                ),
                child: Icon(Icons.share_rounded, color: AppTheme.primary, size: 22),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Save Link to Wishlist', style: AppTheme.display(18)),
                    const SizedBox(height: 2),
                    Text(
                      widget.sharedLink,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.6)),
                    ),
                  ],
                ),
              ),
              IconButton(
                onPressed: () => Navigator.pop(context),
                icon: const Icon(Icons.close_rounded),
              ),
            ],
          ),
          const SizedBox(height: 20),

          if (_loading)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 30),
              child: Center(child: CircularProgressIndicator()),
            )
          else if (_error != null)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 20),
              child: Column(
                children: [
                  Icon(Icons.lock_outline_rounded, size: 40, color: AppTheme.ink.withValues(alpha: 0.3)),
                  const SizedBox(height: 8),
                  Text(
                    _error!,
                    textAlign: TextAlign.center,
                    style: GoogleFonts.inter(color: AppTheme.ink.withValues(alpha: 0.7)),
                  ),
                ],
              ),
            )
          else if (_wishlists.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 20),
              child: Column(
                children: [
                  Text(
                    'No wishlists found yet!',
                    style: GoogleFonts.inter(fontWeight: FontWeight.w600, fontSize: 15),
                  ),
                  const SizedBox(height: 12),
                  ElevatedButton(
                    onPressed: _onCreateWishlist,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppTheme.primary,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    child: const Text('+ Create a Wishlist'),
                  ),
                ],
              ),
            )
          else ...[
            Text(
              'Select a wishlist for this item:',
              style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w600, color: AppTheme.ink.withValues(alpha: 0.7)),
            ),
            const SizedBox(height: 12),
            ConstrainedBox(
              constraints: BoxConstraints(
                maxHeight: MediaQuery.of(context).size.height * 0.4,
              ),
              child: ListView.separated(
                shrinkWrap: true,
                itemCount: _wishlists.length,
                separatorBuilder: (ctx, idx) => const SizedBox(height: 8),
                itemBuilder: (context, index) {
                  final w = _wishlists[index];
                  return Material(
                    color: Colors.transparent,
                    child: InkWell(
                      onTap: () => _onWishlistSelected(w),
                      borderRadius: BorderRadius.circular(16),
                      child: Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          border: Border.all(color: AppTheme.line),
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: AppTheme.accent.withValues(alpha: 0.12),
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: const Text(
                                '🎁',
                                style: TextStyle(fontSize: 22),
                              ),
                            ),
                            const SizedBox(width: 14),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(w.title, style: GoogleFonts.inter(fontWeight: FontWeight.w600, fontSize: 15)),
                                  if (w.eventDate != null)
                                    Text(
                                      w.eventDate!,
                                      style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.5)),
                                    ),
                                ],
                              ),
                            ),
                            Icon(Icons.add_circle_outline_rounded, color: AppTheme.primary, size: 24),
                          ],
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: 12),
            TextButton.icon(
              onPressed: _onCreateWishlist,
              icon: const Icon(Icons.add_rounded),
              label: const Text('Create new wishlist'),
              style: TextButton.styleFrom(
                foregroundColor: AppTheme.primary,
                padding: const EdgeInsets.symmetric(vertical: 12),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

