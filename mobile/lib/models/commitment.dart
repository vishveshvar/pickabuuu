import '../config/app_config.dart';
double? _toDouble(dynamic v) =>
    v == null ? null : (v is num ? v.toDouble() : double.tryParse('$v'));

/// A gift the current user has committed to on someone else's wishlist
/// (the "Gifts" tab). Shape mirrors GET /api/commitments/mine.
class MyCommitment {
  final String id;
  final String itemName;
  final String? itemImage;
  final double? itemCost;
  final double? pledgeAmount;
  final String? giftMessage;
  final String? thankYouMessage;
  final String? receivedAt;
  final String eventType;
  final String? eventName;
  final String? eventDate;
  final String? slug;

  MyCommitment({
    required this.id,
    required this.itemName,
    this.itemImage,
    this.itemCost,
    this.pledgeAmount,
    this.giftMessage,
    this.thankYouMessage,
    this.receivedAt,
    required this.eventType,
    this.eventName,
    this.eventDate,
    this.slug,
  });

  bool get isReceived => receivedAt != null && receivedAt!.isNotEmpty;

  factory MyCommitment.fromJson(Map<String, dynamic> j) => MyCommitment(
        id: j['id']?.toString() ?? '',
        itemName: j['item_name']?.toString() ?? 'Gift',
        itemImage: AppConfig.fixUrl(j['item_image']?.toString()),
        itemCost: _toDouble(j['item_cost']),
        pledgeAmount: _toDouble(j['pledge_amount']),
        giftMessage: j['gift_message']?.toString(),
        thankYouMessage: j['thank_you_message']?.toString(),
        receivedAt: j['received_at']?.toString(),
        eventType: j['event_type']?.toString() ?? '',
        eventName: j['event_name']?.toString(),
        eventDate: j['event_date']?.toString(),
        slug: j['slug']?.toString(),
      );
}

