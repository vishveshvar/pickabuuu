import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:table_calendar/table_calendar.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';
import '../services/api_client.dart';
import '../models/vendor.dart';
import '../theme/app_theme.dart';
import '../widgets/app_widgets.dart';
import '../widgets/skeleton.dart';
import '../config/app_config.dart';

class VendorDetailScreen extends StatefulWidget {
  final String slug;
  const VendorDetailScreen({super.key, required this.slug});

  @override
  State<VendorDetailScreen> createState() => _VendorDetailScreenState();
}

class _VendorDetailScreenState extends State<VendorDetailScreen> {
  final _api = ApiClient.instance;
  Vendor? _v;
  bool _loading = true;
  String? _error;
  bool _requesting = false;
  bool _requested = false;

  DateTime _focusedDay = DateTime.now();
  DateTime? _selectedDay;
  
  TimeOfDay? _startTime;
  TimeOfDay? _endTime;
  String _eventType = 'birthday';
  final TextEditingController _messageController = TextEditingController();

  Map<String, dynamic> _availabilityMap = {};
  List<String> _galleryUrls = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _messageController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    if (mounted) setState(() { _loading = true; _error = null; });
    try {
      final data = await _api.get('/vendors/${widget.slug}');
      if (!mounted) return;
      setState(() {
        _v = Vendor.fromJson(Map<String, dynamic>.from(data as Map));
        _loading = false;
        
        // Parse unavailable dates
        if (_v!.unavailableDates != null && _v!.unavailableDates!.isNotEmpty) {
          try {
            _availabilityMap = jsonDecode(_v!.unavailableDates!);
          } catch (_) {}
        }
        
        // Parse gallery
        if (_v!.galleryUrls != null && _v!.galleryUrls!.isNotEmpty) {
          try {
            final raw = jsonDecode(_v!.galleryUrls!);
            if (raw is List) {
              _galleryUrls = raw.map((e) => e.toString()).toList();
            }
          } catch (_) {}
        }
      });
    } catch (e) {
      if (mounted) setState(() { _error = '$e'; _loading = false; });
    }
  }

  Future<void> _requestContact() async {
    setState(() => _requesting = true);
    try {
      final body = {
        'event_date': _selectedDay != null ? DateFormat('yyyy-MM-dd').format(_selectedDay!) : null,
        'start_time': _startTime != null ? '${_startTime!.hour.toString().padLeft(2, '0')}:${_startTime!.minute.toString().padLeft(2, '0')}:00' : null,
        'end_time': _endTime != null ? '${_endTime!.hour.toString().padLeft(2, '0')}:${_endTime!.minute.toString().padLeft(2, '0')}:00' : null,
        'event_type': _eventType,
        'message': _messageController.text,
      };
      
      final res = await _api.post('/vendors/${_v!.id}/contact', body: body);
      if (!mounted) return;
      
      setState(() => _requested = true);
      if (Navigator.canPop(context)) {
        Navigator.pop(context); // Close bottom sheet if open
      }
      
      final msg = (res is Map ? res['message'] : null)?.toString();
      showAppToast(context, msg ?? "Booking request sent successfully!");
    } on ApiException catch (e) {
      if (e.message.contains('already sent')) {
        setState(() => _requested = true);
        if (Navigator.canPop(context)) Navigator.pop(context);
      }
      if (mounted) showAppToast(context, e.message);
    } catch (_) {
      if (mounted) showAppToast(context, 'Could not send request. Please try again.', isError: true);
    } finally {
      if (mounted) setState(() => _requesting = false);
    }
  }

  void _showBookingSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setSheetState) {
            return Container(
              padding: EdgeInsets.only(
                bottom: MediaQuery.of(context).viewInsets.bottom + 24,
                top: 24, left: 24, right: 24
              ),
              decoration: const BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.vertical(top: Radius.circular(24))
              ),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Request to Book', style: AppTheme.display(20)),
                    const SizedBox(height: 4),
                    Text(_v!.businessName, style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink.withValues(alpha: 0.6))),
                    const SizedBox(height: 24),
                    
                    if (_selectedDay != null) ...[
                      Text('Selected Date', style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.bold, color: AppTheme.ink)),
                      const SizedBox(height: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                        decoration: BoxDecoration(color: AppTheme.cream, borderRadius: BorderRadius.circular(12), border: Border.all(color: AppTheme.line)),
                        child: Row(
                          children: [
                            const Icon(Icons.calendar_month, color: AppTheme.primary, size: 20),
                            const SizedBox(width: 12),
                            Text(DateFormat('EEEE, MMMM d, yyyy').format(_selectedDay!), style: GoogleFonts.inter(fontWeight: FontWeight.w600)),
                          ],
                        ),
                      ),
                      const SizedBox(height: 20),
                    ],

                    Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('Start Time (Optional)', style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.bold, color: AppTheme.ink)),
                              const SizedBox(height: 8),
                              InkWell(
                                onTap: () async {
                                  final time = await showTimePicker(context: context, initialTime: TimeOfDay.now());
                                  if (time != null) setSheetState(() => _startTime = time);
                                },
                                child: Container(
                                  padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 16),
                                  decoration: BoxDecoration(border: Border.all(color: AppTheme.line), borderRadius: BorderRadius.circular(12)),
                                  child: Text(_startTime?.format(context) ?? 'Select Time', style: GoogleFonts.inter()),
                                ),
                              )
                            ],
                          )
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('End Time (Optional)', style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.bold, color: AppTheme.ink)),
                              const SizedBox(height: 8),
                              InkWell(
                                onTap: () async {
                                  final time = await showTimePicker(context: context, initialTime: TimeOfDay.now());
                                  if (time != null) setSheetState(() => _endTime = time);
                                },
                                child: Container(
                                  padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 16),
                                  decoration: BoxDecoration(border: Border.all(color: AppTheme.line), borderRadius: BorderRadius.circular(12)),
                                  child: Text(_endTime?.format(context) ?? 'Select Time', style: GoogleFonts.inter()),
                                ),
                              )
                            ],
                          )
                        ),
                      ],
                    ),
                    const SizedBox(height: 20),

                    Text('Event Type', style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.bold, color: AppTheme.ink)),
                    const SizedBox(height: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      decoration: BoxDecoration(border: Border.all(color: AppTheme.line), borderRadius: BorderRadius.circular(12)),
                      child: DropdownButtonHideUnderline(
                        child: DropdownButton<String>(
                          value: _eventType,
                          isExpanded: true,
                          items: const [
                            DropdownMenuItem(value: 'birthday', child: Text('Birthday')),
                            DropdownMenuItem(value: 'baby_shower', child: Text('Baby Shower')),
                            DropdownMenuItem(value: 'naming_ceremony', child: Text('Naming Ceremony')),
                            DropdownMenuItem(value: 'maternity_shoot', child: Text('Maternity Shoot')),
                            DropdownMenuItem(value: 'anniversary', child: Text('Anniversary')),
                            DropdownMenuItem(value: 'other', child: Text('Other')),
                          ],
                          onChanged: (val) {
                            if (val != null) setSheetState(() => _eventType = val);
                          },
                        ),
                      ),
                    ),
                    const SizedBox(height: 20),

                    Text('Message for Vendor', style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.bold, color: AppTheme.ink)),
                    const SizedBox(height: 8),
                    TextField(
                      controller: _messageController,
                      maxLines: 3,
                      decoration: InputDecoration(
                        hintText: "Hi, I'd like to check your availability...",
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: AppTheme.line)),
                        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: AppTheme.line)),
                        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: AppTheme.primary)),
                      ),
                    ),
                    const SizedBox(height: 32),

                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton(
                        onPressed: _requesting ? null : () {
                          setSheetState(() => _requesting = true);
                          _requestContact();
                        },
                        style: ElevatedButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 16)),
                        child: _requesting
                          ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                          : const Text('Send Booking Request', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                      ),
                    ),
                  ],
                ),
              ),
            );
          }
        );
      }
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.cream,
      appBar: AppBar(title: Text(_v?.businessName ?? 'Vendor'), backgroundColor: Colors.white, elevation: 0),
      body: _loading
          ? const SkeletonList(hero: true, cards: 2)
          : _error != null
              ? ErrorState(message: _error, onRetry: _load)
              : _body(),
    );
  }

  Widget _body() {
    final v = _v!;
    return ListView(
      padding: EdgeInsets.zero,
      children: [
        // Banner
        AspectRatio(
          aspectRatio: 16 / 8,
          child: (v.bannerUrl != null && v.bannerUrl!.isNotEmpty)
              ? Image.network(AppConfig.fixUrl(v.bannerUrl!), fit: BoxFit.cover, errorBuilder: (_, _, _) => _bannerPh())
              : _bannerPh(),
        ),
        
        Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(child: Text(v.businessName, style: AppTheme.display(24))),
                  if (v.isVerified)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(color: AppTheme.accent.withValues(alpha: 0.15), borderRadius: BorderRadius.circular(20)),
                      child: Row(mainAxisSize: MainAxisSize.min, children: [
                        const Icon(Icons.verified, size: 13, color: AppTheme.accent),
                        const SizedBox(width: 4),
                        Text('Verified', style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w600, color: AppTheme.accent)),
                      ]),
                    ),
                ],
              ),
              const SizedBox(height: 6),
              Text(
                [v.category, if (v.subcategory != null && v.subcategory!.isNotEmpty) v.subcategory, if (v.city != null && v.city!.isNotEmpty) v.city].join('  ·  '),
                style: GoogleFonts.inter(fontSize: 13, color: AppTheme.ink.withValues(alpha: 0.6)),
              ),
              if (v.areasServed != null && v.areasServed!.isNotEmpty) ...[
                const SizedBox(height: 4),
                Text('Serves: ${v.areasServed}', style: GoogleFonts.inter(fontSize: 12.5, color: AppTheme.ink.withValues(alpha: 0.55))),
              ],

              const SizedBox(height: 16),
              Row(
                children: [
                  if (v.instagramUrl != null && v.instagramUrl!.isNotEmpty)
                    InkWell(
                      onTap: () => _launchURL(v.instagramUrl!),
                      child: Container(
                        padding: const EdgeInsets.all(8),
                        margin: const EdgeInsets.only(right: 12),
                        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(8), border: Border.all(color: AppTheme.line)),
                        child: const Icon(Icons.camera_alt_outlined, color: AppTheme.primary, size: 20),
                      ),
                    ),
                  if (v.websiteUrl != null && v.websiteUrl!.isNotEmpty)
                    InkWell(
                      onTap: () => _launchURL(v.websiteUrl!),
                      child: Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(8), border: Border.all(color: AppTheme.line)),
                        child: const Icon(Icons.language, color: AppTheme.primary, size: 20),
                      ),
                    ),
                ],
              ),

              if (v.about != null && v.about!.isNotEmpty) ...[
                const SizedBox(height: 24),
                const SectionHeader(label: 'About', title: 'About this vendor'),
                const SizedBox(height: 10),
                Text(v.about!, style: GoogleFonts.inter(fontSize: 14, height: 1.5, color: AppTheme.ink.withValues(alpha: 0.8))),
              ],

              if (_galleryUrls.isNotEmpty) ...[
                const SizedBox(height: 32),
                const SectionHeader(label: 'Portfolio', title: 'Gallery'),
                const SizedBox(height: 16),
                SizedBox(
                  height: 240,
                  child: PageView.builder(
                    itemCount: _galleryUrls.length,
                    itemBuilder: (context, index) {
                      return Container(
                        margin: const EdgeInsets.symmetric(horizontal: 4),
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(16),
                          image: DecorationImage(
                            image: NetworkImage(AppConfig.fixUrl(_galleryUrls[index])),
                            fit: BoxFit.cover
                          )
                        ),
                      );
                    },
                  ),
                ),
                const SizedBox(height: 8),
                Center(child: Text('Swipe to view photos', style: GoogleFonts.inter(fontSize: 11, color: AppTheme.ink.withValues(alpha: 0.5)))),
              ],

              const SizedBox(height: 32),
              const SectionHeader(label: 'Booking', title: 'Live Availability'),
              const SizedBox(height: 16),
              
              Container(
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: AppTheme.line)
                ),
                child: TableCalendar(
                  firstDay: DateTime.now(),
                  lastDay: DateTime.utc(2030, 12, 31),
                  focusedDay: _focusedDay,
                  selectedDayPredicate: (day) => isSameDay(_selectedDay, day),
                  onDaySelected: (selectedDay, focusedDay) {
                    final dayStr = DateFormat('yyyy-MM-dd').format(selectedDay);
                    final isBooked = _availabilityMap[dayStr]?['status'] == 'fully_booked';
                    
                    if (!isBooked) {
                      setState(() {
                        _selectedDay = selectedDay;
                        _focusedDay = focusedDay;
                      });
                    } else {
                      showAppToast(context, 'This date is already booked.');
                    }
                  },
                  calendarBuilders: CalendarBuilders(
                    defaultBuilder: (context, day, focusedDay) {
                      final dayStr = DateFormat('yyyy-MM-dd').format(day);
                      final isBooked = _availabilityMap[dayStr]?['status'] == 'fully_booked';
                      
                      if (isBooked) {
                        return Center(
                          child: Container(
                            width: 32, height: 32,
                            decoration: BoxDecoration(color: Colors.red.withValues(alpha: 0.1), shape: BoxShape.circle),
                            child: Center(child: Text('${day.day}', style: const TextStyle(color: Colors.red, fontWeight: FontWeight.bold))),
                          ),
                        );
                      }
                      return null;
                    },
                  ),
                  headerStyle: const HeaderStyle(formatButtonVisible: false, titleCentered: true),
                ),
              ),

              const SizedBox(height: 32),

              if (!_requested)
                ElevatedButton.icon(
                  onPressed: _showBookingSheet,
                  style: ElevatedButton.styleFrom(minimumSize: const Size(double.infinity, 54)),
                  icon: const Icon(Icons.calendar_month, size: 18),
                  label: const Text('Request to Book'),
                )
              else
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: const Color(0xFF2E7D32).withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: const Color(0xFF2E7D32).withValues(alpha: 0.25)),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.check_circle_rounded, color: Color(0xFF2E7D32), size: 22),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text('Request sent — ${v.businessName} will reach out to you shortly.',
                            style: GoogleFonts.inter(fontSize: 13, height: 1.4, color: AppTheme.ink.withValues(alpha: 0.8))),
                      ),
                    ],
                  ),
                ),
              const SizedBox(height: 8),
              Text('We share your details with the vendor and they follow up — no back-and-forth.',
                  style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.5)), textAlign: TextAlign.center),
            ],
          ),
        ),
      ],
    );
  }

  Widget _bannerPh() => Container(
        color: AppTheme.primary.withValues(alpha: 0.06),
        child: const Center(child: Icon(Icons.storefront_outlined, size: 44, color: AppTheme.primary)),
      );

  Future<void> _launchURL(String urlString) async {
    try {
      final url = Uri.parse(urlString);
      if (await canLaunchUrl(url)) {
        await launchUrl(url);
      } else {
        if (mounted) showAppToast(context, 'Could not open link.');
      }
    } catch (_) {
      if (mounted) showAppToast(context, 'Invalid URL provided.');
    }
  }
}
