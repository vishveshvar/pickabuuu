import 'dart:convert';
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image_picker/image_picker.dart';
import 'package:dio/dio.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';
import '../widgets/app_widgets.dart';
import '../widgets/auth_widgets.dart';

class VendorRegisterScreen extends StatefulWidget {
  const VendorRegisterScreen({super.key});

  @override
  State<VendorRegisterScreen> createState() => _VendorRegisterScreenState();
}

class _VendorRegisterScreenState extends State<VendorRegisterScreen> {
  final _formKey = GlobalKey<FormState>();
  final _api = ApiClient.instance;
  final _picker = ImagePicker();

  // Basic Info
  final _businessName = TextEditingController();
  final _contactName = TextEditingController();
  final _contactEmail = TextEditingController();
  final _contactPhone = TextEditingController();
  final _whatsapp = TextEditingController();
  final _password = TextEditingController();
  final _confirmPassword = TextEditingController();

  // Business Details
  final _about = TextEditingController();
  final _websiteUrl = TextEditingController();
  final _instagramUrl = TextEditingController();
  final _travelDetails = TextEditingController();
  final _gstin = TextEditingController();
  final _notes = TextEditingController();
  final _areaInput = TextEditingController();

  String _category = 'Photography & Video';
  String? _subcategory;
  String _city = 'Chennai';
  String _businessType = 'Individual';
  String _yearsInBusiness = '1 to 3';
  String _priceBand = 'Standard';
  String _roleInBusiness = 'Owner';

  bool _willingToTravel = false;
  bool _agreedAccurate = false;
  bool _agreedTerms = false;
  bool _marketingOptIn = false;
  bool _busy = false;
  bool _obscure = true;
  bool _obscureConfirm = true;
  bool _success = false;

  final List<String> _areasServed = [];
  final List<String> _preferredContact = ['whatsapp'];

  XFile? _bannerFile;
  final List<XFile> _portfolioFiles = [];

  final Map<String, List<String>> _categorySubcategories = {
    'Venues': ['Banquet Halls', 'Hotel Ballrooms', 'Farmhouses & Resorts', 'Outdoor & Garden Venues', 'Rooftop Venues', 'Community Halls'],
    'Photography & Video': ['Event Photographers', 'Videographers', 'Drone Photography', 'Photo Booths', 'Live Streaming'],
    'Food & Beverage': ['Caterers', 'Home Chefs & Cloud Kitchens', 'Cake & Dessert Artists', 'Dessert Bar Setup', 'Food Trucks', 'Bar & Mocktail Services'],
    'Decoration': ['Full-Service Decorators', 'Florists', 'Balloon Decorators', 'Lighting Specialists', 'Theme Decorators', 'Stage & Backdrop Setup'],
    'Entertainment': ['DJs', 'Live Bands', 'Acoustic & Solo Artists', 'Emcees & Anchors', 'Kids Entertainers', 'Dance Performers'],
    'Beauty & Wellness': ['Makeup Artists', 'Mehendi Artists', 'Bridal Beauty Packages', 'Hair Stylists', 'Nail Artists'],
    'Planning & Coordination': ['Full-Service Event Planners', 'Wedding Planners', 'Day-Of Coordinators'],
    'Gifts & Return Gifts': ['Return Gift Suppliers', 'Customised Gifting & Hampers', 'Personalised Favour Makers'],
    'Ceremony & Rituals': ['Priests & Pandits', 'Officiants & Celebrants', 'Astrologers & Muhurtam Consultants'],
    'Rentals': ['Furniture & Seating', 'AV & Sound Equipment', 'Crockery & Linen', 'Tent & Shamiyana'],
    'Stationery & Invitations': ['Digital Invite Designers', 'Printed Invitation Designers', 'Menu Cards & Signage'],
    'Fashion & Styling': ['Bridal Wear & Lehenga Rental', "Men's Sherwani & Suit Rental", 'Jewellery Rental'],
    'Home Bakers': ['Custom Cakes', 'Cupcakes', 'Dessert Tables'],
    'Handmade & Artisan': ['Favors', 'Stationery', 'Decor Crafts'],
    'Others': ['Other Services']
  };

