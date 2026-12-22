import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:fl_chart/fl_chart.dart';
import 'package:table_calendar/table_calendar.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';
import '../services/vendor_api_client.dart';
import '../services/api_client.dart';
import '../config/app_config.dart';
import '../theme/app_theme.dart';
import 'vendor_subscription_screen.dart';
import 'edit_vendor_profile_screen.dart';
import 'package:dio/dio.dart';
import 'package:image_picker/image_picker.dart';
import 'package:share_plus/share_plus.dart';

class VendorDashboardScreen extends StatefulWidget {
  const VendorDashboardScreen({super.key});

  @override
  State<VendorDashboardScreen> createState() => _VendorDashboardScreenState();
}

class _VendorDashboardScreenState extends State<VendorDashboardScreen> {
  bool _loading = true;
  String? _error;
  
  Map<String, dynamic>? _vendor;
  List<dynamic> _leads = [];

  DateTime _focusedDay = DateTime.now();
  DateTime? _selectedDay;
  String? _editingNote;
  bool _savingNote = false;
  bool _uploadingGallery = false;

  Future<void> _uploadGalleryImage() async {
    final picker = ImagePicker();
    final pickedFile = await picker.pickImage(source: ImageSource.gallery, imageQuality: 70);
    if (pickedFile == null) return;
    
    setState(() => _uploadingGallery = true);
    try {
      final formData = FormData.fromMap({
        'gallery': await MultipartFile.fromFile(pickedFile.path, filename: pickedFile.name),
      });
      await VendorApiClient.instance.put('/vendor/me/upload', body: formData);
      await _loadDashboard();
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Photo added to gallery!')));
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Failed to upload photo.')));
    } finally {
      if (mounted) setState(() => _uploadingGallery = false);
    }
  }

  Future<void> _deleteGalleryImage(int index) async {
    setState(() => _uploadingGallery = true);
    try {
      List<String> urls = [];
      if (_vendor?['gallery_urls'] != null) {
        final raw = _vendor!['gallery_urls'];
        if (raw is String) {
          final decoded = jsonDecode(raw);
          if (decoded is List) urls = decoded.map((e) => e.toString()).toList();
        } else if (raw is List) {
          urls = raw.map((e) => e.toString()).toList();
        }
      }
      
      urls.removeAt(index);
      final updatedData = urls.isEmpty ? null : jsonEncode(urls);
      await VendorApiClient.instance.put('/vendor/me', body: {'gallery_urls': updatedData});
      await _loadDashboard();
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Photo removed.')));
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Failed to remove photo.')));
    } finally {
      if (mounted) setState(() => _uploadingGallery = false);
    }
  }

  @override
  void initState() {
    super.initState();
    _loadDashboard();
  }

  Future<void> _loadDashboard() async {
    try {
      setState(() { _loading = true; _error = null; });
      final vData = await VendorApiClient.instance.get('/vendor-auth/me');
      final lData = await VendorApiClient.instance.get('/vendor/leads?page=1&limit=20');
      
      if (!mounted) return;
      setState(() {
        _vendor = vData is Map ? Map<String, dynamic>.from(vData) : null;
        
        final leadsResponse = lData is Map ? lData['leads'] : (lData is List ? lData : []);
        _leads = leadsResponse is List ? leadsResponse : [];
        // Wallet logic moved to UI builders
        
        _loading = false;
      });
    } on ApiException catch (e) {
      if (mounted) setState(() { _error = e.message; _loading = false; });
    } catch (e) {
      if (mounted) setState(() { _error = 'Could not load dashboard.'; _loading = false; });
    }
  }

