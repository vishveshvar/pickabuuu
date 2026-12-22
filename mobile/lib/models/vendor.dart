import '../config/app_config.dart';
int _toInt(dynamic v) => v is int ? v : int.tryParse('${v ?? 0}') ?? 0;
bool _toBool(dynamic v) => v == true || v == 1 || v == '1';

/// A vendor (directory card + detail — GET /api/vendors and /api/vendors/:slug).
class Vendor {
  final int id;
  final String slug;
  final String businessName;
  final String category;
  final String? subcategory;
  final String? city;
  final String? bannerUrl;
  final bool isFeatured;
  final bool isVerified;
  final int totalLeads;
  // Detail-only fields
  final String? about;
  final String? areasServed;
  final String? whatsappNumber;
  final String? websiteUrl;
  final String? instagramUrl;
  final String? unavailableDates;
  final String? galleryUrls;

  Vendor({
    required this.id,
    required this.slug,
    required this.businessName,
    required this.category,
    this.subcategory,
    this.city,
    this.bannerUrl,
    this.isFeatured = false,
    this.isVerified = false,
    this.totalLeads = 0,
    this.about,
    this.areasServed,
    this.whatsappNumber,
    this.websiteUrl,
    this.instagramUrl,
    this.unavailableDates,
    this.galleryUrls,
  });

  factory Vendor.fromJson(Map<String, dynamic> j) => Vendor(
        id: _toInt(j['id']),
        slug: j['slug']?.toString() ?? '',
        businessName: j['business_name']?.toString() ?? '',
        category: j['category']?.toString() ?? '',
        subcategory: j['subcategory']?.toString(),
        city: j['city']?.toString(),
        bannerUrl: AppConfig.fixUrl(j['banner_url']?.toString()),
        isFeatured: _toBool(j['is_featured']),
        isVerified: _toBool(j['is_verified']),
        totalLeads: _toInt(j['total_leads']),
        about: j['about']?.toString(),
        areasServed: j['areas_served']?.toString(),
        whatsappNumber: j['whatsapp_number']?.toString(),
        websiteUrl: j['website_url']?.toString(),
        instagramUrl: j['instagram_url']?.toString(),
        unavailableDates: j['unavailable_dates']?.toString(),
        galleryUrls: j['gallery_urls']?.toString(),
      );
}

/// A category with its vendor count (GET /api/vendors/categories).
class VendorCategory {
  final String category;
  final int count;
  VendorCategory({required this.category, required this.count});
  factory VendorCategory.fromJson(Map<String, dynamic> j) =>
      VendorCategory(category: j['category']?.toString() ?? '', count: _toInt(j['count']));
}