  final List<String> _cities = [
    'Agartala', 'Agra', 'Ahmedabad', 'Aizawl', 'Ajmer', 'Akola', 'Alappuzha', 'Aligarh', 'Allahabad (Prayagraj)', 'Alwar',
    'Ambala', 'Amravati', 'Amritsar', 'Anantapur', 'Asansol', 'Aurangabad', 'Bareilly', 'Belagavi', 'Bengaluru', 'Bhagalpur',
    'Bhilai', 'Bhilwara', 'Bhopal', 'Bhubaneswar', 'Bikaner', 'Bokaro', 'Chandigarh', 'Chennai', 'Coimbatore', 'Cuttack',
    'Davanagere', 'Dehradun', 'Delhi NCR', 'Dhanbad', 'Durgapur', 'Erode', 'Faridabad', 'Gandhinagar', 'Gaya', 'Ghaziabad',
    'Goa (Panaji)', 'Gorakhpur', 'Gulbarga', 'Guntur', 'Gurugram', 'Guwahati', 'Gwalior', 'Haldwani', 'Hubballi', 'Hyderabad',
    'Imphal', 'Indore', 'Jabalpur', 'Jaipur', 'Jalandhar', 'Jalgaon', 'Jammu', 'Jamnagar', 'Jamshedpur', 'Jhansi', 'Jodhpur',
    'Kakinada', 'Kannur', 'Kanpur', 'Karnal', 'Kochi', 'Kolhapur', 'Kolkata', 'Kollam', 'Kottayam', 'Kozhikode', 'Kurnool',
    'Lucknow', 'Ludhiana', 'Madurai', 'Mangaluru', 'Mathura', 'Meerut', 'Moradabad', 'Mumbai', 'Muzaffarpur', 'Mysuru',
    'Nagercoil', 'Nagpur', 'Nanded', 'Nashik', 'Noida', 'Patiala', 'Patna', 'Puducherry', 'Pune', 'Raipur', 'Rajahmundry',
    'Rajkot', 'Ranchi', 'Rohtak', 'Rourkela', 'Salem', 'Sangli', 'Shillong', 'Shimla', 'Siliguri', 'Solapur', 'Srinagar',
    'Surat', 'Thane', 'Thanjavur', 'Thiruvananthapuram', 'Thrissur', 'Tiruchirappalli', 'Tirunelveli', 'Tirupati', 'Tirupur',
    'Udaipur', 'Ujjain', 'Vadodara', 'Varanasi', 'Vellore', 'Vijayawada', 'Visakhapatnam', 'Warangal', 'Other'
  ];

  final List<String> _businessTypes = ['Individual', 'Proprietorship', 'LLP', 'Private Limited', 'Partnership'];
  final List<String> _yearsOptions = ['Less than 1 year', '1 to 3', '3 to 5', '5 to 10', '10+'];
  final List<String> _priceBands = ['Budget', 'Standard', 'Premium', 'Luxury'];
  final List<String> _roles = ['Owner', 'Founder', 'Partner', 'Manager', 'Marketing', 'Other'];

  @override
  void initState() {
    super.initState();
    final controllers = [
      _businessName,
      _contactName,
      _contactEmail,
      _contactPhone,
      _whatsapp,
      _password,
      _confirmPassword,
    ];
    for (var c in controllers) {
      c.addListener(_onFieldChanged);
    }
  }

  void _onFieldChanged() {
    if (mounted) setState(() {});
  }

  bool get _isFormValid {
    return _businessName.text.trim().length >= 2 &&
        _category.isNotEmpty &&
        _city.isNotEmpty &&
        _contactName.text.trim().isNotEmpty &&
        _contactEmail.text.trim().contains('@') &&
        _contactPhone.text.trim().length >= 7 &&
        _whatsapp.text.trim().length >= 7 &&
        _password.text.length >= 8 &&
        _confirmPassword.text == _password.text &&
        _agreedAccurate &&
        _agreedTerms;
  }

