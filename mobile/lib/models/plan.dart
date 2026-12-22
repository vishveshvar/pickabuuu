class Plan {
  final String slug;
  final String eventType;
  final String? eventName;
  final String eventDate;
  final String city;
  final String guestCountRange;
  final int? totalTasks;
  final int? doneTasks;
  final bool isPublished;
  final String? venueType;
  final String? venueName;
  final bool hasCatering;
  final String? foodPreference;
  final String? cateringSpread;
  final double? cateringBudget;
  final double? totalBudget;
  final int? wishlistId;
  final List<String> selectedServices;

  Plan({
    required this.slug,
    required this.eventType,
    this.eventName,
    required this.eventDate,
    required this.city,
    required this.guestCountRange,
    this.totalTasks,
    this.doneTasks,
    this.isPublished = false,
    this.venueType,
    this.venueName,
    this.hasCatering = false,
    this.foodPreference,
    this.cateringSpread,
    this.cateringBudget,
    this.totalBudget,
    this.wishlistId,
    this.selectedServices = const [],
  });

  factory Plan.fromJson(Map<String, dynamic> json) {
    return Plan(
      slug: json['slug']?.toString() ?? '',
      eventType: json['event_type']?.toString() ?? '',
      eventName: json['event_name']?.toString(),
      eventDate: json['event_date']?.toString() ?? '',
      city: json['city']?.toString() ?? '',
      guestCountRange: json['guest_count_range']?.toString() ?? '',
      totalTasks: json['total_tasks'] != null ? int.tryParse(json['total_tasks'].toString()) : null,
      doneTasks: json['done_tasks'] != null ? int.tryParse(json['done_tasks'].toString()) : null,
      isPublished: json['is_published'] == 1 || json['is_published'] == true || json['is_published'] == '1',
      venueType: json['venue_type']?.toString(),
      venueName: json['venue_name']?.toString(),
      hasCatering: json['has_catering'] == 1 || json['has_catering'] == true || json['has_catering'] == '1',
      foodPreference: json['food_preference']?.toString(),
      cateringSpread: json['catering_spread']?.toString(),
      cateringBudget: json['catering_budget'] != null ? double.tryParse(json['catering_budget'].toString()) : null,
      totalBudget: json['total_budget'] != null ? double.tryParse(json['total_budget'].toString()) : null,
      wishlistId: json['wishlist_id'] != null ? int.tryParse(json['wishlist_id'].toString()) : null,
      selectedServices: json['selected_services'] != null && json['selected_services'] is List
          ? (json['selected_services'] as List).map((e) => e.toString()).toList()
          : [],
    );
  }
}

class PlanTask {
  final int id;
  final String title;
  final String? category;
  final String dueBucket;
  final String? dueDate;
  final double? cost;
  final bool isDone;
  final bool isCustom;

  PlanTask({
    required this.id,
    required this.title,
    this.category,
    required this.dueBucket,
    this.dueDate,
    this.cost,
    this.isDone = false,
    this.isCustom = false,
  });

  factory PlanTask.fromJson(Map<String, dynamic> json) {
    return PlanTask(
      id: int.parse(json['id'].toString()),
      title: json['title']?.toString() ?? '',
      category: json['category']?.toString(),
      dueBucket: json['due_bucket']?.toString() ?? '',
      dueDate: json['due_date']?.toString(),
      cost: json['cost'] != null ? double.tryParse(json['cost'].toString()) : null,
      isDone: json['is_done'] == 1 || json['is_done'] == true || json['is_done'] == '1',
      isCustom: json['is_custom'] == 1 || json['is_custom'] == true || json['is_custom'] == '1',
    );
  }
}

class PlanGuest {
  final int id;
  final String name;
  final String? phone;
  final String? email;
  final String rsvpStatus;

  PlanGuest({
    required this.id,
    required this.name,
    this.phone,
    this.email,
    this.rsvpStatus = 'invited',
  });

  factory PlanGuest.fromJson(Map<String, dynamic> json) {
    return PlanGuest(
      id: int.parse(json['id'].toString()),
      name: json['name']?.toString() ?? '',
      phone: json['phone']?.toString(),
      email: json['email']?.toString(),
      rsvpStatus: json['rsvp_status']?.toString() ?? 'invited',
    );
  }
}
