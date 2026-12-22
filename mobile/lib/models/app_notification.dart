bool _toBool(dynamic v) => v == true || v == 1 || v == '1';

/// One in-app notification (GET /api/notifications).
class AppNotification {
  final String id;
  final String type;
  final String title;
  final String? body;
  final String? link;
  final bool isRead;
  final String? createdAt;

  AppNotification({
    required this.id,
    required this.type,
    required this.title,
    this.body,
    this.link,
    this.isRead = false,
    this.createdAt,
  });

  factory AppNotification.fromJson(Map<String, dynamic> j) => AppNotification(
        id: j['id']?.toString() ?? '',
        type: j['type']?.toString() ?? '',
        title: j['title']?.toString() ?? '',
        body: j['body']?.toString(),
        link: j['link']?.toString(),
        isRead: _toBool(j['is_read']),
        createdAt: j['created_at']?.toString(),
      );
}
