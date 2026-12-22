import '../config/app_config.dart';

int _toInt(dynamic v) => v is int ? v : int.tryParse('${v ?? 0}') ?? 0;

class Wishlist {
  final String id;
  final String slug;
  final String eventType;
  final String? eventName;
  final String? eventDate;
  final String? closingDate;
  final String status;
  final int itemsCount;
  final int fulfilledCount;
  final int committedCount;
  final int viewsCount;
  final int shareCount;
  final String visibility;
  final bool creditAwarded;
  final String? ownerName;
  final String? ownerPhotoUrl;
  final String? wishmakerMessage;
  final String? heroImageUrl;
  final String? coverImageUrl;
  final String? cityId;
  final String? shippingAddress;
  final String addressVisibility;
  final bool hasPasscode;
  final String? bio;

  Wishlist({
    required this.id,
    required this.slug,
    required this.eventType,
    this.eventName,
    this.eventDate,
    this.closingDate,
    required this.status,
    this.itemsCount = 0,
    this.fulfilledCount = 0,
    this.committedCount = 0,
    this.viewsCount = 0,
    this.shareCount = 0,
    this.visibility = 'public',
    this.creditAwarded = false,
    this.ownerName,
    this.ownerPhotoUrl,
    this.wishmakerMessage,
    this.heroImageUrl,
    this.coverImageUrl,
    this.cityId,
    this.shippingAddress,
    this.addressVisibility = 'on_request',
    this.hasPasscode = false,
    this.bio,
  });

  String get title => (eventName != null && eventName!.isNotEmpty) ? eventName! : eventType;

  /// Mirrors the web: a list is "active" if it isn't dated in the past, or its
  /// status still says active/closing.
  bool get isActive {
    if (status == 'active' || status == 'closing') return true;
    final d = eventDate == null ? null : DateTime.tryParse(eventDate!);
    if (d == null) return false;
    return d.isAfter(DateTime.now().subtract(const Duration(days: 1)));
  }

  /// Days until the event (negative = days since). Null if no/invalid date.
  int? get daysUntil {
    final d = eventDate == null ? null : DateTime.tryParse(eventDate!);
    if (d == null) return null;
    return d.difference(DateTime.now()).inHours ~/ 24;
  }

  factory Wishlist.fromJson(Map<String, dynamic> j) => Wishlist(
        id: j['id']?.toString() ?? '',
        slug: j['slug']?.toString() ?? '',
        eventType: j['event_type']?.toString() ?? '',
        eventName: j['event_name']?.toString(),
        eventDate: j['event_date']?.toString(),
        closingDate: j['closing_date']?.toString(),
        status: j['status']?.toString() ?? '',
        itemsCount: _toInt(j['items_count']),
        fulfilledCount: _toInt(j['fulfilled_count']),
        committedCount: _toInt(j['committed_count']),
        viewsCount: _toInt(j['views_count'] ?? j['view_count']),
        shareCount: _toInt(j['share_count']),
        visibility: j['visibility']?.toString() ?? 'public',
        creditAwarded: j['credit_awarded'] == true || j['credit_awarded'] == 1,
        ownerName: j['owner_name']?.toString(),
        ownerPhotoUrl: AppConfig.fixUrl(j['owner_photo_url']?.toString()),
        wishmakerMessage: j['wishmaker_message']?.toString(),
        heroImageUrl: AppConfig.fixUrl(j['hero_image_url']?.toString()),
        coverImageUrl: AppConfig.fixUrl(j['cover_image_url']?.toString()),
        cityId: j['city_id']?.toString(),
        shippingAddress: j['shipping_address']?.toString(),
        addressVisibility: j['address_visibility']?.toString() ?? 'on_request',
        hasPasscode: j['has_passcode'] == true || j['has_passcode'] == 1 || (j['passcode_hash'] != null && j['passcode_hash'].toString().isNotEmpty),
        bio: j['bio']?.toString(),
      );

  Wishlist copyWith({
    String? heroImageUrl,
    String? visibility,
    String? cityId,
    bool nullifyHeroImage = false,
  }) {
    return Wishlist(
      id: id,
      slug: slug,
      eventType: eventType,
      eventName: eventName,
      eventDate: eventDate,
      closingDate: closingDate,
      status: status,
      itemsCount: itemsCount,
      fulfilledCount: fulfilledCount,
      committedCount: committedCount,
      viewsCount: viewsCount,
      shareCount: shareCount,
      visibility: visibility ?? this.visibility,
      creditAwarded: creditAwarded,
      ownerName: ownerName,
      ownerPhotoUrl: ownerPhotoUrl,
      wishmakerMessage: wishmakerMessage,
      heroImageUrl: nullifyHeroImage ? null : (heroImageUrl ?? this.heroImageUrl),
      coverImageUrl: coverImageUrl,
      cityId: cityId ?? this.cityId,
      shippingAddress: shippingAddress,
      addressVisibility: addressVisibility,
      hasPasscode: hasPasscode,
      bio: bio,
    );
  }
}
