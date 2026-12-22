import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/api_client.dart';
import '../models/vendor.dart';
import '../theme/app_theme.dart';
import '../widgets/app_widgets.dart';
import '../widgets/skeleton.dart';
import 'vendor_login_screen.dart';
import 'vendor_detail_screen.dart';
import 'vendor_register_screen.dart';
import 'compare_vendors_screen.dart';

class VendorsScreen extends StatefulWidget {
  const VendorsScreen({super.key});

  @override
  State<VendorsScreen> createState() => _VendorsScreenState();
}

class _VendorsScreenState extends State<VendorsScreen> {
  final _api = ApiClient.instance;
  List<Vendor> _vendors = [];
  List<VendorCategory> _categories = [];
  String? _category; // null = all
  bool _loading = true;
  String? _error;
  
  bool _compareMode = false;
  final List<Vendor> _selectedToCompare = [];

  @override
  void initState() {
    super.initState();
    _loadCategories();
    _load();
  }

  Future<void> _loadCategories() async {
    try {
      final data = await _api.get('/vendors/categories');
      if (!mounted) return;
      setState(() => _categories = (data as List? ?? []).map((e) => VendorCategory.fromJson(Map<String, dynamic>.from(e))).toList());
    } catch (_) {}
  }

  Future<void> _load() async {
    if (mounted) setState(() { _loading = true; _error = null; });
    try {
      final data = await _api.get('/vendors', query: {
        'limit': 30,
        if (_category != null) 'category': _category,
      });
      final list = (data is Map ? data['vendors'] : data) as List? ?? [];
      if (!mounted) return;
      setState(() {
        _vendors = list.map((e) => Vendor.fromJson(Map<String, dynamic>.from(e))).toList();
        _loading = false;
      });
    } catch (e) {
      if (mounted) setState(() { _error = '$e'; _loading = false; });
    }
  }

  void _selectCategory(String? c) {
    setState(() => _category = c);
    _load();
  }

  void _open(Vendor v) {
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => VendorDetailScreen(slug: v.slug)));
  }

  void _toggleSelection(Vendor v, bool? selected) {
    setState(() {
      if (selected == true) {
        if (_selectedToCompare.length < 3) {
          _selectedToCompare.add(v);
        } else {
          showAppToast(context, 'You can only compare up to 3 vendors at once.');
        }
      } else {
        _selectedToCompare.removeWhere((vendor) => vendor.id == v.id);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      floatingActionButton: _compareMode
          ? Row(
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                FloatingActionButton.small(
                  heroTag: 'cancel_compare',
                  onPressed: () => setState(() { _compareMode = false; _selectedToCompare.clear(); }),
                  backgroundColor: Colors.white,
                  child: const Icon(Icons.close, color: Colors.black),
                ),
                const SizedBox(width: 12),
                FloatingActionButton.extended(
                  heroTag: 'do_compare',
                  onPressed: _selectedToCompare.length >= 2
                      ? () => Navigator.push(context, MaterialPageRoute(builder: (_) => CompareVendorsScreen(vendors: _selectedToCompare)))
                      : null,
                  backgroundColor: _selectedToCompare.length >= 2 ? AppTheme.primary : Colors.grey,
                  label: Text('Compare (${_selectedToCompare.length}/3)', style: const TextStyle(color: Colors.white)),
                  icon: const Icon(Icons.compare_arrows, color: Colors.white),
                ),
              ],
            )
          : FloatingActionButton.extended(
              heroTag: 'start_compare',
              onPressed: () => setState(() => _compareMode = true),
              label: const Text('Compare', style: TextStyle(color: Colors.white)),
              icon: const Icon(Icons.compare_arrows, color: Colors.white),
              backgroundColor: AppTheme.primary,
            ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 80),
          children: [
            const CenteredHeaderLogo(),
            Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Vendors', style: AppTheme.display(28)),
                      const SizedBox(height: 2),
                      Text('Trusted gifting & event vendors near you.',
                          style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink.withValues(alpha: 0.6))),
                    ],
                  ),
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    TextButton.icon(
                      style: TextButton.styleFrom(
                        foregroundColor: AppTheme.primary,
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        minimumSize: Size.zero,
                        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      ),
                      onPressed: () => Navigator.of(context).push(
                        MaterialPageRoute(builder: (_) => const VendorRegisterScreen()),
                      ),
                      icon: const Icon(Icons.add_business_outlined, size: 18),
                      label: Text('Join', style: GoogleFonts.inter(fontWeight: FontWeight.w700, fontSize: 13)),
                    ),
                    const SizedBox(height: 8),
                    TextButton.icon(
                      style: TextButton.styleFrom(
                        foregroundColor: AppTheme.primary,
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        minimumSize: Size.zero,
                        tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      ),
                      onPressed: () => Navigator.of(context).push(
                        MaterialPageRoute(builder: (_) => const VendorLoginScreen()),
                      ),
                      icon: const Icon(Icons.login_outlined, size: 18),
                      label: Text('Login', style: GoogleFonts.inter(fontWeight: FontWeight.w700, fontSize: 13)),
                    ),
                  ],
                ),
              ],
            ),
            const SizedBox(height: 14),

            // Category filter chips
            if (_categories.isNotEmpty)
              SizedBox(
                height: 36,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  children: [
                    _chip('All', _category == null, () => _selectCategory(null)),
                    ..._categories.map((c) => _chip('${c.category} (${c.count})', _category == c.category, () => _selectCategory(c.category))),
                  ],
                ),
              ),
            const SizedBox(height: 16),
            
            if (_compareMode)
              Container(
                margin: const EdgeInsets.only(bottom: 16),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(color: AppTheme.primary.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(12)),
                child: Row(
                  children: [
                    const Icon(Icons.info_outline, color: AppTheme.primary, size: 20),
                    const SizedBox(width: 12),
                    Expanded(child: Text('Select 2 or 3 vendors to compare them.', style: GoogleFonts.inter(fontSize: 13, color: AppTheme.primary))),
                  ],
                ),
              ),

            if (_loading)
              const SkeletonBlock(cards: 4)
            else if (_error != null)
              EmptyState(
                icon: Icons.error_outline,
                title: "Couldn't load",
                subtitle: _error!,
                action: OutlinedButton.icon(
                  onPressed: _load,
                  icon: const Icon(Icons.refresh_rounded, size: 18),
                  label: const Text('Try again'),
                ),
              )
            else if (_vendors.isEmpty)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 60, horizontal: 24),
                child: Column(
                  children: [
                    Icon(Icons.storefront_outlined, size: 46, color: AppTheme.primary.withValues(alpha: 0.35)),
                    const SizedBox(height: 14),
                    Text('No vendors here yet', style: AppTheme.display(20)),
                    const SizedBox(height: 6),
                    Text(_category == null ? 'Check back soon.' : 'No vendors in this category yet.',
                        textAlign: TextAlign.center, style: TextStyle(color: AppTheme.ink.withValues(alpha: 0.6))),
                  ],
                ),
              )
            else
              ..._vendors.map((v) => Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: _VendorCard(
                      vendor: v, 
                      onTap: () => _compareMode ? _toggleSelection(v, !_selectedToCompare.any((e) => e.id == v.id)) : _open(v),
                      isSelectable: _compareMode,
                      isSelected: _selectedToCompare.any((e) => e.id == v.id),
                      onSelect: (val) => _toggleSelection(v, val),
                    ),
                  )),
          ],
        ),
      ),
    );
  }

  Widget _chip(String label, bool selected, VoidCallback onTap) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          alignment: Alignment.center,
          padding: const EdgeInsets.symmetric(horizontal: 14),
          decoration: BoxDecoration(
            color: selected ? AppTheme.primary : Colors.white,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: selected ? AppTheme.primary : AppTheme.line),
          ),
          child: Text(label,
              style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w600, color: selected ? AppTheme.cream : AppTheme.ink)),
        ),
      ),
    );
  }
}

