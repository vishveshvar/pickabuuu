/// An occasion option for the create-wishlist picker (GET /api/occasions).
class Occasion {
  final String value;
  final String label;
  final String group;

  Occasion({required this.value, required this.label, required this.group});

  factory Occasion.fromJson(Map<String, dynamic> j) => Occasion(
        value: j['value']?.toString() ?? '',
        label: j['label']?.toString() ?? '',
        group: j['group_name']?.toString() ?? 'Other',
      );
}
