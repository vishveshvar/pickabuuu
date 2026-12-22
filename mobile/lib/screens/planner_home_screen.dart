import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import '../services/api_client.dart';
import '../models/plan.dart';
import '../theme/app_theme.dart';
import '../widgets/app_widgets.dart';
import '../widgets/skeleton.dart';
import 'planner_setup_screen.dart';
import 'planner_detail_screen.dart';

class PlannerHomeScreen extends StatefulWidget {
  const PlannerHomeScreen({super.key});

  @override
  State<PlannerHomeScreen> createState() => _PlannerHomeScreenState();
}

class _PlannerHomeScreenState extends State<PlannerHomeScreen> {
  final _api = ApiClient.instance;
  List<Plan> _plans = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    if (mounted) setState(() { _loading = true; _error = null; });
    try {
      final data = await _api.get('/plans');
      if (!mounted) return;
      setState(() {
        _plans = (data as List? ?? []).map((e) => Plan.fromJson(Map<String, dynamic>.from(e))).toList();
        _loading = false;
      });
    } catch (e) {
      if (mounted) setState(() { _error = '$e'; _loading = false; });
    }
  }

  Future<void> _delete(Plan plan) async {
    final conf = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Plan'),
        content: const Text('Are you sure you want to delete this plan? All tasks and guests will be permanently deleted.'),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(false), child: const Text('Cancel')),
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            style: TextButton.styleFrom(foregroundColor: Colors.red),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (conf != true) return;

    if (mounted) setState(() => _plans = _plans.where((p) => p.slug != plan.slug).toList());
    try {
      await _api.delete('/plans/${plan.slug}');
      if (mounted) showAppToast(context, 'Plan deleted');
    } catch (e) {
      if (mounted) showAppToast(context, 'Could not delete plan', isError: true);
      _load();
    }
  }

  IconData _getIcon(String type) {
    switch (type.toLowerCase().replaceAll(' ', '_')) {
      case 'birthday': return Icons.cake_outlined;
      case 'wedding': return Icons.favorite_border;
      case 'baby_shower': return Icons.child_care_outlined;
      case 'house_warming': return Icons.home_outlined;
      case 'graduation': return Icons.school_outlined;
      case 'anniversary': return Icons.star_outline;
      case 'naamkaran': return Icons.auto_awesome;
      case 'seemantham': return Icons.auto_awesome;
      case 'engagement': return Icons.favorite_border;
      default: return Icons.calendar_today_outlined;
    }
  }

  String _daysLabel(String dateStr) {
    try {
      final d = DateTime.parse(dateStr);
      final diff = d.difference(DateTime.now()).inDays;
      if (diff < 0) return 'Past';
      if (diff == 0) return 'Today';
      return '$diff day${diff == 1 ? '' : 's'} to go';
    } catch (_) {
      return '';
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Event Planner', style: GoogleFonts.marcellus(fontSize: 20, color: AppTheme.primary)),
        centerTitle: true,
        elevation: 0,
        backgroundColor: Colors.transparent,
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text('Your Plans', style: AppTheme.display(24)),
                ),
                TextButton.icon(
                  onPressed: () async {
                    await Navigator.of(context).push(MaterialPageRoute(builder: (_) => const PlannerSetupScreen()));
                    _load();
                  },
                  icon: const Icon(Icons.add, size: 18),
                  label: Text('New Plan', style: GoogleFonts.inter(fontWeight: FontWeight.w600, fontSize: 13)),
                  style: TextButton.styleFrom(
                    foregroundColor: AppTheme.primary,
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),

            if (_loading)
              const SkeletonBlock(cards: 3)
            else if (_error != null)
              EmptyState(
                icon: Icons.error_outline,
                title: "Couldn't load plans",
                subtitle: _error!,
                action: OutlinedButton.icon(
                  onPressed: _load,
                  icon: const Icon(Icons.refresh_rounded, size: 18),
                  label: const Text('Try again'),
                ),
              )
            else if (_plans.isEmpty)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 60, horizontal: 24),
                child: Column(
                  children: [
                    Icon(Icons.event_note_outlined, size: 46, color: AppTheme.primary.withValues(alpha: 0.35)),
                    const SizedBox(height: 14),
                    Text('No plans yet', style: AppTheme.display(20)),
                    const SizedBox(height: 6),
                    Text('Start planning your next celebration. It\'s completely free.',
                        textAlign: TextAlign.center, style: TextStyle(color: AppTheme.ink.withValues(alpha: 0.6))),
                    const SizedBox(height: 24),
                    ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppTheme.primary,
                        foregroundColor: AppTheme.cream,
                        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
                      ),
                      onPressed: () async {
                        await Navigator.of(context).push(MaterialPageRoute(builder: (_) => const PlannerSetupScreen()));
                        _load();
                      },
                      icon: const Icon(Icons.add, size: 18),
                      label: Text('Create a Plan', style: GoogleFonts.inter(fontWeight: FontWeight.w600, fontSize: 13)),
                    ),
                  ],
                ),
              )
            else
              ..._plans.map((p) => _PlanCard(
                plan: p,
                icon: _getIcon(p.eventType),
                daysLabel: _daysLabel(p.eventDate),
                onTap: () async {
                  await Navigator.of(context).push(MaterialPageRoute(builder: (_) => PlannerDetailScreen(slug: p.slug)));
                  _load();
                },
                onDelete: () => _delete(p),
              )),
          ],
        ),
      ),
    );
  }
}

