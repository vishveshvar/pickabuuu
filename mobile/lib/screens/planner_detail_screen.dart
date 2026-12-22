import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/api_client.dart';
import '../models/plan.dart';
import '../theme/app_theme.dart';
import '../widgets/app_widgets.dart';
import '../widgets/skeleton.dart';
import 'public_plan_screen.dart';

class PlannerDetailScreen extends StatefulWidget {
  final String slug;
  const PlannerDetailScreen({super.key, required this.slug});

  @override
  State<PlannerDetailScreen> createState() => _PlannerDetailScreenState();
}

class _PlannerDetailScreenState extends State<PlannerDetailScreen> with SingleTickerProviderStateMixin {
  final _api = ApiClient.instance;
  Plan? _plan;
  List<PlanTask> _tasks = [];
  List<PlanGuest> _guests = [];
  bool _loading = true;
  String? _error;
  late TabController _tabCtrl;

  final _newTaskCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _tabCtrl = TabController(length: 4, vsync: this);
    _load();
  }

  Future<void> _load() async {
    if (mounted) setState(() { _loading = true; _error = null; });
    try {
      final data = await _api.get('/plans/${widget.slug}');
      if (!mounted) return;
      setState(() {
        _plan = Plan.fromJson(Map<String, dynamic>.from(data['plan']));
        _tasks = (data['tasks'] as List? ?? []).map((e) => PlanTask.fromJson(Map<String, dynamic>.from(e))).toList();
        _guests = (data['guests'] as List? ?? []).map((e) => PlanGuest.fromJson(Map<String, dynamic>.from(e))).toList();
        _loading = false;
      });
    } catch (e) {
      if (mounted) setState(() { _error = '$e'; _loading = false; });
    }
  }

  Future<void> _toggleTask(PlanTask task) async {
    final updated = !task.isDone;
    setState(() {
      _tasks = _tasks.map((t) => t.id == task.id ? PlanTask(
        id: t.id, title: t.title, dueBucket: t.dueBucket, category: t.category,
        cost: t.cost, isCustom: t.isCustom, isDone: updated,
      ) : t).toList();
    });
    try {
      await _api.put('/plans/${widget.slug}/tasks/${task.id}', body: {'is_done': updated});
    } catch (e) {
      // Revert on error
      setState(() {
        _tasks = _tasks.map((t) => t.id == task.id ? PlanTask(
          id: t.id, title: t.title, dueBucket: t.dueBucket, category: t.category,
          cost: t.cost, isCustom: t.isCustom, isDone: !updated,
        ) : t).toList();
      });
      if (mounted) showAppToast(context, 'Failed to update task', isError: true);
    }
  }

  Future<void> _addTask() async {
    if (_newTaskCtrl.text.trim().isEmpty) return;
    try {
      await _api.post('/plans/${widget.slug}/tasks', body: {
        'title': _newTaskCtrl.text.trim(),
        'due_bucket': 'Anytime',
      });
      _newTaskCtrl.clear();
      _load();
    } catch (e) {
      if (mounted) showAppToast(context, 'Failed to add task', isError: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return Scaffold(
        appBar: BrandAppBar(actions: [IconButton(icon: const Icon(Icons.share), onPressed: () {})]),
        body: const Padding(padding: EdgeInsets.all(16), child: SkeletonBlock(cards: 4)),
      );
    }
    if (_error != null || _plan == null) {
      return Scaffold(
        appBar: const BrandAppBar(),
        body: EmptyState(
          icon: Icons.error_outline,
          title: "Couldn't load plan",
          subtitle: _error ?? 'Unknown error',
          action: OutlinedButton.icon(onPressed: _load, icon: const Icon(Icons.refresh), label: const Text('Retry')),
        ),
      );
    }

    final p = _plan!;
    final doneCount = _tasks.where((t) => t.isDone).length;
    final totalCount = _tasks.length;
    final pct = totalCount > 0 ? (doneCount / totalCount * 100).round() : 0;

    return Scaffold(
      appBar: AppBar(
        title: Text(p.eventName != null && p.eventName!.isNotEmpty ? p.eventName! : p.eventType, 
          style: GoogleFonts.marcellus(fontSize: 18, color: AppTheme.primary)),
        centerTitle: true,
        elevation: 0,
        backgroundColor: Colors.white,
        actions: [
          IconButton(
            icon: const Icon(Icons.share, color: AppTheme.primary),
            onPressed: () {
              Navigator.of(context).push(MaterialPageRoute(builder: (_) => PublicPlanScreen(slug: p.slug)));
            },
          ),
        ],
        bottom: TabBar(
          controller: _tabCtrl,
          isScrollable: true,
          labelColor: AppTheme.primary,
          unselectedLabelColor: AppTheme.ink.withValues(alpha: 0.5),
          indicatorColor: AppTheme.primary,
          tabs: const [
            Tab(text: 'Tasks'),
            Tab(text: 'Budget'),
            Tab(text: 'Guests'),
            Tab(text: 'Vendors'),
          ],
        ),
      ),
      body: TabBarView(
        controller: _tabCtrl,
        children: [
          _buildTasksTab(pct, doneCount, totalCount),
          _buildBudgetTab(),
          _buildGuestsTab(),
          _buildVendorsTab(),
        ],
      ),
    );
  }

  Widget _buildTasksTab(int pct, int doneCount, int totalCount) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        if (totalCount > 0) ...[
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(color: AppTheme.primary.withValues(alpha: 0.05), borderRadius: BorderRadius.circular(16)),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('Progress', style: GoogleFonts.inter(fontWeight: FontWeight.w600, color: AppTheme.primary)),
                    Text('$pct%', style: GoogleFonts.inter(fontWeight: FontWeight.w600, color: AppTheme.primary)),
                  ],
                ),
                const SizedBox(height: 8),
                LinearProgressIndicator(
                  value: totalCount > 0 ? (doneCount / totalCount) : 0,
                  backgroundColor: AppTheme.primary.withValues(alpha: 0.1),
                  color: AppTheme.primary,
                  minHeight: 8,
                  borderRadius: BorderRadius.circular(4),
                ),
                const SizedBox(height: 8),
                Text('$doneCount of $totalCount tasks completed', style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.6))),
              ],
            ),
          ),
          const SizedBox(height: 24),
        ],
        
        Row(
          children: [
            Expanded(
              child: TextField(
                controller: _newTaskCtrl,
                decoration: InputDecoration(
                  hintText: 'Add a new task...',
                  filled: true,
                  fillColor: Colors.white,
                  contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: AppTheme.line)),
                  enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: AppTheme.line)),
                ),
              ),
            ),
            const SizedBox(width: 8),
            IconButton(
              onPressed: _addTask,
              icon: const Icon(Icons.add, color: Colors.white),
              style: IconButton.styleFrom(backgroundColor: AppTheme.primary, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))),
            )
          ],
        ),
        const SizedBox(height: 24),

        if (_tasks.isEmpty)
          const EmptyState(icon: Icons.checklist, title: 'No tasks', subtitle: 'Add a task to get started.')
        else
          ..._tasks.map((t) => CheckboxListTile(
            title: Text(t.title, style: TextStyle(decoration: t.isDone ? TextDecoration.lineThrough : null, color: t.isDone ? AppTheme.ink.withValues(alpha: 0.5) : AppTheme.ink)),
            subtitle: t.dueBucket.isNotEmpty ? Text(t.dueBucket, style: TextStyle(fontSize: 11, color: AppTheme.ink.withValues(alpha: 0.5))) : null,
            value: t.isDone,
            activeColor: AppTheme.primary,
            onChanged: (v) => _toggleTask(t),
            contentPadding: EdgeInsets.zero,
            controlAffinity: ListTileControlAffinity.leading,
          )),
      ],
    );
  }

  Widget _buildBudgetTab() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        if (_plan?.totalBudget != null) ...[
          Text('Total Budget', style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.w600, color: AppTheme.ink.withValues(alpha: 0.6))),
          Text('₹${_plan!.totalBudget!.toStringAsFixed(0)}', style: AppTheme.display(32)),
          const SizedBox(height: 24),
        ],
        const EmptyState(
          icon: Icons.account_balance_wallet_outlined,
          title: 'Budget Planner',
          subtitle: 'Interactive budget breakdown coming soon in the next update.',
        ),
      ],
    );
  }

  Widget _buildGuestsTab() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text('Guest List (${_guests.length})', style: AppTheme.display(20)),
            TextButton.icon(
              onPressed: () {},
              icon: const Icon(Icons.add, size: 16),
              label: const Text('Add Guest'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        if (_guests.isEmpty)
          const EmptyState(
            icon: Icons.people_outline,
            title: 'No guests yet',
            subtitle: 'Start building your guest list.',
          )
        else
          ..._guests.map((g) => ListTile(
            contentPadding: EdgeInsets.zero,
            leading: CircleAvatar(backgroundColor: AppTheme.primary.withValues(alpha: 0.1), child: Text(g.name[0].toUpperCase(), style: const TextStyle(color: AppTheme.primary))),
            title: Text(g.name),
            subtitle: Text(g.rsvpStatus, style: TextStyle(color: AppTheme.accent)),
          )),
      ],
    );
  }

  Widget _buildVendorsTab() {
    return const Center(
      child: EmptyState(
        icon: Icons.storefront_outlined,
        title: 'Saved Vendors',
        subtitle: 'Vendors you shortlist from the directory will appear here.',
      ),
    );
  }
}
