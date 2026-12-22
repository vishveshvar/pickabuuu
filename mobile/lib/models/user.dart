import '../config/app_config.dart';
int _toInt(dynamic v) => v is int ? v : int.tryParse('${v ?? 0}') ?? 0;
bool _toBool(dynamic v) => v == true || v == 1 || v == '1';

class User {
  final String id;
  final String email;
  final String? name;
  final bool isAdmin;
  final int freeUses;
  final int credits;
  final String? photoUrl;

  User({
    required this.id,
    required this.email,
    this.name,
    this.isAdmin = false,
    this.freeUses = 0,
    this.credits = 0,
    this.photoUrl,
  });

  int get totalCredits => freeUses + credits;

  factory User.fromJson(Map<String, dynamic> j) => User(
        id: j['id']?.toString() ?? '',
        email: j['email']?.toString() ?? '',
        name: j['name']?.toString(),
        isAdmin: _toBool(j['is_admin']),
        freeUses: _toInt(j['free_uses_remaining']),
        credits: _toInt(j['credits_balance']),
        photoUrl: AppConfig.fixUrl(j['profile_photo_url']?.toString()),
      );
}