  Future<void> _logout() async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Sign out?'),
        content: const Text('Are you sure you want to sign out of the Vendor Portal?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Sign Out', style: TextStyle(color: Colors.red))),
        ],
      ),
    );
    if (ok == true) {
      await VendorApiClient.instance.clearToken();
      if (mounted) Navigator.of(context).pop();
    }
  }



  void _goToSubscription() {
    if (_vendor != null) {
      Navigator.push(
        context, 
        MaterialPageRoute(builder: (_) => VendorSubscriptionScreen(vendor: _vendor!))
      );
    }
  }

  Widget _buildSubscriptionBanner() {
    final quota = _vendor?['free_leads_quota'] ?? 10;
    final used = _vendor?['free_leads_used'] ?? 0;
    final active = _vendor?['subscription_active'] == true;
    final left = (quota - used) > 0 ? (quota - used) : 0;
    
    if (active) return const SizedBox();
    
    if (left > 0) {
      return Container(
        margin: const EdgeInsets.only(bottom: 24),
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: Colors.green.withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: Colors.green.withValues(alpha: 0.2)),
        ),
        child: Row(
          children: [
            const Icon(Icons.star, color: Colors.green),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Free Leads Remaining', style: GoogleFonts.inter(fontWeight: FontWeight.w600, color: Colors.green[800])),
                  Text('You have used $used out of $quota free leads.', style: GoogleFonts.inter(fontSize: 12, color: Colors.green[700])),
                ],
              ),
            ),
            TextButton(
              onPressed: _goToSubscription,
              child: const Text('Subscribe', style: TextStyle(fontWeight: FontWeight.bold)),
            ),
          ],
        ),
      );
    } else {
      return Container(
        margin: const EdgeInsets.only(bottom: 24),
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: Colors.red.withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: Colors.red.withValues(alpha: 0.2)),
        ),
        child: Row(
          children: [
            const Icon(Icons.error_outline, color: Colors.red),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Free Leads Exhausted', style: GoogleFonts.inter(fontWeight: FontWeight.w600, color: Colors.red[800])),
                  Text('Your profile is currently hidden.', style: GoogleFonts.inter(fontSize: 12, color: Colors.red[700])),
                ],
              ),
            ),
            TextButton(
              onPressed: _goToSubscription,
              child: const Text('Subscribe', style: TextStyle(fontWeight: FontWeight.bold, color: Colors.red)),
            ),
          ],
        ),
      );
    }
  }

  Widget _buildVendorHeader() {
    int photosCount = 0;
    try {
      if (_vendor?['gallery_urls'] != null) {
        final urls = jsonDecode(_vendor!['gallery_urls']);
        if (urls is List) photosCount = urls.length;
      }
    } catch (_) {}

    return Container(
      margin: const EdgeInsets.only(bottom: 24),
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF5E0E1B), Color(0xFF3E0912)],
        ),
        borderRadius: BorderRadius.circular(24),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 56, height: 56,
                decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(16)),
                child: _vendor?['banner_url'] != null 
                    ? ClipRRect(borderRadius: BorderRadius.circular(16), child: Image.network(AppConfig.fixUrl(_vendor!['banner_url']), fit: BoxFit.cover))
                    : const Icon(Icons.storefront, color: Colors.white),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${_vendor?['category'] ?? 'Vendor'} • ${_vendor?['city'] ?? 'City'}'.toUpperCase(),
                      style: GoogleFonts.inter(fontSize: 10, color: Colors.white.withValues(alpha: 0.5), letterSpacing: 2, fontWeight: FontWeight.w600),
                    ),
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        Flexible(
                          child: Text(
                            _vendor?['business_name'] ?? 'Your Business',
                            style: AppTheme.display(24).copyWith(color: Colors.white),
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        if (_vendor?['is_verified'] == 1) ...[
                          const SizedBox(width: 8),
                          const Icon(Icons.verified, color: AppTheme.accent, size: 20),
                        ],
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 24),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              _buildHeaderStat('Status', _vendor?['subscription_active'] == true ? 'Active' : 'Inactive', Icons.verified_user),
              _buildHeaderStat('Leads', '${_vendor?['total_leads'] ?? 0}', Icons.people),
              _buildHeaderStat('Views', '${_vendor?['profile_views'] ?? 0}', Icons.visibility),
              _buildHeaderStat('Photos', '$photosCount', Icons.image),
            ],
          )
        ],
      ),
    );
  }

  Widget _buildHeaderStat(String label, String value, IconData icon) {
    return Column(
      children: [
        Container(
          padding: const EdgeInsets.all(8),
          decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(10)),
          child: Icon(icon, color: Colors.white.withValues(alpha: 0.8), size: 18),
        ),
        const SizedBox(height: 8),
        Text(value, style: GoogleFonts.inter(fontSize: 16, color: Colors.white, fontWeight: FontWeight.bold)),
        Text(label.toUpperCase(), style: GoogleFonts.inter(fontSize: 9, color: Colors.white.withValues(alpha: 0.5))),
      ],
    );
  }

  Widget _buildQuickActions() {
    return Container(
      margin: const EdgeInsets.only(bottom: 24),
      child: Row(
        children: [
          Expanded(
            child: _buildActionButton(
              Icons.trending_up,
              'Boost Profile',
              'Get more leads',
              _goToSubscription,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: _buildActionButton(
              Icons.add_photo_alternate_outlined,
              'Add Photos',
              'Update gallery',
              _uploadGalleryImage,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: _buildActionButton(
              Icons.share_outlined,
              'Share Link',
              'Get clients',
              () {
                final vName = _vendor?['business_name'] ?? 'Vendor';
                final vCity = _vendor?['city'] ?? '';
                final vId = _vendor?['id'] ?? '';
                Share.share(
                  'Check out $vName ($vCity) on Pickabuuu: ${AppConfig.webAppUrl}/vendors/$vId',
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildActionButton(IconData icon, String title, String subtitle, VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(16),
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppTheme.line),
        ),
        child: Column(
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(color: AppTheme.primary.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(10)),
              child: Icon(icon, color: AppTheme.primary, size: 20),
            ),
            const SizedBox(height: 8),
            Text(title, style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.bold, color: AppTheme.ink), textAlign: TextAlign.center),
            const SizedBox(height: 2),
            Text(subtitle, style: GoogleFonts.inter(fontSize: 9, color: AppTheme.ink.withValues(alpha: 0.5)), textAlign: TextAlign.center),
          ],
        ),
      ),
    );
  }

  Widget _buildAnalyticsChart() {
    return Container(
      margin: const EdgeInsets.only(bottom: 24),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: AppTheme.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('Performance Analytics', style: AppTheme.display(18)),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(color: AppTheme.accent.withValues(alpha:0.1), borderRadius: BorderRadius.circular(12)),
                child: Text('Last 7 Days', style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.w600, color: AppTheme.accent)),
              )
            ],
          ),
          const SizedBox(height: 24),
          SizedBox(
            height: 180,
            child: LineChart(
              LineChartData(
                gridData: FlGridData(show: false),
                titlesData: FlTitlesData(
                  show: true,
                  rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                  topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
                  bottomTitles: AxisTitles(
                    sideTitles: SideTitles(
                      showTitles: true,
                      reservedSize: 22,
                      interval: 1,
                      getTitlesWidget: (value, meta) {
                        const style = TextStyle(color: Colors.grey, fontWeight: FontWeight.bold, fontSize: 10);
                        Widget text;
                        switch (value.toInt()) {
                          case 0: text = const Text('Mon', style: style); break;
                          case 1: text = const Text('Tue', style: style); break;
                          case 2: text = const Text('Wed', style: style); break;
                          case 3: text = const Text('Thu', style: style); break;
                          case 4: text = const Text('Fri', style: style); break;
                          case 5: text = const Text('Sat', style: style); break;
                          case 6: text = const Text('Sun', style: style); break;
                          default: text = const Text('', style: style); break;
                        }
                        return SideTitleWidget(axisSide: meta.axisSide, space: 4, child: text);
                      },
                    ),
                  ),
                  leftTitles: AxisTitles(
                    sideTitles: SideTitles(
                      showTitles: true,
                      interval: 10,
                      reservedSize: 28,
                      getTitlesWidget: (value, meta) {
                        return Text(value.toInt().toString(), style: const TextStyle(color: Colors.grey, fontSize: 10), textAlign: TextAlign.right);
                      },
                    ),
                  ),
                ),
                borderData: FlBorderData(show: false),
                minX: 0,
                maxX: 6,
                minY: 0,
                maxY: 30, // Dummy max
                lineBarsData: [
                  LineChartBarData(
                    spots: const [
                      FlSpot(0, 5),
                      FlSpot(1, 8),
                      FlSpot(2, 14),
                      FlSpot(3, 12),
                      FlSpot(4, 20),
                      FlSpot(5, 25),
                      FlSpot(6, 18),
                    ],
                    isCurved: true,
                    color: AppTheme.primary,
                    barWidth: 3,
                    isStrokeCapRound: true,
                    dotData: const FlDotData(show: false),
                    belowBarData: BarAreaData(
                      show: true,
                      color: AppTheme.primary.withValues(alpha: 0.15),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }



  Widget _buildGallerySection() {
    List<String> urls = [];
    try {
      if (_vendor?['gallery_urls'] != null) {
        final raw = _vendor!['gallery_urls'];
        if (raw is String) {
          final decoded = jsonDecode(raw);
          if (decoded is List) urls = decoded.map((e) => e.toString()).toList();
        } else if (raw is List) {
          urls = raw.map((e) => e.toString()).toList();
        }
      }
    } catch (_) {}

    if (urls.isEmpty) {
      return Container(
        margin: const EdgeInsets.only(bottom: 24),
        padding: const EdgeInsets.all(24),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(24), border: Border.all(color: AppTheme.line)),
        child: Column(
          children: [
            const Icon(Icons.image, size: 48, color: Colors.grey),
            const SizedBox(height: 12),
            Text('No gallery photos yet.', style: GoogleFonts.inter(color: Colors.grey)),
            const SizedBox(height: 12),
            ElevatedButton.icon(
              onPressed: _uploadingGallery ? null : _uploadGalleryImage,
              icon: _uploadingGallery ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2)) : const Icon(Icons.add_a_photo, size: 16),
              label: const Text('Add Photo'),
            )
          ]
        )
      );
    }

    return Container(
      margin: const EdgeInsets.only(bottom: 24),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: AppTheme.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  const Icon(Icons.image, size: 20, color: AppTheme.primary),
                  const SizedBox(width: 8),
                  Text('Portfolio Gallery', style: AppTheme.display(18)),
                ],
              ),
              if (_uploadingGallery)
                const Padding(
                  padding: EdgeInsets.only(right: 8.0),
                  child: SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2)),
                )
              else
                TextButton.icon(
                  onPressed: urls.length >= 6 ? null : _uploadGalleryImage,
                  icon: const Icon(Icons.add_a_photo, size: 16),
                  label: const Text('Add'),
                )
            ],
          ),
          const SizedBox(height: 16),
          AspectRatio(
            aspectRatio: 4 / 3,
            child: PageView.builder(
              itemCount: urls.length,
              itemBuilder: (context, index) {
                return Stack(
                  fit: StackFit.expand,
                  children: [
                    Container(
                      margin: const EdgeInsets.symmetric(horizontal: 4),
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: AppTheme.line),
                        image: DecorationImage(
                          image: NetworkImage(AppConfig.fixUrl(urls[index])),
                          fit: BoxFit.cover,
                        ),
                      ),
                    ),
                    Positioned(
                      top: 12, right: 12,
                      child: InkWell(
                        onTap: () {
                          showDialog(
                            context: context,
                            builder: (context) => AlertDialog(
                              title: const Text('Delete Photo?'),
                              content: const Text('Are you sure you want to delete this photo from your gallery?'),
                              actions: [
                                TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancel')),
                                TextButton(
                                  onPressed: () {
                                    Navigator.pop(context);
                                    _deleteGalleryImage(index);
                                  }, 
                                  child: const Text('Delete', style: TextStyle(color: Colors.red))
                                ),
                              ],
                            )
                          );
                        },
                        child: Container(
                          padding: const EdgeInsets.all(8),
                          decoration: const BoxDecoration(color: Colors.black54, shape: BoxShape.circle),
                          child: const Icon(Icons.delete, color: Colors.white, size: 18),
                        ),
                      ),
                    )
                  ],
                );
              },
            ),
          ),
          const SizedBox(height: 12),
          Center(
            child: Text(
              'Swipe to view ${urls.length} photos',
              style: GoogleFonts.inter(fontSize: 11, color: AppTheme.ink.withValues(alpha: 0.5)),
            ),
          )
        ],
      ),
    );
  }

  Widget _buildCalendarSection() {
    Map<String, dynamic> availabilityMap = {};
    try {
      if (_vendor?['unavailable_dates'] != null) {
        availabilityMap = jsonDecode(_vendor!['unavailable_dates']);
      }
    } catch (_) {}

    final selectedDayStr = _selectedDay != null ? DateFormat('yyyy-MM-dd').format(_selectedDay!) : null;
    final isBooked = selectedDayStr != null && availabilityMap.containsKey(selectedDayStr);
    
    return Container(
      margin: const EdgeInsets.only(bottom: 24),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: AppTheme.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Your Calendar', style: AppTheme.display(18)),
          const SizedBox(height: 16),
          TableCalendar(
            firstDay: DateTime.utc(2020, 1, 1),
            lastDay: DateTime.utc(2030, 12, 31),
            focusedDay: _focusedDay,
            availableGestures: AvailableGestures.horizontalSwipe,
            enabledDayPredicate: (day) {
              final now = DateTime.now();
              return !day.isBefore(DateTime(now.year, now.month, now.day));
            },
            selectedDayPredicate: (day) => isSameDay(_selectedDay, day),
            onDaySelected: (selectedDay, focusedDay) {
              setState(() {
                if (isSameDay(_selectedDay, selectedDay)) {
                  _selectedDay = null; // toggle off
                } else {
                  _selectedDay = selectedDay;
                  _focusedDay = focusedDay;
                }
                _editingNote = null;
              });
            },
            calendarBuilders: CalendarBuilders(
              defaultBuilder: (context, day, focusedDay) {
                final dayStr = DateFormat('yyyy-MM-dd').format(day);
                if (availabilityMap.containsKey(dayStr)) {
                  return Container(
                    margin: const EdgeInsets.all(6),
                    decoration: BoxDecoration(
                      color: AppTheme.primary.withValues(alpha: 0.1),
                      shape: BoxShape.circle,
                      border: Border.all(color: AppTheme.primary.withValues(alpha: 0.3)),
                    ),
                    child: Center(
                      child: Text('${day.day}', style: const TextStyle(color: AppTheme.primary, fontWeight: FontWeight.bold)),
                    ),
                  );
                }
                return null;
              },
            ),
            headerStyle: const HeaderStyle(
              formatButtonVisible: false,
              titleCentered: true,
            ),
          ),
          if (_selectedDay != null) ...[
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: isBooked ? AppTheme.primary.withValues(alpha: 0.05) : AppTheme.cream,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: isBooked ? AppTheme.primary.withValues(alpha: 0.2) : AppTheme.line)
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(DateFormat('MMM d, yyyy').format(_selectedDay!), style: GoogleFonts.inter(fontWeight: FontWeight.bold, fontSize: 16)),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: isBooked ? AppTheme.primary.withValues(alpha: 0.1) : Colors.white,
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: isBooked ? AppTheme.primary.withValues(alpha: 0.2) : AppTheme.line)
                        ),
                        child: Text(isBooked ? 'Booked' : 'Free', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: isBooked ? AppTheme.primary : AppTheme.ink.withValues(alpha: 0.5))),
                      )
                    ],
                  ),
                  const SizedBox(height: 12),
                  if (_editingNote != null)
                    Column(
                      children: [
                        TextField(
                          autofocus: true,
                          controller: TextEditingController(text: _editingNote)..selection = TextSelection.fromPosition(TextPosition(offset: _editingNote!.length)),
                          onChanged: (val) => _editingNote = val,
                          decoration: const InputDecoration(
                            hintText: 'Event name...',
                            isDense: true,
                            contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                            border: OutlineInputBorder(),
                          ),
                        ),
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            ElevatedButton(
                              onPressed: _savingNote ? null : () async {
                                setState(() => _savingNote = true);
                                try {
                                  final newMap = Map<String, dynamic>.from(availabilityMap);
                                  newMap[selectedDayStr!] = {
                                    'status': 'fully_booked',
                                    'note': _editingNote
                                  };
                                  final updatedData = jsonEncode(newMap);
                                  await VendorApiClient.instance.put('/vendor/me', body: {'unavailable_dates': updatedData});
                                  if (mounted) {
                                    setState(() {
                                      _vendor!['unavailable_dates'] = updatedData;
                                      _editingNote = null;
                                      _savingNote = false;
                                    });
                                    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Event saved!')));
                                  }
                                } catch (e) {
                                  if (mounted) setState(() => _savingNote = false);
                                  if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Failed to save event.')));
                                }
                              },
                              child: _savingNote ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2)) : const Text('Confirm Event'),
                            ),
                            const SizedBox(width: 8),
                            TextButton(onPressed: () => setState(() => _editingNote = null), child: const Text('Cancel')),
                          ],
                        )
                      ],
                    )
                  else if (isBooked)
                    Row(
                      children: [
                        const Icon(Icons.check_circle, color: AppTheme.primary, size: 20),
                        const SizedBox(width: 8),
                        Expanded(child: Text(availabilityMap[selectedDayStr]['note']?.split('(')[0]?.replaceAll('Lead: ', '') ?? "Confirmed Event", style: GoogleFonts.inter(fontWeight: FontWeight.w600))),
                        IconButton(
                          icon: const Icon(Icons.edit, size: 18),
                          onPressed: () => setState(() => _editingNote = availabilityMap[selectedDayStr]['note'] ?? ''),
                        ),
                        IconButton(
                          icon: const Icon(Icons.delete_outline, size: 18, color: Colors.red),
                          onPressed: () async {
                            final newMap = Map<String, dynamic>.from(availabilityMap);
                            newMap.remove(selectedDayStr);
                            final updatedData = newMap.isEmpty ? null : jsonEncode(newMap);
                            await VendorApiClient.instance.put('/vendor/me', body: {'unavailable_dates': updatedData});
                            if (mounted) {
                              setState(() {
                                _vendor!['unavailable_dates'] = updatedData;
                                _selectedDay = null;
                              });
                              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Event removed.')));
                            }
                          },
                        )
                      ],
                    )
                  else
                    SizedBox(
                      width: double.infinity,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.center,
                        children: [
                          Icon(Icons.calendar_month, size: 32, color: AppTheme.ink.withValues(alpha: 0.2)),
                          const SizedBox(height: 8),
                          Text('No events scheduled', style: GoogleFonts.inter(fontWeight: FontWeight.w600, color: AppTheme.ink.withValues(alpha: 0.6))),
                          Text('Enjoy your free day!', style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.4))),
                          const SizedBox(height: 12),
                          OutlinedButton(
                            onPressed: () => setState(() => _editingNote = ''),
                            child: const Text('Mark as Unavailable'),
                          )
                        ],
                      ),
                    )
                ],
              ),
            )
          ]
        ],
      ),
    );
  }

  Widget _buildReviewsSection() {
    return Container(
      margin: const EdgeInsets.only(bottom: 24),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: AppTheme.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Recent Reviews', style: AppTheme.display(18)),
          const SizedBox(height: 16),
          Container(
            padding: const EdgeInsets.all(32),
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: AppTheme.ink.withValues(alpha: 0.03),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppTheme.line, style: BorderStyle.solid),
            ),
            child: Column(
              children: [
                Icon(Icons.star, size: 48, color: AppTheme.ink.withValues(alpha: 0.2)),
                const SizedBox(height: 12),
                Text('No reviews yet', style: GoogleFonts.inter(fontWeight: FontWeight.w600, color: AppTheme.ink.withValues(alpha: 0.5))),
                const SizedBox(height: 4),
                Text('Ask your past clients to review you', style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.4))),
              ],
            ),
          )
        ],
      ),
    );
  }

  Widget _leadItem(Map<String, dynamic> lead) {
    final status = lead['status'] as String? ?? 'locked';
    final name = lead['user_name'] ?? lead['name_masked'] ?? 'Customer Inquiry';
    final eventType = lead['event_type']?.toString().replaceAll('_', ' ').toUpperCase() ?? 'EVENT';
    final eventDate = lead['event_date'] ?? '';
    final createdAt = lead['created_at'] != null ? DateFormat('MMM d, yyyy').format(DateTime.parse(lead['created_at'])) : '';
    final isNew = lead['created_at'] != null ? DateTime.now().difference(DateTime.parse(lead['created_at'])).inHours < 24 : false;
    
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppTheme.line),
        boxShadow: [
          BoxShadow(color: Colors.black.withValues(alpha: 0.02), blurRadius: 10, offset: const Offset(0, 4)),
        ]
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Text(name, style: GoogleFonts.inter(fontWeight: FontWeight.w600, fontSize: 16)),
                  if (isNew) ...[
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                      decoration: BoxDecoration(color: AppTheme.primary.withValues(alpha:0.1), borderRadius: BorderRadius.circular(8)),
                      child: const Text('NEW', style: TextStyle(color: AppTheme.primary, fontSize: 9, fontWeight: FontWeight.bold)),
                    )
                  ]
                ],
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(color: AppTheme.ink.withValues(alpha: 0.05), borderRadius: BorderRadius.circular(8)),
                child: Text(createdAt, style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.w600, color: AppTheme.ink.withValues(alpha: 0.6))),
              )
            ],
          ),
          const SizedBox(height: 12),
          if (status == 'locked')
            Row(
              children: [
                Icon(Icons.phone, size: 14, color: AppTheme.ink.withValues(alpha: 0.4)),
                const SizedBox(width: 4),
                Text('+91 98765 43210', style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.4))),
                const SizedBox(width: 16),
                Icon(Icons.email, size: 14, color: AppTheme.ink.withValues(alpha: 0.4)),
                const SizedBox(width: 4),
                Text('hidden@email.com', style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.4))),
              ],
            )
          else
            Row(
              children: [
                if (lead['user_phone'] != null) ...[
                  Icon(Icons.phone, size: 14, color: AppTheme.primary),
                  const SizedBox(width: 4),
                  Text('${lead['user_phone']}', style: GoogleFonts.inter(fontSize: 13, color: AppTheme.ink)),
                  const SizedBox(width: 16),
                ],
                if (lead['user_email'] != null) ...[
                  Icon(Icons.email, size: 14, color: AppTheme.primary),
                  const SizedBox(width: 4),
                  Expanded(child: Text('${lead['user_email']}', style: GoogleFonts.inter(fontSize: 13, color: AppTheme.ink), overflow: TextOverflow.ellipsis)),
                ]
              ],
            ),
          const SizedBox(height: 16),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  if (eventType.isNotEmpty)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: AppTheme.primary.withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: AppTheme.primary.withValues(alpha: 0.2))
                      ),
                      child: Text(eventType, style: const TextStyle(color: AppTheme.primary, fontSize: 9, fontWeight: FontWeight.bold, letterSpacing: 1)),
                    ),
                  if (eventDate.isNotEmpty) ...[
                    const SizedBox(width: 8),
                    Icon(Icons.calendar_month, size: 14, color: AppTheme.ink.withValues(alpha: 0.5)),
                    const SizedBox(width: 4),
                    Text(eventDate, style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w600, color: AppTheme.ink.withValues(alpha: 0.7))),
                  ]
                ],
              ),
              if (status == 'locked')
                ElevatedButton.icon(
                  onPressed: () {
                    Navigator.push(context, MaterialPageRoute(builder: (_) => VendorSubscriptionScreen(vendor: _vendor!)));
                  },
                  icon: const Icon(Icons.lock, size: 12, color: Colors.white),
                  label: const Text('Unlock', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFFC4933A),
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 0),
                    minimumSize: const Size(0, 28),
                    elevation: 0,
                  ),
                )
            ],
          ),
          if (lead['message'] != null && lead['message'].toString().isNotEmpty) ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: const BoxDecoration(
                border: Border(left: BorderSide(color: AppTheme.primary, width: 2))
              ),
              child: Text('"${lead['message']}"', style: GoogleFonts.inter(fontSize: 12, fontStyle: FontStyle.italic, color: AppTheme.ink.withValues(alpha: 0.7))),
            )
          ],
          if (status == 'unlocked') ...[
            const SizedBox(height: 16),
            Row(
              children: [
                if (lead['user_phone'] != null)
                  InkWell(
                    onTap: () async {
                      final url = Uri.parse('https://wa.me/${lead['user_phone'].toString().replaceAll(RegExp(r'\D'), '')}');
                      if (await canLaunchUrl(url)) {
                        await launchUrl(url);
                      }
                    },
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                      margin: const EdgeInsets.only(right: 12),
                      decoration: BoxDecoration(
                        color: Colors.green.withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(16)
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(Icons.chat, size: 14, color: Colors.green),
                          const SizedBox(width: 6),
                          Text('WhatsApp', style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.green)),
                        ],
                      ),
                    ),
                  ),
                if (eventDate.isNotEmpty)
                  Builder(
                    builder: (context) {
                      Map<String, dynamic> availabilityMap = {};
                      try {
                        if (_vendor?['unavailable_dates'] != null) {
                          availabilityMap = jsonDecode(_vendor!['unavailable_dates']);
                        }
                      } catch (_) {}
                      
                      final isBooked = availabilityMap[eventDate]?['status'] == 'fully_booked';
                      final isPast = DateTime.tryParse(eventDate)?.isBefore(DateTime.now()) ?? false;

                      return InkWell(
                        onTap: () async {
                          if (isBooked) return;
                          
                          try {
                            final newMap = Map<String, dynamic>.from(availabilityMap);
                            newMap[eventDate] = {
                              'status': 'fully_booked',
                              'note': 'Lead: $name'
                            };
                            final updatedData = jsonEncode(newMap);
                            await VendorApiClient.instance.put('/vendor/me', body: {'unavailable_dates': updatedData});
                            
                            if (context.mounted) {
                              setState(() {
                                _vendor!['unavailable_dates'] = updatedData;
                              });
                              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Booking Confirmed! Calendar updated.')));
                            }
                          } catch (e) {
                            if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Failed to confirm booking.')));
                          }
                        },
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                          decoration: BoxDecoration(
                            color: isBooked ? AppTheme.primary.withValues(alpha: 0.1) : AppTheme.primary,
                            borderRadius: BorderRadius.circular(16)
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(isBooked ? Icons.check_circle : Icons.event_available, size: 14, color: isBooked ? AppTheme.primary : Colors.white),
                              const SizedBox(width: 6),
                              Text(isBooked ? (isPast ? 'Completed' : 'Confirmed') : 'Confirm Booking', style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.bold, color: isBooked ? AppTheme.primary : Colors.white)),
                            ],
                          ),
                        ),
                      );
                    }
                  ),
              ],
            )
          ]
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.cream,
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        centerTitle: false,
        title: Row(
          children: [
            const Icon(Icons.storefront_outlined, color: AppTheme.primary, size: 22),
            const SizedBox(width: 8),
            Text('Vendor Dashboard', style: GoogleFonts.inter(color: AppTheme.ink, fontSize: 16, fontWeight: FontWeight.w700)),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.edit, color: AppTheme.primary), 
            onPressed: () async {
              if (_vendor != null) {
                final result = await Navigator.push(
                  context, 
                  MaterialPageRoute(builder: (_) => EditVendorProfileScreen(vendor: _vendor!))
                );
                if (result == true) {
                  _loadDashboard();
                }
              }
            },
            tooltip: 'Edit Profile',
          ),
          IconButton(
            icon: const Icon(Icons.workspace_premium, color: Color(0xFFC4933A)), 
            onPressed: () {
              if (_vendor != null) {
                Navigator.push(
                  context, 
                  MaterialPageRoute(builder: (_) => VendorSubscriptionScreen(vendor: _vendor!))
                );
              }
            },
            tooltip: 'My Subscription',
          ),
          IconButton(icon: const Icon(Icons.logout, color: Colors.redAccent), onPressed: _logout),
        ],
        iconTheme: const IconThemeData(color: AppTheme.ink),
        bottom: PreferredSize(preferredSize: const Size.fromHeight(1), child: Container(color: AppTheme.line, height: 1)),
      ),
      body: RefreshIndicator(
        onRefresh: _loadDashboard,
        child: _loading 
            ? const Center(child: CircularProgressIndicator())
            : _error != null
                ? Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const Icon(Icons.error_outline, size: 48, color: Colors.redAccent),
                        const SizedBox(height: 16),
                        Text(_error!, style: GoogleFonts.inter(color: AppTheme.ink)),
                        const SizedBox(height: 16),
                        ElevatedButton(onPressed: _loadDashboard, child: const Text('Try Again')),
                      ],
                    ),
                  )
                : ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      // Welcome
                      Text('Welcome back,', style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink.withValues(alpha:0.6))),
                      Text(_vendor?['business_name'] ?? 'Vendor', style: AppTheme.display(24)),
                      const SizedBox(height: 16),

                      _buildSubscriptionBanner(),
                      _buildVendorHeader(),
                      _buildQuickActions(),
                      
                      _buildAnalyticsChart(),
                      
                      const SizedBox(height: 8),

                      // Recent Leads
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text('Recent Leads', style: AppTheme.display(20)),
                          Text('${_leads.length} total', style: GoogleFonts.inter(fontSize: 13, color: AppTheme.ink.withValues(alpha:0.6))),
                        ],
                      ),
                      const SizedBox(height: 16),
                      
                      if (_leads.isEmpty)
                        Container(
                          padding: const EdgeInsets.all(32),
                          alignment: Alignment.center,
                          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: AppTheme.line)),
                          child: Column(
                            children: [
                              Icon(Icons.inbox_outlined, size: 48, color: AppTheme.ink.withValues(alpha:0.2)),
                              const SizedBox(height: 12),
                              Text('No leads yet.', style: GoogleFonts.inter(fontWeight: FontWeight.w600, color: AppTheme.ink.withValues(alpha:0.5))),
                            ],
                          ),
                        )
                      else
                        ..._leads.map((l) => _leadItem(l)),

                      const SizedBox(height: 24),
                      _buildCalendarSection(),
                      _buildGallerySection(),
                      _buildReviewsSection(),
                    ],
                  ),
      ),
    );
  }
}
