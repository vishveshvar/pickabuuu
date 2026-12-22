import '../config/app_config.dart';

int _toInt(dynamic v) => v is int ? v : int.tryParse('${v ?? 0}') ?? 0;
double? _toDouble(dynamic v) =>
    v == null ? null : (v is num ? v.toDouble() : double.tryParse('$v'));

class WishItem {
  final String id;
  final String name;
  final String? category;
  final String? description;
  final String? itemStory;
  final String? imageUrl;
  final String? externalLink;
  final double? cost;
  final String priority; // most_wanted | would_love | nice_to_have
  final String status; // open | partial | committed | received | not_received
  final int quantity;
  final int quantityCommitted;
  final bool isGroupGift;
  final double? groupTarget;
  final double groupPledged;
  final bool alreadyOwned;

  WishItem({
    required this.id,
    required this.name,
    this.category,
    this.description,
    this.itemStory,
    this.imageUrl,
    this.externalLink,
    this.cost,
    required this.priority,
    required this.status,
    this.quantity = 1,
    this.quantityCommitted = 0,
    this.isGroupGift = false,
    this.groupTarget,
    this.groupPledged = 0,
    this.alreadyOwned = false,
  });

  /// True once at least one gifter has committed — editing/deleting is then
  /// blocked client-side to avoid pulling the rug from under a gifter.
  bool get hasCommitments =>
      quantityCommitted > 0 || status == 'committed' || status == 'partial' || status == 'received';

  /// Can a gifter still claim/contribute to this item?
  bool get isGiftable {
    if (alreadyOwned || status == 'received') return false;
    if (isGroupGift) {
      return groupTarget == null || groupPledged < groupTarget!;
    }
    return status == 'open' || status == 'partial';
  }

  /// Remaining amount to fully fund a group gift (0 if not a group gift).
  double get groupRemaining =>
      (isGroupGift && groupTarget != null) ? (groupTarget! - groupPledged).clamp(0, groupTarget!) : 0;

  factory WishItem.fromJson(Map<String, dynamic> j) => WishItem(
        id: j['id']?.toString() ?? '',
        name: j['name']?.toString() ?? '',
        category: j['category']?.toString(),
        description: j['description']?.toString(),
        itemStory: j['item_story']?.toString(),
        imageUrl: AppConfig.fixUrl(j['image_url']?.toString()),
        externalLink: j['external_link']?.toString(),
        cost: _toDouble(j['cost']),
        priority: j['priority']?.toString() ?? 'would_love',
        status: j['status']?.toString() ?? 'open',
        quantity: _toInt(j['quantity']),
        quantityCommitted: _toInt(j['quantity_committed']),
        isGroupGift: j['is_group_gift'] == true || j['is_group_gift'] == 1,
        groupTarget: _toDouble(j['group_gift_target_amount']),
        groupPledged: _toDouble(j['group_gift_pledged_amount']) ?? 0,
        alreadyOwned: j['already_owned'] == true || j['already_owned'] == 1,
      );
}
