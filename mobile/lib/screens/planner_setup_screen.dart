import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';
import '../widgets/app_widgets.dart';

class PlannerSetupScreen extends StatefulWidget {
  const PlannerSetupScreen({super.key});

  @override
  State<PlannerSetupScreen> createState() => _PlannerSetupScreenState();
}

class _PlannerSetupScreenState extends State<PlannerSetupScreen> {
  final _api = ApiClient.instance;
  int _step = 1;
  bool _submitting = false;

  // Form data
  String _eventType = '';
  String _eventName = '';
  DateTime? _eventDate;
  String _city = '';
  String _guestRange = '';
  
  String _venueType = '';
  String _venueName = '';
  bool _hasCatering = false;
  final String _foodPref = '';
  final String _cateringSpread = '';
  String _cateringBudget = '';
  
  String _budget = '';
  final List<String> _services = [];

  final _cityCtrl = TextEditingController();
  final _budgetCtrl = TextEditingController();
  final _cateringBudgetCtrl = TextEditingController();
  final _venueNameCtrl = TextEditingController();
  final _eventNameCtrl = TextEditingController();

  final List<String> _eventTypes = [
    'Wedding', 'Birthday', 'Baby Shower', 'House Warming', 
    'Engagement', 'Anniversary', 'Graduation', 'Naamkaran'
  ];

  final List<String> _guestRanges = [
    '10-50', '50-100', '100-200', '200-500', '500-1000', '1000+'
  ];

  final List<String> _venueTypes = [
    'Hotel/Resort', 'Banquet Hall', 'Farmhouse/Lawn', 'Restaurant', 
    'At Home', 'Temple', 'Not sure yet'
  ];

  final List<Map<String, dynamic>> _serviceOptions = [
    {'label': 'Venues', 'icon': Icons.business},
    {'label': 'Photography & Video', 'icon': Icons.camera_alt},
    {'label': 'Food & Beverage', 'icon': Icons.restaurant},
    {'label': 'Decoration', 'icon': Icons.local_florist},
    {'label': 'Entertainment', 'icon': Icons.music_note},
    {'label': 'Beauty & Wellness', 'icon': Icons.face},
    {'label': 'Mehendi / Henna', 'icon': Icons.brush},
    {'label': 'Gifts & Return Gifts', 'icon': Icons.card_giftcard},
    {'label': 'Stationery & Invitations', 'icon': Icons.mail},
  ];

  void _next() {
    FocusScope.of(context).unfocus();
    if (_step == 1 && _eventType.isEmpty) {
      showAppToast(context, 'Please select an event type', isError: true);
      return;
    }
    if (_step == 2) {
      if (_eventDate == null) {
        showAppToast(context, 'Please select a date', isError: true);
        return;
      }
      if (_cityCtrl.text.trim().isEmpty) {
        showAppToast(context, 'Please enter a city', isError: true);
        return;
      }
      if (_guestRange.isEmpty) {
        showAppToast(context, 'Please select guest count', isError: true);
        return;
      }
      _city = _cityCtrl.text.trim();
      _eventName = _eventNameCtrl.text.trim();
    }
    if (_step == 3) {
      if (_venueType.isEmpty) {
        showAppToast(context, 'Please select venue type', isError: true);
        return;
      }
      _venueName = _venueNameCtrl.text.trim();
      _cateringBudget = _cateringBudgetCtrl.text.trim();
    }
    
    if (_step < 5) {
      setState(() => _step++);
    } else {
      _submit();
    }
  }

  void _back() {
    if (_step > 1) setState(() => _step--);
  }

