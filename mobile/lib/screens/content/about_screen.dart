import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../theme/app_theme.dart';

class AboutScreen extends StatelessWidget {
  const AboutScreen({super.key});

  static const List<String> paragraphs = [
    "Someone we know got three identical gifts at their birthday.",
    "Three. The same one. From three different people who all guessed.",
    "That is not a gifting problem. That is a communication problem. And it has a simple fix.",
    "We built Pickabuuu because India celebrates more than anyone — and deserves a better way to gift.",
    "Birthdays, weddings, baby showers, housewarmings, namings, Diwali, graduations. The calendar never stops. Neither does the generosity. But generosity without direction ends up in the back of a wardrobe with the tags still on.",
    "The Western registries exist. They work for one occasion, in one country, for one kind of shopping.",
    "India needed something different. WhatsApp-first. Every occasion. Any product from anywhere on the internet. Private by default. Built for the way we actually celebrate.",
    "So we built it.",
    "Pickabuuu lets you create a wishlist for any event, share it with one link, and receive exactly what you wanted — while your gifters finally feel confident they got it right.",
    "Everybody wins. The way it should have always worked.",
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.cream,
      appBar: AppBar(
        backgroundColor: AppTheme.cream,
        elevation: 0,
        iconTheme: const IconThemeData(color: AppTheme.ink),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.only(bottom: 60),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Hero
            Container(
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  colors: [Color(0xFF530D18), Color(0xFF3F0A12)], // matching --gradient-ink
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
              ),
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 48),
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Container(height: 1, width: 40, color: AppTheme.accent.withValues(alpha: 0.55)),
                      const SizedBox(width: 12),
                      const Text('♦', style: TextStyle(fontSize: 10, color: AppTheme.accent)),
                      const SizedBox(width: 12),
                      Container(height: 1, width: 40, color: AppTheme.accent.withValues(alpha: 0.55)),
                    ],
                  ),
                  const SizedBox(height: 24),
                  Text(
                    'PICKABUUU · ORIGIN',
                    style: GoogleFonts.inter(
                      fontSize: 10,
                      fontWeight: FontWeight.bold,
                      letterSpacing: 2.5,
                      color: AppTheme.cream.withValues(alpha: 0.5),
                    ),
                  ),
                  const SizedBox(height: 20),
                  Text(
                    'Our',
                    textAlign: TextAlign.center,
                    style: AppTheme.display(42, color: AppTheme.cream),
                  ),
                  Text(
                    'Story.',
                    textAlign: TextAlign.center,
                    style: GoogleFonts.playfairDisplay(
                      fontSize: 42,
                      fontStyle: FontStyle.italic,
                      color: AppTheme.accent,
                      height: 1.1,
                    ),
                  ),
                  const SizedBox(height: 32),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Container(height: 1, width: 40, color: AppTheme.accent.withValues(alpha: 0.55)),
                      const SizedBox(width: 12),
                      const Text('♦', style: TextStyle(fontSize: 10, color: AppTheme.accent)),
                      const SizedBox(width: 12),
                      Container(height: 1, width: 40, color: AppTheme.accent.withValues(alpha: 0.55)),
                    ],
                  ),
                ],
              ),
            ),
            
            const SizedBox(height: 32),

            // Story Body
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24),
              child: Column(
                children: paragraphs.asMap().entries.map((e) {
                  final i = e.key;
                  final para = e.value;
                  
                  TextStyle style;
                  if (i == 0) {
                    style = AppTheme.display(24, color: AppTheme.primary).copyWith(height: 1.3);
                  } else if (i == 1) {
                    style = AppTheme.display(18, color: AppTheme.primary.withValues(alpha: 0.8)).copyWith(height: 1.3);
                  } else if (i == 7) {
                    style = GoogleFonts.playfairDisplay(fontSize: 24, fontStyle: FontStyle.italic, color: AppTheme.primary);
                  } else if (i == 9) {
                    style = GoogleFonts.inter(fontSize: 16, fontWeight: FontWeight.w600, color: AppTheme.ink, height: 1.5);
                  } else {
                    style = GoogleFonts.inter(fontSize: 15, fontWeight: FontWeight.w300, color: AppTheme.ink.withValues(alpha: 0.85), height: 1.6);
                  }

                  return Padding(
                    padding: const EdgeInsets.only(bottom: 24),
                    child: Text(para, textAlign: TextAlign.center, style: style),
                  );
                }).toList(),
              ),
            ),

            // Closing Statement
            const SizedBox(height: 20),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24),
              child: Column(
                children: [
                  Container(
                    margin: const EdgeInsets.symmetric(vertical: 24),
                    height: 1,
                    color: AppTheme.primary.withValues(alpha: 0.2),
                  ),
                  Text(
                    'BUILT IN INDIA · FOR EVERY CELEBRATION',
                    style: GoogleFonts.inter(
                      fontSize: 10,
                      fontWeight: FontWeight.bold,
                      letterSpacing: 2,
                      color: AppTheme.ink.withValues(alpha: 0.5),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'Create a wishlist. Share it. Receive exactly what you love.',
                    textAlign: TextAlign.center,
                    style: AppTheme.display(24, color: AppTheme.primary).copyWith(height: 1.3),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