class _VendorCard extends StatelessWidget {
  final Vendor vendor;
  final VoidCallback onTap;
  final bool isSelectable;
  final bool isSelected;
  final ValueChanged<bool?>? onSelect;
  
  const _VendorCard({
    required this.vendor, 
    required this.onTap,
    this.isSelectable = false,
    this.isSelected = false,
    this.onSelect,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: onTap,
        child: Container(
          decoration: BoxDecoration(
            color: isSelected ? AppTheme.primary.withValues(alpha: 0.05) : Colors.white,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: isSelected ? AppTheme.primary : AppTheme.line, width: isSelected ? 2 : 1),
          ),
          clipBehavior: Clip.antiAlias,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Stack(
                children: [
                  AspectRatio(
                    aspectRatio: 16 / 7,
                    child: (vendor.bannerUrl != null && vendor.bannerUrl!.isNotEmpty)
                        ? Image.network(vendor.bannerUrl!, fit: BoxFit.cover, errorBuilder: (_, _, _) => _ph())
                        : _ph(),
                  ),
                  if (isSelectable)
                    Positioned(
                      top: 8,
                      right: 8,
                      child: Container(
                        decoration: const BoxDecoration(
                          color: Colors.white,
                          shape: BoxShape.circle,
                        ),
                        child: Checkbox(
                          value: isSelected,
                          onChanged: onSelect,
                          activeColor: AppTheme.primary,
                        ),
                      ),
                    ),
                ],
              ),
              Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(child: Text(vendor.businessName, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppTheme.display(17))),
                        if (vendor.isVerified) ...[
                           const SizedBox(width: 6),
                           const Icon(Icons.verified, size: 16, color: AppTheme.accent),
                        ],
                      ],
                    ),
                    const SizedBox(height: 3),
                    Text(
                      [vendor.category, if (vendor.city != null && vendor.city!.isNotEmpty) vendor.city].join('  ·  '),
                      style: TextStyle(fontSize: 12.5, color: AppTheme.ink.withValues(alpha: 0.6)),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _ph() => Container(
        color: AppTheme.primary.withValues(alpha: 0.06),
        child: const Center(child: Icon(Icons.storefront_outlined, size: 32, color: AppTheme.primary)),
      );
}