  Future<void> _submit() async {
    _budget = _budgetCtrl.text.trim();
    setState(() => _submitting = true);
    try {
      await _api.post('/plans', body: {
        'event_type': _eventType,
        if (_eventName.isNotEmpty) 'event_name': _eventName,
        'event_date': DateFormat('yyyy-MM-dd').format(_eventDate!),
        'city': _city,
        'guest_count_range': _guestRange,
        'venue_type': _venueType,
        if (_venueName.isNotEmpty) 'venue_name': _venueName,
        'has_catering': _hasCatering,
        if (_hasCatering && _foodPref.isNotEmpty) 'food_preference': _foodPref,
        if (_hasCatering && _cateringSpread.isNotEmpty) 'catering_spread': _cateringSpread,
        if (_hasCatering && _cateringBudget.isNotEmpty) 'catering_budget': double.tryParse(_cateringBudget),
        if (_budget.isNotEmpty) 'total_budget': double.tryParse(_budget),
        'selected_services': _services,
      });
      if (!mounted) return;
      Navigator.of(context).pop(); 
    } catch (e) {
      if (!mounted) return;
      showAppToast(context, '$e', isError: true);
      setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: BrandAppBar(
        automaticallyImplyLeading: false,
        actions: [
          IconButton(icon: const Icon(Icons.close), onPressed: () => Navigator.of(context).pop()),
        ],
      ),
      body: Column(
        children: [
          // Progress bar
          LinearProgressIndicator(
            value: _step / 5,
            backgroundColor: AppTheme.line,
            color: AppTheme.primary,
            minHeight: 4,
          ),
          const SizedBox(height: 16),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              children: [
                if (_step > 1)
                  IconButton(
                    icon: const Icon(Icons.arrow_back, size: 20),
                    onPressed: _back,
                    padding: EdgeInsets.zero,
                    constraints: const BoxConstraints(),
                  ),
                const SizedBox(width: 8),
                Text('Step $_step of 5', style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.w600, color: AppTheme.primary)),
              ],
            ),
          ),
          
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(24),
              children: [
                if (_step == 1) _buildStep1()
                else if (_step == 2) _buildStep2()
                else if (_step == 3) _buildStep3()
                else if (_step == 4) _buildStep4()
                else if (_step == 5) _buildStep5(),
                
                const SizedBox(height: 32),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppTheme.primary,
                    foregroundColor: AppTheme.cream,
                    minimumSize: const Size(double.infinity, 50),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  onPressed: _submitting ? null : _next,
                  child: _submitting 
                      ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                      : Text(_step == 5 ? 'Create Plan' : 'Continue', style: GoogleFonts.inter(fontWeight: FontWeight.w600, fontSize: 16)),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStep1() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('What are you planning?', style: AppTheme.display(28)),
        const SizedBox(height: 8),
        Text('Select the type of celebration.', style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink.withValues(alpha: 0.6))),
        const SizedBox(height: 24),
        Wrap(
          spacing: 12,
          runSpacing: 12,
          children: _eventTypes.map((type) {
            final sel = _eventType == type;
            return ChoiceChip(
              label: Text(type),
              selected: sel,
              onSelected: (b) => setState(() => _eventType = type),
              selectedColor: AppTheme.primary,
              labelStyle: TextStyle(color: sel ? Colors.white : AppTheme.ink),
              backgroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20), side: BorderSide(color: sel ? AppTheme.primary : AppTheme.line)),
            );
          }).toList(),
        ),
      ],
    );
  }

  Widget _buildStep2() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('The details', style: AppTheme.display(28)),
        const SizedBox(height: 24),
        Text('Event Date', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600)),
        const SizedBox(height: 8),
        InkWell(
          onTap: () async {
            final date = await showDatePicker(
              context: context,
              initialDate: _eventDate ?? DateTime.now().add(const Duration(days: 30)),
              firstDate: DateTime.now(),
              lastDate: DateTime.now().add(const Duration(days: 365 * 3)),
              builder: (context, child) {
                return Theme(
                  data: Theme.of(context).copyWith(
                    colorScheme: const ColorScheme.light(primary: AppTheme.primary),
                  ),
                  child: child!,
                );
              },
            );
            if (date != null) setState(() => _eventDate = date);
          },
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
            decoration: BoxDecoration(
              border: Border.all(color: AppTheme.line),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Row(
              children: [
                Icon(Icons.calendar_today, size: 20, color: AppTheme.ink.withValues(alpha: 0.5)),
                const SizedBox(width: 12),
                Text(_eventDate == null ? 'Select Date' : DateFormat('dd MMM yyyy').format(_eventDate!), 
                  style: TextStyle(color: _eventDate == null ? AppTheme.ink.withValues(alpha: 0.5) : AppTheme.ink, fontSize: 16)),
              ],
            ),
          ),
        ),
        const SizedBox(height: 20),
        Text('City', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600)),
        const SizedBox(height: 8),
        TextField(
          controller: _cityCtrl,
          decoration: InputDecoration(
            hintText: 'e.g. Chennai, Bangalore',
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: AppTheme.line)),
            enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: AppTheme.line)),
            focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: AppTheme.primary)),
            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          ),
        ),
        const SizedBox(height: 20),
        Text('Event Name (Optional)', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600)),
        const SizedBox(height: 8),
        TextField(
          controller: _eventNameCtrl,
          decoration: InputDecoration(
            hintText: 'e.g. Rahul & Neha\'s Wedding',
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: AppTheme.line)),
            enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: AppTheme.line)),
            focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: AppTheme.primary)),
            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          ),
        ),
        const SizedBox(height: 20),
        Text('Guest Count', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600)),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: _guestRanges.map((r) {
            final sel = _guestRange == r;
            return ChoiceChip(
              label: Text(r),
              selected: sel,
              onSelected: (b) => setState(() => _guestRange = r),
              selectedColor: AppTheme.primary,
              labelStyle: TextStyle(color: sel ? Colors.white : AppTheme.ink),
              backgroundColor: Colors.white,
            );
          }).toList(),
        ),
      ],
    );
  }

  Widget _buildStep3() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Venue & Food', style: AppTheme.display(28)),
        const SizedBox(height: 24),
        Text('What kind of venue?', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600)),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: _venueTypes.map((v) {
            final sel = _venueType == v;
            return ChoiceChip(
              label: Text(v),
              selected: sel,
              onSelected: (b) => setState(() => _venueType = v),
              selectedColor: AppTheme.primary,
              labelStyle: TextStyle(color: sel ? Colors.white : AppTheme.ink),
              backgroundColor: Colors.white,
            );
          }).toList(),
        ),
        const SizedBox(height: 24),
        CheckboxListTile(
          contentPadding: EdgeInsets.zero,
          title: Text('Will you have catering?', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600)),
          value: _hasCatering,
          activeColor: AppTheme.primary,
          onChanged: (v) => setState(() => _hasCatering = v ?? false),
        ),
      ],
    );
  }

  Widget _buildStep4() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Services needed', style: AppTheme.display(28)),
        const SizedBox(height: 8),
        Text('What vendors will you need to hire?', style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink.withValues(alpha: 0.6))),
        const SizedBox(height: 24),
        ..._serviceOptions.map((s) {
          final sel = _services.contains(s['label']);
          return CheckboxListTile(
            contentPadding: EdgeInsets.zero,
            title: Row(
              children: [
                Icon(s['icon'], size: 20, color: AppTheme.primary),
                const SizedBox(width: 12),
                Text(s['label']),
              ],
            ),
            value: sel,
            activeColor: AppTheme.primary,
            onChanged: (v) {
              setState(() {
                if (v == true) {
                  _services.add(s['label']);
                } else {
                  _services.remove(s['label']);
                }
              });
            },
          );
        }),
      ],
    );
  }

  Widget _buildStep5() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Overall Budget', style: AppTheme.display(28)),
        const SizedBox(height: 8),
        Text('How much are you planning to spend overall? This helps us create a realistic breakdown.', style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink.withValues(alpha: 0.6))),
        const SizedBox(height: 24),
        TextField(
          controller: _budgetCtrl,
          keyboardType: TextInputType.number,
          style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
          decoration: InputDecoration(
            prefixText: '₹ ',
            prefixStyle: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: AppTheme.ink),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: AppTheme.line)),
            focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: AppTheme.primary)),
            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 20),
          ),
        ),
      ],
    );
  }
}