  @override
  void dispose() {
    final controllers = [
      _businessName,
      _contactName,
      _contactEmail,
      _contactPhone,
      _whatsapp,
      _password,
      _confirmPassword,
    ];
    for (var c in controllers) {
      c.removeListener(_onFieldChanged);
    }
    _businessName.dispose();
    _contactName.dispose();
    _contactEmail.dispose();
    _contactPhone.dispose();
    _whatsapp.dispose();
    _password.dispose();
    _confirmPassword.dispose();
    _about.dispose();
    _websiteUrl.dispose();
    _instagramUrl.dispose();
    _travelDetails.dispose();
    _gstin.dispose();
    _notes.dispose();
    _areaInput.dispose();
    super.dispose();
  }

  Future<void> _pickBanner() async {
    final image = await _picker.pickImage(source: ImageSource.gallery, imageQuality: 85);
    if (image != null) {
      setState(() => _bannerFile = image);
    }
  }

  Future<void> _pickPortfolio() async {
    if (_portfolioFiles.length >= 8) {
      showAppToast(context, 'Maximum 8 portfolio images allowed', isError: true);
      return;
    }
    final images = await _picker.pickMultiImage(imageQuality: 85);
    if (images.isNotEmpty) {
      setState(() {
        for (var img in images) {
          if (_portfolioFiles.length < 8) {
            _portfolioFiles.add(img);
          }
        }
      });
    }
  }

  void _addAreaServed() {
    final text = _areaInput.text.trim();
    if (text.isNotEmpty && !_areasServed.contains(text)) {
      setState(() {
        _areasServed.add(text);
        _areaInput.clear();
      });
    }
  }

