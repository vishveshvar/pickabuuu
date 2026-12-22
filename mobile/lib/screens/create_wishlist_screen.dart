import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/api_client.dart';
import '../services/wishlist_draft.dart';
import '../models/occasion.dart';
import '../theme/app_theme.dart';
import '../widgets/app_widgets.dart';
import 'signup_screen.dart';

String _fmt(DateTime d) =>
    '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

const _months = ['Jan', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
String _pretty(DateTime d) => '${d.day} ${_months[d.month - 1]} ${d.year}';

IconData _occasionIcon(String value) {
  switch (value) {
    case 'birthday':
    case 'milestone_birthday':
    case 'first_birthday':
      return Icons.cake_outlined;
    case 'wedding':
    case 'engagement':
    case 'reception':
    case 'anniversary':
    case 'valentines':
      return Icons.favorite_outline;
    case 'baby_shower':
    case 'godh_bharai':
    case 'naming':
    case 'annaprashan':
      return Icons.child_friendly_outlined;
    case 'house_warming':
    case 'housewarming':
      return Icons.home_outlined;
    case 'graduation':
      return Icons.school_outlined;
    case 'new_job':
    case 'retirement':
      return Icons.work_outline;
    case 'diwali':
    case 'dhanteras':
    case 'lohri':
      return Icons.local_fire_department_outlined;
    case 'trip':
      return Icons.flight_takeoff;
    default:
      return Icons.celebration_outlined;
  }
}

const _stepTitles = ['Choose your occasion', 'Event details', 'Review your wishlist'];
const _stepSubs = ['What are we celebrating?', 'A few quick details.', 'Make sure everything looks right.'];

class CreateWishlistScreen extends StatefulWidget {
  /// In [guestMode] the user isn't logged in yet: we stash the form as a draft
  /// and send them to sign up. The draft is auto-created after they authenticate.
  final bool guestMode;
  const CreateWishlistScreen({super.key, this.guestMode = false});

  @override
  State<CreateWishlistScreen> createState() => _CreateWishlistScreenState();
}

class _CreateWishlistScreenState extends State<CreateWishlistScreen> {
  int _step = 1;

  List<Occasion> _occasions = [];
  bool _loadingOcc = true;
  String? _occError;

  String _eventType = '';
  String _openGroup = ''; // which accordion group is expanded
  final _custom = TextEditingController();
  final _name = TextEditingController();
  final _message = TextEditingController();
  final _search = TextEditingController();
  DateTime? _eventDate;
  DateTime? _closingDate;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _loadOccasions();
    _search.addListener(() => setState(() {}));
    _message.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _custom.dispose();
    _name.dispose();
    _message.dispose();
    _search.dispose();
    super.dispose();
  }

  Future<void> _loadOccasions() async {
    try {
      final data = await ApiClient.instance.get('/occasions');
      if (!mounted) return;
      setState(() {
        _occasions = (data as List).map((e) => Occasion.fromJson(Map<String, dynamic>.from(e))).toList();
        _openGroup = _groups.isNotEmpty ? _groups.first : '';
        _loadingOcc = false;
      });
    } catch (e) {
      if (mounted) setState(() { _occError = '$e'; _loadingOcc = false; });
    }
  }

  List<String> get _groups {
    final seen = <String>[];
    for (final o in _occasions) {
      if (!seen.contains(o.group)) seen.add(o.group);
    }
    return seen;
  }

  List<Occasion> _inGroup(String group) {
    final q = _search.text.trim().toLowerCase();
    return _occasions.where((o) =>
        o.group == group &&
        (q.isEmpty || o.label.toLowerCase().contains(q) || o.group.toLowerCase().contains(q))).toList();
  }

  Future<void> _pick(bool isEvent) async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: (isEvent ? _eventDate : _closingDate) ?? now.add(const Duration(days: 7)),
      firstDate: now.subtract(const Duration(days: 1)),
      lastDate: now.add(const Duration(days: 730)),
    );
    if (picked == null) return;
    setState(() {
      if (isEvent) {
        _eventDate = picked;
        // Default the closing date to a week after the event if unset.
        _closingDate ??= picked.add(const Duration(days: 7));
      } else {
        _closingDate = picked;
      }
    });
  }

  bool get _canContinue1 => _eventType.isNotEmpty && (_eventType != 'other' || _custom.text.trim().isNotEmpty);
  bool get _canContinue2 => _eventDate != null && _closingDate != null;

  void _snack(String m) {
    if (!mounted) return;
    showAppToast(context, m, isError: true);
  }

  Future<void> _launch() async {
    final payload = {
      'event_type': _eventType,
      if (_eventType == 'other' && _custom.text.trim().isNotEmpty) 'event_type_custom': _custom.text.trim(),
      'event_name': _name.text.trim().isEmpty ? null : _name.text.trim(),
      'event_date': _fmt(_eventDate!),
      'closing_date': _fmt(_closingDate!),
      'wishmaker_message': _message.text.trim().isEmpty ? null : _message.text.trim(),
    };

    // Guest: stash the draft and go sign up — created automatically after auth.
    // Use push (not replace) so "back" returns to this form with entries intact.
    if (widget.guestMode) {
      await WishlistDraft.save(payload);
      if (!mounted) return;
      Navigator.of(context).push(
        MaterialPageRoute(builder: (_) => const SignUpScreen()),
      );
      return;
    }

    setState(() => _saving = true);
    try {
      await ApiClient.instance.post('/wishlists', body: payload);
      if (mounted) {
        showAppToast(context, 'Wishlist created 🎉');
        Navigator.of(context).pop(true);
      }
    } on ApiException catch (e) {
      _snack(e.message);
    } catch (_) {
      _snack('Something went wrong. Please try again.');
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  void _back() {
    if (_step > 1) {
      setState(() => _step--);
    } else {
      Navigator.of(context).maybePop();
    }
  }

  String get _occasionLabel {
    if (_eventType == 'other') return _custom.text.trim().isEmpty ? 'Other' : _custom.text.trim();
    final o = _occasions.where((o) => o.value == _eventType);
    return o.isEmpty ? _eventType : o.first.label;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        leading: IconButton(icon: const Icon(Icons.arrow_back_rounded), onPressed: _back),
        title: Text(widget.guestMode ? 'Make a wishlist' : 'New wishlist'),
      ),
      body: SafeArea(
        child: _loadingOcc
            ? const Center(child: CircularProgressIndicator())
            : _occError != null
                ? Center(child: Padding(padding: const EdgeInsets.all(32), child: Text("Couldn't load occasions.\n$_occError", textAlign: TextAlign.center)))
                : Column(
                    children: [
                      _header(),
                      Expanded(
                        child: _step == 1
                            ? _stepOccasion()
                            : _step == 2
                                ? _stepDetails()
                                : _stepReview(),
                      ),
                      _footer(),
                    ],
                  ),
      ),
    );
  }

  // ── Header (progress + title) ──
  Widget _header() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 8, 20, 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Text('STEP $_step OF 3',
                  style: GoogleFonts.inter(fontSize: 11, letterSpacing: 2, fontWeight: FontWeight.w700, color: AppTheme.accent)),
              const Spacer(),
              Row(
                children: List.generate(3, (i) => Container(
                      margin: const EdgeInsets.only(left: 5),
                      height: 4, width: 26,
                      decoration: BoxDecoration(
                        color: i < _step ? AppTheme.primary : AppTheme.line,
                        borderRadius: BorderRadius.circular(2),
                      ),
                    )),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(_stepTitles[_step - 1], style: AppTheme.display(26)),
          const SizedBox(height: 4),
          Text(_stepSubs[_step - 1], style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink.withValues(alpha: 0.6))),
        ],
      ),
    );
  }

  // ── Step 1: occasion ──
  Widget _stepOccasion() {
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 0, 20, 16),
      children: [
        TextField(
          controller: _search,
          decoration: InputDecoration(
            hintText: 'Search occasion',
            prefixIcon: const Icon(Icons.search, size: 20),
            isDense: true,
          ),
        ),
        const SizedBox(height: 14),
        for (final group in _groups)
          if (_inGroup(group).isNotEmpty) _groupAccordion(group),
        const SizedBox(height: 8),
        if (_eventType == 'other') ...[
          TextField(
            controller: _custom,
            textCapitalization: TextCapitalization.words,
            onChanged: (_) => setState(() {}),
            decoration: const InputDecoration(labelText: 'Name your occasion', hintText: 'e.g. Retirement party'),
          ),
          const SizedBox(height: 16),
        ],
        Container(height: 1, color: AppTheme.line),
        const SizedBox(height: 16),
        TextField(
          controller: _name,
          textCapitalization: TextCapitalization.words,
          decoration: const InputDecoration(
            labelText: 'Give it a name (optional)',
            hintText: "e.g. Priya's 30th Birthday",
          ),
        ),
      ],
    );
  }

  // Collapsible occasion group. While searching, every matching group is forced
  // open; otherwise only [_openGroup] is expanded (accordion — one at a time).
  Widget _groupAccordion(String group) {
    final items = _inGroup(group);
    final searching = _search.text.trim().isNotEmpty;
    final expanded = searching || _openGroup == group;
    final hasSelected = items.any((o) => o.value == _eventType);

    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: expanded ? AppTheme.primary.withValues(alpha: 0.4) : AppTheme.line),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          InkWell(
            onTap: searching ? null : () => setState(() => _openGroup = expanded ? '' : group),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
              child: Row(
                children: [
                  Text(group,
                      style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600, color: AppTheme.ink)),
                  if (hasSelected) ...[
                    const SizedBox(width: 8),
                    Container(height: 7, width: 7, decoration: const BoxDecoration(color: AppTheme.primary, shape: BoxShape.circle)),
                  ],
                  const Spacer(),
                  Text('${items.length}',
                      style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.4))),
                  const SizedBox(width: 6),
                  AnimatedRotation(
                    turns: expanded ? 0.5 : 0,
                    duration: const Duration(milliseconds: 200),
                    child: Icon(Icons.expand_more, color: AppTheme.ink.withValues(alpha: 0.45)),
                  ),
                ],
              ),
            ),
          ),
          AnimatedCrossFade(
            firstChild: const SizedBox(width: double.infinity, height: 0),
            secondChild: Padding(
              padding: const EdgeInsets.fromLTRB(10, 0, 10, 10),
              child: Column(
                children: [
                  for (final o in items)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: _OccasionRow(
                        occ: o,
                        selected: _eventType == o.value,
                        onTap: () => setState(() => _eventType = o.value),
                      ),
                    ),
                ],
              ),
            ),
            crossFadeState: expanded ? CrossFadeState.showSecond : CrossFadeState.showFirst,
            duration: const Duration(milliseconds: 200),
          ),
        ],
      ),
    );
  }

  // ── Step 2: details ──
  Widget _stepDetails() {
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 0, 20, 16),
      children: [
        _dateField('Event date', _eventDate, () => _pick(true), required: true),
        const SizedBox(height: 16),
        _dateField('Wishlist closes on', _closingDate, () => _pick(false), required: true),
        Padding(
          padding: const EdgeInsets.only(top: 6, left: 4),
          child: Text('Default: 7 days after the event.',
              style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.5))),
        ),
        const SizedBox(height: 18),
        TextField(
          controller: _message,
          maxLines: 3,
          maxLength: 500,
          decoration: const InputDecoration(
            labelText: 'A note for your guests (optional)',
            hintText: "So glad you're celebrating with me…",
            alignLabelWithHint: true,
          ),
        ),
      ],
    );
  }

  // ── Step 3: review ──
  Widget _stepReview() {
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 0, 20, 16),
      children: [
        Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: AppTheme.line),
          ),
          clipBehavior: Clip.antiAlias,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Preview header — the occasion at a glance
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(16),
                color: AppTheme.primary.withValues(alpha: 0.05),
                child: Row(
                  children: [
                    Container(
                      height: 48, width: 48,
                      decoration: BoxDecoration(color: AppTheme.primary.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(14)),
                      child: Icon(_occasionIcon(_eventType), size: 22, color: AppTheme.primary),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('OCCASION',
                              style: GoogleFonts.inter(fontSize: 10, letterSpacing: 1.5, fontWeight: FontWeight.w700, color: AppTheme.accent)),
                          const SizedBox(height: 3),
                          Text(_occasionLabel, style: AppTheme.display(20), maxLines: 2, overflow: TextOverflow.ellipsis),
                          if (_name.text.trim().isNotEmpty) ...[
                            const SizedBox(height: 2),
                            Text(_name.text.trim(),
                                style: GoogleFonts.inter(fontSize: 13, color: AppTheme.ink.withValues(alpha: 0.6)),
                                maxLines: 1, overflow: TextOverflow.ellipsis),
                          ],
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              _reviewRow('Event date', _eventDate != null ? _pretty(_eventDate!) : '—'),
              _reviewRow('Wishlist closes on', _closingDate != null ? _pretty(_closingDate!) : '—'),
              if (_message.text.trim().isNotEmpty) _reviewRow('Note for your guests', _message.text.trim()),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: AppTheme.accent.withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: AppTheme.accent.withValues(alpha: 0.25)),
          ),
          child: Row(
            children: [
              Icon(widget.guestMode ? Icons.lock_open_rounded : Icons.stars_rounded, size: 20, color: AppTheme.accent),
              const SizedBox(width: 12),
              Expanded(
                child: Text(
                  widget.guestMode
                      ? "Create your free account and your wishlist goes live instantly — your first one's on us."
                      : '1 credit will be used to launch this wishlist.',
                  style: GoogleFonts.inter(fontSize: 13, height: 1.4, color: AppTheme.ink.withValues(alpha: 0.75)),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  // ── Footer buttons ──
  Widget _footer() {
    return Container(
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 16),
      decoration: BoxDecoration(
        color: AppTheme.cream,
        border: Border(top: BorderSide(color: AppTheme.line)),
      ),
      child: Row(
        children: [
          if (_step > 1)
            TextButton.icon(
              onPressed: _back,
              icon: const Icon(Icons.arrow_back, size: 16),
              label: const Text('Back'),
            ),
          const Spacer(),
          if (_step == 1)
            _primaryBtn('Continue', _canContinue1 ? () => setState(() => _step = 2) : null)
          else if (_step == 2)
            _primaryBtn('Continue', _canContinue2 ? () => setState(() => _step = 3) : null)
          else
            _primaryBtn(widget.guestMode ? 'Sign up & save' : 'Launch', _saving ? null : _launch, busy: _saving),
        ],
      ),
    );
  }

  Widget _primaryBtn(String label, VoidCallback? onTap, {bool busy = false}) {
    return ElevatedButton(
      onPressed: onTap,
      style: ElevatedButton.styleFrom(minimumSize: const Size(150, 52), padding: const EdgeInsets.symmetric(horizontal: 24)),
      child: busy
          ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
          : Row(
              mainAxisSize: MainAxisSize.min,
              children: [Text(label), const SizedBox(width: 8), const Icon(Icons.arrow_forward, size: 17)],
            ),
    );
  }

  Widget _dateField(String label, DateTime? value, VoidCallback onTap, {bool required = false}) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: InputDecorator(
        decoration: InputDecoration(label: required ? _reqLabel(label) : Text(label)),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(value == null ? 'Select a date' : _pretty(value),
                style: TextStyle(color: value == null ? AppTheme.ink.withValues(alpha: 0.4) : AppTheme.ink)),
            Icon(Icons.calendar_today, size: 18, color: AppTheme.ink.withValues(alpha: 0.4)),
          ],
        ),
      ),
    );
  }

  Widget _reqLabel(String label) => RichText(
        text: TextSpan(
          style: GoogleFonts.inter(color: AppTheme.ink.withValues(alpha: 0.7), fontSize: 16),
          children: [TextSpan(text: label), const TextSpan(text: ' *', style: TextStyle(color: Color(0xFFB3261E)))],
        ),
      );

  // A detail line in the review card — small uppercase label above the value,
  // separated by a top divider. Stacking keeps long values from crowding.
  Widget _reviewRow(String label, String value) {
    return Container(
      width: double.infinity,
      decoration: BoxDecoration(border: Border(top: BorderSide(color: AppTheme.line))),
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label.toUpperCase(),
              style: GoogleFonts.inter(fontSize: 10, letterSpacing: 1.2, fontWeight: FontWeight.w600, color: AppTheme.ink.withValues(alpha: 0.45))),
          const SizedBox(height: 4),
          Text(value, style: GoogleFonts.inter(fontSize: 15, fontWeight: FontWeight.w600, color: AppTheme.ink, height: 1.35)),
        ],
      ),
    );
  }
}

class _OccasionRow extends StatelessWidget {
  final Occasion occ;
  final bool selected;
  final VoidCallback onTap;
  const _OccasionRow({required this.occ, required this.selected, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
          decoration: BoxDecoration(
            color: selected ? AppTheme.primary.withValues(alpha: 0.07) : AppTheme.cream.withValues(alpha: 0.5),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: selected ? AppTheme.primary : AppTheme.line, width: selected ? 1.5 : 1),
          ),
          child: Row(
            children: [
              Container(
                height: 34, width: 34,
                decoration: BoxDecoration(
                  color: selected ? AppTheme.primary.withValues(alpha: 0.12) : Colors.white,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(_occasionIcon(occ.value), size: 18, color: selected ? AppTheme.primary : AppTheme.ink.withValues(alpha: 0.55)),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Text(occ.label,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.inter(
                      fontSize: 14,
                      fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                      color: selected ? AppTheme.primary : AppTheme.ink,
                      height: 1.2,
                    )),
              ),
              if (selected) ...[
                const SizedBox(width: 8),
                const Icon(Icons.check_circle_rounded, size: 20, color: AppTheme.primary),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
