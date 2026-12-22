import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import '../services/api_client.dart';
import '../theme/app_theme.dart';
import '../widgets/app_widgets.dart';
import '../widgets/skeleton.dart';

class PublicPlanScreen extends StatefulWidget {
  final String slug;
  const PublicPlanScreen({super.key, required this.slug});

  @override
  State<PublicPlanScreen> createState() => _PublicPlanScreenState();
}

class _PublicPlanScreenState extends State<PublicPlanScreen> {
  final _api = ApiClient.instance;
  Map<String, dynamic>? _data;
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
      final res = await _api.get('/plans/${widget.slug}/public');
      if (!mounted) return;
      setState(() {
        _data = Map<String, dynamic>.from(res);
        _loading = false;
      });
    } catch (e) {
      if (mounted) setState(() { _error = '$e'; _loading = false; });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return Scaffold(
        appBar: const BrandAppBar(),
        body: const Padding(padding: EdgeInsets.all(16), child: SkeletonBlock(hero: true, cards: 3)),
      );
    }
    if (_error != null || _data == null) {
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

    final p = _data!['plan'] as Map<String, dynamic>;
    final tasks = (_data!['tasks'] as List?) ?? [];
    
    final eventName = p['event_name']?.toString();
    final eventType = p['event_type']?.toString() ?? 'Event';
    final date = p['event_date']?.toString();
    final title = (eventName != null && eventName.isNotEmpty) ? eventName : eventType;

    return Scaffold(
      appBar: AppBar(
        title: Text('Shared Plan', style: GoogleFonts.marcellus(fontSize: 18, color: AppTheme.primary)),
        centerTitle: true,
        elevation: 0,
        backgroundColor: Colors.white,
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          BrandPanel(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                const Icon(Icons.celebration, color: AppTheme.cream, size: 40),
                const SizedBox(height: 16),
                Text(title, textAlign: TextAlign.center, style: AppTheme.display(28, color: AppTheme.cream)),
                const SizedBox(height: 8),
                if (date != null)
                  Text(DateFormat('dd MMMM yyyy').format(DateTime.parse(date)), style: GoogleFonts.inter(color: AppTheme.cream.withValues(alpha: 0.8), fontSize: 16)),
                const SizedBox(height: 4),
                Text(p['city']?.toString() ?? '', style: GoogleFonts.inter(color: AppTheme.cream.withValues(alpha: 0.8), fontSize: 16)),
              ],
            ),
          ),
          const SizedBox(height: 24),
          
          Text('Tasks Progress', style: AppTheme.display(20)),
          const SizedBox(height: 16),
          if (tasks.isEmpty)
            const Text('No tasks added yet.')
          else
            ...tasks.map((t) {
              final isDone = t['is_done'] == 1 || t['is_done'] == true;
              return ListTile(
                contentPadding: EdgeInsets.zero,
                leading: Icon(isDone ? Icons.check_circle : Icons.radio_button_unchecked, color: isDone ? AppTheme.primary : AppTheme.line),
                title: Text(t['title']?.toString() ?? '', style: TextStyle(decoration: isDone ? TextDecoration.lineThrough : null, color: isDone ? AppTheme.ink.withValues(alpha: 0.5) : AppTheme.ink)),
              );
            }),
        ],
      ),
    );
  }
}