  /// Searchable picker modal with top search bar and visible right scrollbar
  Future<String?> _showSearchablePicker({
    required String title,
    required List<String> items,
    String? selectedValue,
  }) async {
    String search = '';
    final scrollController = ScrollController();

    return showModalBottomSheet<String>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.cream,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) {
          final filtered = items
              .where((i) => i.toLowerCase().contains(search.toLowerCase()))
              .toList();

          return Container(
            height: MediaQuery.of(ctx).size.height * 0.75,
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 16),
            child: Column(
              children: [
                Container(
                  height: 4,
                  width: 40,
                  decoration: BoxDecoration(
                    color: AppTheme.ink.withValues(alpha: 0.2),
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
                const SizedBox(height: 16),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('Select $title', style: AppTheme.display(20)),
                    IconButton(
                      icon: const Icon(Icons.close),
                      onPressed: () => Navigator.of(ctx).pop(),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                TextField(
                  autofocus: false,
                  decoration: InputDecoration(
                    hintText: 'Search $title...',
                    prefixIcon: const Icon(Icons.search_rounded, size: 20),
                    contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  onChanged: (val) {
                    setModalState(() => search = val);
                  },
                ),
                const SizedBox(height: 12),
                Expanded(
                  child: Scrollbar(
                    controller: scrollController,
                    thumbVisibility: true,
                    thickness: 6.0,
                    radius: const Radius.circular(4),
                    child: ListView.separated(
                      controller: scrollController,
                      itemCount: filtered.length,
                      separatorBuilder: (_, _) => const Divider(height: 1, color: AppTheme.line),
                      itemBuilder: (ctx, i) {
                        final item = filtered[i];
                        final isSelected = item == selectedValue;
                        return ListTile(
                          contentPadding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                          title: Text(
                            item,
                            style: GoogleFonts.inter(
                              fontSize: 14,
                              fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                              color: isSelected ? AppTheme.primary : AppTheme.ink,
                            ),
                          ),
                          trailing: isSelected
                              ? const Icon(Icons.check_circle_rounded, color: AppTheme.primary, size: 20)
                              : null,
                          onTap: () => Navigator.of(ctx).pop(item),
                        );
                      },
                    ),
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    if (_password.text != _confirmPassword.text) {
      showAppToast(context, 'Passwords do not match', isError: true);
      return;
    }
    if (!_agreedAccurate) {
      showAppToast(context, 'Please confirm your information is accurate', isError: true);
      return;
    }
    if (!_agreedTerms) {
      showAppToast(context, 'Please agree to the Vendor Terms & Privacy Policy', isError: true);
      return;
    }

    FocusScope.of(context).unfocus();
    setState(() => _busy = true);

    try {
      final formDataMap = <String, dynamic>{
        'business_name': _businessName.text.trim(),
        'category': _category,
        if (_subcategory != null) 'subcategory': _subcategory,
        'city': _city,
        if (_areasServed.isNotEmpty) 'areas_served': _areasServed.join(', '),
        if (_about.text.trim().isNotEmpty) 'about': _about.text.trim(),
        if (_websiteUrl.text.trim().isNotEmpty) 'website_url': _websiteUrl.text.trim(),
        'whatsapp_number': _whatsapp.text.trim(),
        if (_instagramUrl.text.trim().isNotEmpty) 'instagram_url': _instagramUrl.text.trim(),
        'contact_name': _contactName.text.trim(),
        'contact_email': _contactEmail.text.trim().toLowerCase(),
        'contact_phone': _contactPhone.text.trim(),
        'password': _password.text,
        'business_type': _businessType,
        'years_in_business': _yearsInBusiness,
        'price_band': _priceBand,
        'willing_to_travel': _willingToTravel ? '1' : '0',
        if (_travelDetails.text.trim().isNotEmpty) 'travel_details': _travelDetails.text.trim(),
        'role_in_business': _roleInBusiness,
        if (_gstin.text.trim().isNotEmpty) 'gstin': _gstin.text.trim(),
        'marketing_opt_in': _marketingOptIn ? '1' : '0',
        'preferred_contact': jsonEncode(_preferredContact),
      };

      if (_bannerFile != null) {
        formDataMap['banner'] = await MultipartFile.fromFile(_bannerFile!.path);
      }

      if (_portfolioFiles.isNotEmpty) {
        final list = <MultipartFile>[];
        for (var p in _portfolioFiles) {
          list.add(await MultipartFile.fromFile(p.path));
        }
        formDataMap['portfolio'] = list;
      }

      await _api.post('/vendors/register', body: FormData.fromMap(formDataMap));

      if (mounted) {
        setState(() {
          _busy = false;
          _success = true;
        });
      }
    } on ApiException catch (e) {
      if (mounted) {
        setState(() => _busy = false);
        showAppToast(context, e.message, isError: true);
      }
    } catch (err) {
      if (mounted) {
        setState(() => _busy = false);
        showAppToast(context, 'Registration failed. Please try again.', isError: true);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Vendor Registration', style: GoogleFonts.marcellus(fontSize: 20, color: AppTheme.primary)),
        centerTitle: true,
        elevation: 0,
        backgroundColor: Colors.transparent,
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 500),
              child: _success ? _successWidget() : _formWidget(),
            ),
          ),
        ),
      ),
    );
  }

  Widget _successWidget() {
    return Container(
      padding: const EdgeInsets.all(28),
      decoration: BoxDecoration(
        color: Colors.green.shade50,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: Colors.green.shade200),
      ),
      child: Column(
        children: [
          Icon(Icons.check_circle_rounded, size: 72, color: Colors.green.shade700),
          const SizedBox(height: 16),
          Text('Registration Submitted! 🎉', textAlign: TextAlign.center, style: AppTheme.display(24, color: Colors.green.shade900)),
          const SizedBox(height: 12),
          Text(
            'Thank you for registering ${_businessName.text}. Our onboarding team is reviewing your details and will activate your vendor dashboard shortly.',
            textAlign: TextAlign.center,
            style: GoogleFonts.inter(fontSize: 14, color: Colors.green.shade800, height: 1.5),
          ),
          const SizedBox(height: 28),
          PrimaryActionButton(
            label: 'Back to Vendors Directory',
            icon: Icons.arrow_forward_rounded,
            onPressed: () => Navigator.of(context).pop(),
          ),
        ],
      ),
    );
  }

  Widget _formWidget() {
    final subcats = _categorySubcategories[_category] ?? [];

    return Form(
      key: _formKey,
      autovalidateMode: AutovalidateMode.onUserInteraction,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text('Partner with Pickabuuu', textAlign: TextAlign.center, style: AppTheme.display(26, color: AppTheme.primary)),
          const SizedBox(height: 6),
          Text(
            'List your event services and connect with host families across India.',
            textAlign: TextAlign.center,
            style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink.withValues(alpha: 0.65)),
          ),
          const SizedBox(height: 24),

          // --- SECTION 1: BUSINESS PROFILE ---
          _sectionHeader('1. Business Profile'),
          const SizedBox(height: 12),
          AppCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                AuthField(
                  label: 'Business / Brand Name *',
                  hint: 'e.g. Royal Wedding Photography',
                  icon: Icons.storefront_outlined,
                  controller: _businessName,
                  textCapitalization: TextCapitalization.words,
                  validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter business name' : null,
                ),
                const SizedBox(height: 14),

                _searchableSelectField(
                  label: 'Category *',
                  icon: Icons.category_outlined,
                  value: _category,
                  title: 'Category',
                  items: _categorySubcategories.keys.toList(),
                  onTap: () async {
                    final sel = await _showSearchablePicker(
                      title: 'Category',
                      items: _categorySubcategories.keys.toList(),
                      selectedValue: _category,
                    );
                    if (sel != null && sel != _category) {
                      setState(() {
                        _category = sel;
                        _subcategory = null;
                      });
                    }
                  },
                ),
                const SizedBox(height: 14),

                if (subcats.isNotEmpty) ...[
                  _searchableSelectField(
                    label: 'Subcategory (Optional)',
                    icon: Icons.subdirectory_arrow_right_rounded,
                    value: _subcategory ?? 'Select subcategory',
                    title: 'Subcategory',
                    items: subcats,
                    onTap: () async {
                      final sel = await _showSearchablePicker(
                        title: 'Subcategory',
                        items: subcats,
                        selectedValue: _subcategory,
                      );
                      if (sel != null) {
                        setState(() => _subcategory = sel);
                      }
                    },
                  ),
                  const SizedBox(height: 14),
                ],

                _searchableSelectField(
                  label: 'City / Location *',
                  icon: Icons.location_city_outlined,
                  value: _city,
                  title: 'City',
                  items: _cities,
                  onTap: () async {
                    final sel = await _showSearchablePicker(
                      title: 'City',
                      items: _cities,
                      selectedValue: _city,
                    );
                    if (sel != null) {
                      setState(() => _city = sel);
                    }
                  },
                ),
                const SizedBox(height: 14),

                // Areas served tag input
                Text('Areas Served in City', style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w600, color: AppTheme.ink)),
                const SizedBox(height: 6),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _areaInput,
                        decoration: InputDecoration(
                          hintText: 'Add area (e.g. Anna Nagar)',
                          contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                          border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                        ),
                        onSubmitted: (_) => _addAreaServed(),
                      ),
                    ),
                    const SizedBox(width: 8),
                    IconButton.filledTonal(
                      onPressed: _addAreaServed,
                      icon: const Icon(Icons.add_rounded),
                    ),
                  ],
                ),
                if (_areasServed.isNotEmpty) ...[
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: _areasServed.map((area) => Chip(
                      label: Text(area, style: GoogleFonts.inter(fontSize: 12)),
                      onDeleted: () => setState(() => _areasServed.remove(area)),
                      backgroundColor: AppTheme.cream,
                    )).toList(),
                  ),
                ],
                const SizedBox(height: 14),

                Row(
                  children: [
                    Expanded(
                      child: _searchableSelectField(
                        label: 'Business Type',
                        icon: Icons.business_outlined,
                        value: _businessType,
                        title: 'Business Type',
                        items: _businessTypes,
                        onTap: () async {
                          final sel = await _showSearchablePicker(title: 'Business Type', items: _businessTypes, selectedValue: _businessType);
                          if (sel != null) setState(() => _businessType = sel);
                        },
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _searchableSelectField(
                        label: 'Years in Business',
                        icon: Icons.history_outlined,
                        value: _yearsInBusiness,
                        title: 'Years in Business',
                        items: _yearsOptions,
                        onTap: () async {
                          final sel = await _showSearchablePicker(title: 'Years in Business', items: _yearsOptions, selectedValue: _yearsInBusiness);
                          if (sel != null) setState(() => _yearsInBusiness = sel);
                        },
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),

                Row(
                  children: [
                    Expanded(
                      child: _searchableSelectField(
                        label: 'Price Band',
                        icon: Icons.sell_outlined,
                        value: _priceBand,
                        title: 'Price Band',
                        items: _priceBands,
                        onTap: () async {
                          final sel = await _showSearchablePicker(title: 'Price Band', items: _priceBands, selectedValue: _priceBand);
                          if (sel != null) setState(() => _priceBand = sel);
                        },
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _searchableSelectField(
                        label: 'Your Role',
                        icon: Icons.badge_outlined,
                        value: _roleInBusiness,
                        title: 'Role',
                        items: _roles,
                        onTap: () async {
                          final sel = await _showSearchablePicker(title: 'Role', items: _roles, selectedValue: _roleInBusiness);
                          if (sel != null) setState(() => _roleInBusiness = sel);
                        },
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),

                AuthField(
                  label: 'GSTIN (Optional)',
                  hint: 'e.g. 33AAAAA0000A1Z5',
                  icon: Icons.receipt_long_outlined,
                  controller: _gstin,
                  textCapitalization: TextCapitalization.characters,
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),

          // --- SECTION 2: SERVICE & SOCIAL ---
          _sectionHeader('2. Service Details & Socials'),
          const SizedBox(height: 12),
          AppCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  activeTrackColor: AppTheme.primary,
                  title: Text('Willing to Travel to Other Cities?', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600)),
                  subtitle: Text('Enable if you provide outstation services', style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.6))),
                  value: _willingToTravel,
                  onChanged: (v) => setState(() => _willingToTravel = v),
                ),
                if (_willingToTravel) ...[
                  const SizedBox(height: 8),
                  AuthField(
                    label: 'Travel Details',
                    hint: 'e.g. Travel charges extra, across South India',
                    icon: Icons.flight_takeoff_outlined,
                    controller: _travelDetails,
                  ),
                  const SizedBox(height: 14),
                ],

                AuthField(
                  label: 'About Your Services',
                  hint: 'Describe your specialties, experience, and pricing packages…',
                  icon: Icons.description_outlined,
                  controller: _about,
                ),
                const SizedBox(height: 14),

                AuthField(
                  label: 'Instagram Profile / Handle',
                  hint: 'e.g. @royalweddings',
                  icon: Icons.camera_alt_outlined,
                  controller: _instagramUrl,
                ),
                const SizedBox(height: 14),

                AuthField(
                  label: 'Website URL',
                  hint: 'https://royalweddings.com',
                  icon: Icons.language_outlined,
                  controller: _websiteUrl,
                  keyboardType: TextInputType.url,
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),

          // --- SECTION 3: CONTACT & CREDENTIALS ---
          _sectionHeader('3. Contact & Account Credentials'),
          const SizedBox(height: 12),
          AppCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                AuthField(
                  label: 'Contact Person Name *',
                  hint: 'Your name',
                  icon: Icons.person_outline_rounded,
                  controller: _contactName,
                  textCapitalization: TextCapitalization.words,
                  validator: (v) => (v == null || v.trim().isEmpty) ? 'Enter contact name' : null,
                ),
                const SizedBox(height: 14),

                AuthField(
                  label: 'Contact Email *',
                  hint: 'vendor@example.com',
                  icon: Icons.mail_outline_rounded,
                  controller: _contactEmail,
                  keyboardType: TextInputType.emailAddress,
                  autocorrect: false,
                  validator: (v) => (v == null || !v.contains('@')) ? 'Enter a valid email' : null,
                ),
                const SizedBox(height: 14),

                AuthField(
                  label: 'Phone Number *',
                  hint: 'e.g. 9876543210',
                  icon: Icons.phone_outlined,
                  controller: _contactPhone,
                  keyboardType: TextInputType.phone,
                  validator: (v) => (v == null || v.trim().length < 7) ? 'Enter valid phone number' : null,
                ),
                const SizedBox(height: 14),

                AuthField(
                  label: 'WhatsApp Number *',
                  hint: 'e.g. 9876543210',
                  icon: Icons.chat_bubble_outline_rounded,
                  controller: _whatsapp,
                  keyboardType: TextInputType.phone,
                  validator: (v) => (v == null || v.trim().length < 7) ? 'Enter valid WhatsApp number' : null,
                ),
                const SizedBox(height: 14),

                AuthField(
                  label: 'Account Password *',
                  hint: 'At least 8 characters',
                  icon: Icons.lock_outline_rounded,
                  controller: _password,
                  obscure: _obscure,
                  autocorrect: false,
                  validator: (v) => (v == null || v.length < 8) ? 'At least 8 characters' : null,
                  trailing: IconButton(
                    icon: Icon(_obscure ? Icons.visibility_off_outlined : Icons.visibility_outlined, size: 20),
                    onPressed: () => setState(() => _obscure = !_obscure),
                  ),
                ),
                const SizedBox(height: 14),

                AuthField(
                  label: 'Confirm Password *',
                  hint: 'Re-enter your password',
                  icon: Icons.lock_clock_outlined,
                  controller: _confirmPassword,
                  obscure: _obscureConfirm,
                  autocorrect: false,
                  validator: (v) => (v != _password.text) ? 'Passwords do not match' : null,
                  trailing: IconButton(
                    icon: Icon(_obscureConfirm ? Icons.visibility_off_outlined : Icons.visibility_outlined, size: 20),
                    onPressed: () => setState(() => _obscureConfirm = !_obscureConfirm),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),

          // --- SECTION 4: IMAGES & PORTFOLIO ---
          _sectionHeader('4. Banner & Portfolio Upload'),
          const SizedBox(height: 12),
          AppCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Cover / Banner Image', style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w600)),
                const SizedBox(height: 8),
                InkWell(
                  onTap: _pickBanner,
                  borderRadius: BorderRadius.circular(12),
                  child: Container(
                    height: 120,
                    width: double.infinity,
                    decoration: BoxDecoration(
                      color: AppTheme.cream,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: AppTheme.line),
                      image: _bannerFile != null ? DecorationImage(image: FileImage(File(_bannerFile!.path)), fit: BoxFit.cover) : null,
                    ),
                    child: _bannerFile == null
                        ? Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              const Icon(Icons.cloud_upload_outlined, color: AppTheme.primary, size: 32),
                              const SizedBox(height: 6),
                              Text('Tap to select cover image', style: GoogleFonts.inter(fontSize: 13, color: AppTheme.primary, fontWeight: FontWeight.w600)),
                            ],
                          )
                        : Align(
                            alignment: Alignment.topRight,
                            child: IconButton.filled(
                              icon: const Icon(Icons.close_rounded, size: 18),
                              onPressed: () => setState(() => _bannerFile = null),
                            ),
                          ),
                  ),
                ),
                const SizedBox(height: 16),

                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('Portfolio Images (${_portfolioFiles.length}/8)', style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w600)),
                    TextButton.icon(
                      onPressed: _pickPortfolio,
                      icon: const Icon(Icons.add_a_photo_outlined, size: 16),
                      label: const Text('Add Images'),
                    ),
                  ],
                ),
                if (_portfolioFiles.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  SizedBox(
                    height: 90,
                    child: ListView.separated(
                      scrollDirection: Axis.horizontal,
                      itemCount: _portfolioFiles.length,
                      separatorBuilder: (_, _) => const SizedBox(width: 8),
                      itemBuilder: (ctx, i) => Stack(
                        children: [
                          ClipRRect(
                            borderRadius: BorderRadius.circular(10),
                            child: Image.file(File(_portfolioFiles[i].path), width: 90, height: 90, fit: BoxFit.cover),
                          ),
                          Positioned(
                            top: 2,
                            right: 2,
                            child: InkWell(
                              onTap: () => setState(() => _portfolioFiles.removeAt(i)),
                              child: Container(
                                padding: const EdgeInsets.all(3),
                                decoration: const BoxDecoration(color: Colors.black54, shape: BoxShape.circle),
                                child: const Icon(Icons.close, size: 14, color: Colors.white),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 20),

          // --- SECTION 5: AGREEMENTS & SUBMIT ---
          _sectionHeader('5. Terms & Agreements'),
          const SizedBox(height: 12),
          AppCard(
            child: Column(
              children: [
                CheckboxListTile(
                  contentPadding: EdgeInsets.zero,
                  activeColor: AppTheme.primary,
                  value: _agreedAccurate,
                  onChanged: (v) => setState(() => _agreedAccurate = v ?? false),
                  title: Text('I confirm all provided information is accurate.', style: GoogleFonts.inter(fontSize: 13)),
                ),
                CheckboxListTile(
                  contentPadding: EdgeInsets.zero,
                  activeColor: AppTheme.primary,
                  value: _agreedTerms,
                  onChanged: (v) => setState(() => _agreedTerms = v ?? false),
                  title: Text('I agree to Pickabuuu Vendor Terms & Privacy Policy.', style: GoogleFonts.inter(fontSize: 13)),
                ),
                CheckboxListTile(
                  contentPadding: EdgeInsets.zero,
                  activeColor: AppTheme.primary,
                  value: _marketingOptIn,
                  onChanged: (v) => setState(() => _marketingOptIn = v ?? false),
                  title: Text('Receive vendor growth updates & lead alerts via WhatsApp/Email.', style: GoogleFonts.inter(fontSize: 13)),
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),

          PrimaryActionButton(
            label: 'Submit Vendor Application',
            busy: _busy,
            onPressed: (_isFormValid && !_busy) ? _submit : null,
          ),
          const SizedBox(height: 16),
        ],
      ),
    );
  }

  Widget _sectionHeader(String title) {
    return Text(
      title,
      style: GoogleFonts.marcellus(fontSize: 17, fontWeight: FontWeight.w600, color: AppTheme.primary),
    );
  }

  Widget _searchableSelectField({
    required String label,
    required IconData icon,
    required String value,
    required String title,
    required List<String> items,
    required VoidCallback onTap,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w600, color: AppTheme.ink)),
        const SizedBox(height: 6),
        InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(12),
          child: InputDecorator(
            decoration: InputDecoration(
              prefixIcon: Icon(icon, size: 20),
              suffixIcon: const Icon(Icons.arrow_drop_down_rounded, size: 24),
              contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
            ),
            child: Text(
              value,
              style: GoogleFonts.inter(
                fontSize: 14,
                color: value.startsWith('Select') ? AppTheme.ink.withValues(alpha: 0.45) : AppTheme.ink,
              ),
              overflow: TextOverflow.ellipsis,
            ),
          ),
        ),
      ],
    );
  }
}
