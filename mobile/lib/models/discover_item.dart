import '../config/app_config.dart';
int _toInt(dynamic v) => v is int ? v : int.tryParse('${v ?? 0}') ?? 0;

/// A public wishlist card in the Discover feed (GET /api/wishlists/discover).
class DiscoverItem {
  final String slug;
  final String eventType;
  final String? eventName;
  final String? eventDate;
  final String? ownerName;
  final String? ownerPhotoUrl;
  final int itemCount;

  DiscoverItem({
    required this.slug,
    required this.eventType,
    this.eventName,
    this.eventDate,
    this.ownerName,
    this.ownerPhotoUrl,
    this.itemCount = 0,
  });

  String get title => (eventName != null && eventName!.isNotEmpty) ? eventName! : eventType;

  factory DiscoverItem.fromJson(Map<String, dynamic> j) => DiscoverItem(
        slug: j['slug']?.toString() ?? '',
        eventType: j['event_type']?.toString() ?? '',
        eventName: j['event_name']?.toString(),
        eventDate: j['event_date']?.toString(),
        ownerName: j['owner_name']?.toString(),
        ownerPhotoUrl: AppConfig.fixUrl(j['owner_photo_url']?.toString()),
        itemCount: _toInt(j['item_count']),
      );
}

