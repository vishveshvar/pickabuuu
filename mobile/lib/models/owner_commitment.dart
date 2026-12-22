import '../config/app_config.dart';
double? _toDouble(dynamic v) =>
    v == null ? null : (v is num ? v.toDouble() : double.tryParse('$v'));

/// A commitment on one of MY wishlists (owner view — GET /api/commitments?wishlist_id=).
/// Used to mark gifts received and send thank-yous.
class OwnerCommitment {
  final String id;
  final String wishItemId;
  final String itemName;
  final String? itemImage;
  final String? gifterName;
  final String? giftMessage;
  final double? pledgeAmount;
  final String? receivedAt;
  final String? thankYouMessage;

  OwnerCommitment({
    required this.id,
    required this.wishItemId,
    required this.itemName,
    this.itemImage,
    this.gifterName,
    this.giftMessage,
    this.pledgeAmount,
    this.receivedAt,
    this.thankYouMessage,
  });

  bool get isReceived => receivedAt != null && receivedAt!.isNotEmpty;
  String get gifterLabel => (gifterName != null && gifterName!.trim().isNotEmpty) ? gifterName!.trim() : 'Someone';

  factory OwnerCommitment.fromJson(Map<String, dynamic> j) => OwnerCommitment(
        id: j['id']?.toString() ?? '',
        wishItemId: j['wish_item_id']?.toString() ?? '',
        itemName: j['item_name']?.toString() ?? 'Gift',
        itemImage: AppConfig.fixUrl(j['item_image']?.toString()),
        gifterName: j['gifter_name']?.toString(),
        giftMessage: j['gift_message']?.toString(),
        pledgeAmount: _toDouble(j['pledge_amount']),
        receivedAt: j['received_at']?.toString(),
        thankYouMessage: j['thank_you_message']?.toString(),
      );
}

