import 'package:flutter/material.dart';
import '../theme/app_theme.dart';

/// A single grey placeholder box.
class SkeletonBox extends StatelessWidget {
  final double? width;
  final double height;
  final double radius;
  const SkeletonBox({super.key, this.width, this.height = 14, this.radius = 8});

  @override
  Widget build(BuildContext context) => Container(
        width: width,
        height: height,
        decoration: BoxDecoration(
          color: AppTheme.ink.withValues(alpha: 0.08),
          borderRadius: BorderRadius.circular(radius),
        ),
      );
}

/// Gently fades its child in and out — the shimmer for skeleton layouts.
class _Pulse extends StatefulWidget {
  final Widget child;
  const _Pulse({required this.child});

  @override
  State<_Pulse> createState() => _PulseState();
}

class _PulseState extends State<_Pulse> with SingleTickerProviderStateMixin {
  late final AnimationController _c;

  @override
  void initState() {
    super.initState();
    _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 950))..repeat(reverse: true);
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => FadeTransition(
        opacity: Tween<double>(begin: 0.45, end: 1.0).animate(CurvedAnimation(parent: _c, curve: Curves.easeInOut)),
        child: widget.child,
      );
}

/// A card-shaped placeholder (avatar + two lines) matching list/discover cards.
class SkeletonCard extends StatelessWidget {
  const SkeletonCard({super.key});

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: AppTheme.line),
        ),
        child: Row(
          children: const [
            SkeletonBox(width: 52, height: 52, radius: 16),
            SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  SkeletonBox(width: 170, height: 15),
                  SizedBox(height: 9),
                  SkeletonBox(width: 110, height: 12),
                ],
              ),
            ),
          ],
        ),
      );
}

/// A tall rounded block for hero panels.
class SkeletonHero extends StatelessWidget {
  final double height;
  const SkeletonHero({super.key, this.height = 190});

  @override
  Widget build(BuildContext context) => SkeletonBox(width: double.infinity, height: height, radius: 24);
}

/// Scrollable full-body skeleton (optional hero + N cards). Works inside a
/// RefreshIndicator because it's a ListView.
class SkeletonList extends StatelessWidget {
  final int cards;
  final bool hero;
  const SkeletonList({super.key, this.cards = 4, this.hero = false});

  @override
  Widget build(BuildContext context) => _Pulse(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
          children: [
            if (hero) ...[const SkeletonHero(), const SizedBox(height: 20)],
            for (int i = 0; i < cards; i++) ...[
              const SkeletonCard(),
              const SizedBox(height: 12),
            ],
          ],
        ),
      );
}

/// Non-scrolling skeleton block for embedding inside an existing list.
class SkeletonBlock extends StatelessWidget {
  final int cards;
  final bool hero;
  const SkeletonBlock({super.key, this.cards = 2, this.hero = false});

  @override
  Widget build(BuildContext context) => _Pulse(
        child: Column(
          children: [
            if (hero) ...[const SkeletonHero(), const SizedBox(height: 16)],
            for (int i = 0; i < cards; i++) ...[
              const SkeletonCard(),
              const SizedBox(height: 12),
            ],
          ],
        ),
      );
}
