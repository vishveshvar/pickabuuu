import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../theme/app_theme.dart';

class ReviewsScreen extends StatelessWidget {
  const ReviewsScreen({super.key});

  static const List<Map<String, dynamic>> reviews = [
    {
      "name": "Priya S.",
      "event": "Wedding",
      "rating": 5,
      "body": "Pickabuuu saved my wedding! Instead of getting 5 different blenders and 10 identical wall clocks, we actually got the honeymoon fund contributions and specific home appliances we wanted. The guests loved how easy it was to use via WhatsApp.",
    },
    {
      "name": "Rahul M.",
      "event": "Baby Shower",
      "rating": 5,
      "body": "We used this for our baby's naming ceremony. It felt a bit awkward to ask for gifts at first, but Pickabuuu makes it feel so classy and organized. Everyone knew exactly what we needed for the nursery.",
    },
    {
      "name": "Ananya K.",
      "event": "Housewarming",
      "rating": 4,
      "body": "Great platform. I just pasted Amazon links for all the decor items I wanted, and my friends claimed them instantly. The UI is beautiful and doesn't feel like a cheap registry site.",
    },
    {
      "name": "Karthik V.",
      "event": "Birthday",
      "rating": 5,
      "body": "Finally something built for India. The fact that it doesn't force people to buy from one specific store is the best part. I linked a Zara jacket and someone bought it for my 30th birthday.",
    },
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
          children: [
            // Hero
            Container(
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  colors: [Color(0xFF530D18), Color(0xFF3F0A12)],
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
                    'PICKABUUU · REVIEWS',
                    style: GoogleFonts.inter(
                      fontSize: 10,
                      fontWeight: FontWeight.bold,
                      letterSpacing: 2.5,
                      color: AppTheme.cream.withValues(alpha: 0.5),
                    ),
                  ),
                  const SizedBox(height: 20),
                  Text(
                    'Loved by',
                    textAlign: TextAlign.center,
                    style: AppTheme.display(42, color: AppTheme.cream),
                  ),
                  Text(
                    'hosts.',
                    textAlign: TextAlign.center,
                    style: GoogleFonts.playfairDisplay(
                      fontSize: 42,
                      fontStyle: FontStyle.italic,
                      color: AppTheme.accent,
                      height: 1.1,
                    ),
                  ),
                  const SizedBox(height: 20),
                  Text(
                    'Real stories from real celebrations across India.',
                    textAlign: TextAlign.center,
                    style: GoogleFonts.inter(fontSize: 15, color: AppTheme.cream.withValues(alpha: 0.6)),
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

            // Review List
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24),
              child: Column(
                children: reviews.map((r) {
                  return Container(
                    margin: const EdgeInsets.only(bottom: 24),
                    padding: const EdgeInsets.all(24),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: AppTheme.line),
                      boxShadow: [
                        BoxShadow(
                          color: AppTheme.ink.withValues(alpha: 0.02),
                          blurRadius: 10,
                          offset: const Offset(0, 4),
                        ),
                      ],
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: List.generate(
                            5,
                            (index) => Icon(
                              Icons.star,
                              size: 16,
                              color: index < r['rating'] ? AppTheme.accent : AppTheme.line,
                            ),
                          ),
                        ),
                        const SizedBox(height: 16),
                        Text(
                          r['body'],
                          style: GoogleFonts.inter(
                            fontSize: 14,
                            color: AppTheme.ink.withValues(alpha: 0.8),
                            height: 1.5,
                          ),
                        ),
                        const SizedBox(height: 20),
                        Row(
                          children: [
                            CircleAvatar(
                              radius: 16,
                              backgroundColor: AppTheme.primary.withValues(alpha: 0.1),
                              child: Text(
                                r['name'][0],
                                style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.bold, color: AppTheme.primary),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(r['name'], style: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w600, color: AppTheme.ink)),
                                Text(r['event'], style: GoogleFonts.inter(fontSize: 11, color: AppTheme.ink.withValues(alpha: 0.5))),
                              ],
                            ),
                          ],
                        ),
                      ],
                    ),
                  );
                }).toList(),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