class _PlanCard extends StatelessWidget {
  final Plan plan;
  final IconData icon;
  final String daysLabel;
  final VoidCallback onTap;
  final VoidCallback onDelete;

  const _PlanCard({
    required this.plan,
    required this.icon,
    required this.daysLabel,
    required this.onTap,
    required this.onDelete,
  });

  @override
  Widget build(BuildContext context) {
    final pct = (plan.totalTasks != null && plan.totalTasks! > 0)
        ? ((plan.doneTasks ?? 0) / plan.totalTasks! * 100).round()
        : 0;
        
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: onTap,
          child: Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppTheme.line),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      height: 44,
                      width: 44,
                      decoration: BoxDecoration(
                        color: AppTheme.primary.withValues(alpha: 0.08),
                        shape: BoxShape.circle,
                        border: Border.all(color: AppTheme.primary.withValues(alpha: 0.1)),
                      ),
                      child: Icon(icon, color: AppTheme.primary, size: 22),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            plan.eventName != null && plan.eventName!.isNotEmpty ? plan.eventName! : plan.eventType,
                            style: AppTheme.display(18),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                          const SizedBox(height: 4),
                          Row(
                            children: [
                              const Icon(Icons.location_on_outlined, size: 14, color: AppTheme.primary),
                              const SizedBox(width: 4),
                              Text(plan.city, style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.7))),
                              const SizedBox(width: 12),
                              const Icon(Icons.people_alt_outlined, size: 14, color: AppTheme.primary),
                              const SizedBox(width: 4),
                              Text(plan.guestCountRange, style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.7))),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text(
                            '${DateFormat('d MMM yyyy').format(DateTime.parse(plan.eventDate))}  ·  $daysLabel',
                            style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.6)),
                          ),
                        ],
                      ),
                    ),
                    PopupMenuButton<String>(
                      icon: const Icon(Icons.more_vert, size: 20, color: AppTheme.ink),
                      padding: EdgeInsets.zero,
                      onSelected: (val) {
                        if (val == 'delete') onDelete();
                      },
                      itemBuilder: (ctx) => [
                        PopupMenuItem(
                          value: 'delete',
                          child: Row(
                            children: [
                              const Icon(Icons.delete_outline, size: 18, color: Color(0xFFB3261E)),
                              const SizedBox(width: 8),
                              Text('Delete', style: GoogleFonts.inter(fontSize: 14, color: const Color(0xFFB3261E))),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
                
                if (plan.totalTasks != null && plan.totalTasks! > 0) ...[
                  const SizedBox(height: 16),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('${plan.doneTasks ?? 0} of ${plan.totalTasks} tasks done', style: GoogleFonts.inter(fontSize: 11, color: AppTheme.ink.withValues(alpha: 0.6))),
                      Text('$pct%', style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w600, color: AppTheme.ink.withValues(alpha: 0.6))),
                    ],
                  ),
                  const SizedBox(height: 6),
                  LinearProgressIndicator(
                    value: plan.totalTasks! > 0 ? (plan.doneTasks ?? 0) / plan.totalTasks! : 0,
                    backgroundColor: AppTheme.line,
                    color: AppTheme.primary,
                    minHeight: 6,
                    borderRadius: BorderRadius.circular(3),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}
