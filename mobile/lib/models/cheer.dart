/// A cheer / message left on a wishlist.
class Cheer {
  final String id;
  final String name;
  final String message;
  final String? createdAt;
  final String? wishlistId;

  Cheer({required this.id, required this.name, required this.message, this.createdAt, this.wishlistId});

  factory Cheer.fromJson(Map<String, dynamic> j) => Cheer(
        id: j['id']?.toString() ?? '',
        name: (j['guest_name'] ?? j['name'])?.toString() ?? 'Someone',
        message: j['message']?.toString() ?? '',
        createdAt: j['created_at']?.toString(),
        wishlistId: j['wishlist_id']?.toString(),
      );
}
