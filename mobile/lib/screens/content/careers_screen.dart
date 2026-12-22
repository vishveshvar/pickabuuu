import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../theme/app_theme.dart';

class CareersScreen extends StatelessWidget {
  const CareersScreen({super.key});

  static const List<Map<String, dynamic>> roles = [
    {
      "title": "Product Designer",
      "type": "Full-time",
      "location": "Chennai / Remote",
      "team": "Product",
      "description": "You will own the end-to-end design of Pickabuuu — from flows and wireframes to the final pixel. We want someone who thinks in systems, sweats the copy, and can tell the difference between a good interaction and a great one. You will work directly with the founder.",
      "requirements": [
        "3+ years of product design experience, ideally in consumer apps",
        "Strong Figma skills — components, auto-layout, prototyping",
        "A portfolio that shows taste, not just skill",
        "Comfortable working independently without a design team beneath you",
        "Bonus: you have used a wishlist, a registry, or a gifting app and had opinions about it",
      ],
    },
    {
      "title": "Full-Stack Engineer",
      "type": "Full-time",
      "location": "Chennai / Remote",
      "team": "Engineering",
      "description": "We are a React + Node.js + MySQL stack. You will build new features, improve performance, and keep things clean. We move fast and ship real things. If you are the kind of engineer who pushes back on bad product decisions, you will fit right in.",
      "requirements": [
        "3+ years building production web applications",
        "Strong with React, TypeScript, and REST APIs",
        "Comfortable with databases — writing queries, thinking about indexes",
        "You ship with care — tests, error states, mobile responsiveness",
        "Bonus: experience with gifting, e-commerce, or consumer fintech",
      ],
    },
    {
      "title": "Growth & Marketing Manager",
      "type": "Full-time",
      "location": "Chennai / Remote",
      "team": "Growth",
      "description": "Pickabuuu is a product that sells itself once people see it — but they have to see it first. You will own acquisition, referrals, partnerships, and content. You understand Indian social behaviour, WhatsApp virality, and the gifting calendar.",
      "requirements": [
        "3+ years in growth, marketing, or community for a consumer product",
        "Strong instincts for organic and earned media over paid",
        "You understand the Indian gifting and celebration context natively",
        "Data-comfortable: you can read a funnel, spot a leak, and fix it",
        "Bonus: you have run a referral or influencer campaign end-to-end",
      ],
    },
    {
      "title": "Customer Success Lead",
      "type": "Full-time",
      "location": "Chennai (preferred)",
      "team": "Operations",
      "description": "You will be the person our users talk to. You handle support, write the FAQs, identify product pain points from real conversations, and translate them into things the team can act on. This role is the connective tissue between our users and our product.",
      "requirements": [
        "1+ year in customer support or success at a startup",
        "Excellent written communication in English and Tamil or Hindi",
        "You enjoy talking to users — not just resolving tickets, actually curious",
        "Comfortable with tools like Intercom, Notion, or similar",
        "Bonus: you have planned or been involved in organising a celebration",
      ],
    },
    {
      "title": "Content Writer & Storyteller",
      "type": "Part-time / Contract",
      "location": "Remote",
      "team": "Brand",
      "description": "We need someone who can write about gifting, Indian celebrations, and relationships in a way that makes people feel something. Blog posts, landing page copy, email flows, social captions. You will shape how Pickabuuu sounds to the world.",
      "requirements": [
        "A portfolio of writing that is clear, warm, and not generic",
        "Understands the emotional context of Indian celebrations",
        "Can write both long-form editorial and short punchy copy",
        "Self-directed — you can take a brief and run with it",
        "Bonus: you have written for a lifestyle, wedding, or gifting brand",
      ],
    },
    {
      "title": "Android / iOS Engineer",
      "type": "Full-time",
      "location": "Remote",
      "team": "Engineering",
      "description": "We are building the Pickabuuu mobile app and want someone who cares deeply about the native experience. Smooth scrolling, smart offline states, push notifications done right. We are not looking for someone to wrap a web view — we want a real mobile engineer.",
      "requirements": [
        "3+ years building native or React Native mobile apps that shipped",
        "Strong understanding of mobile UX patterns — gesture, navigation, states",
        "Experience with push notifications, deep linking, and app store releases",
        "You think about performance and battery impact naturally",
        "Bonus: experience in e-commerce or social apps",
      ],
    },
    {
      "title": "Vendor Partnerships Manager",
      "type": "Full-time",
      "location": "Chennai / Mumbai",
      "team": "Partnerships",
      "description": "Pickabuuu is building a curated vendor directory — photographers, caterers, decorators, planners. You will onboard vendors, manage relationships, and ensure quality. This is a BD and relationship role as much as it is operational.",
      "requirements": [
        "2+ years in partnerships, BD, or account management",
        "Strong network in the events, weddings, or celebrations industry",
        "You are persuasive without being pushy — you build trust quickly",
        "Organised, owns follow-ups, does what you say you will do",
        "Bonus: experience with vendor quality assessment or marketplace curation",
      ],
    },
    {
      "title": "Data Analyst",
      "type": "Part-time / Contract",
      "location": "Remote",
      "team": "Product",
      "description": "We have data and we need someone who knows what to do with it. Help us understand where users drop off, which events drive retention, and what gifters care about most. You will translate numbers into product decisions.",
      "requirements": [
        "2+ years in analytics for a consumer product",
        "Comfortable with SQL and basic BI tools",
        "You ask 'why' before you build a dashboard",
        "Can communicate findings clearly to non-analysts",
        "Bonus: experience with funnel analysis, cohort analysis, or A/B testing",
      ],
    },
    {
      "title": "Social Media Manager",
      "type": "Part-time / Contract",
      "location": "Remote",
      "team": "Brand",
      "description": "Build Pickabuuu's presence across Instagram, YouTube, and WhatsApp. Create content that celebrates Indian occasions beautifully. This is not a post-every-day role — it is a build-something-worth-following role.",
      "requirements": [
        "1+ years managing social for a brand you are proud of",
        "Strong visual instincts — you know what stops the scroll",
        "Bonus: experience growing an audience for a lifestyle or consumer brand",
      ],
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
                    'PICKABUUU · CAREERS',
                    style: GoogleFonts.inter(
                      fontSize: 10,
                      fontWeight: FontWeight.bold,
                      letterSpacing: 2.5,
                      color: AppTheme.cream.withValues(alpha: 0.5),
                    ),
                  ),
                  const SizedBox(height: 20),
                  Text(
                    'Build the future of',
                    textAlign: TextAlign.center,
                    style: AppTheme.display(42, color: AppTheme.cream),
                  ),
                  Text(
                    'gifting.',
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
                    'We are a small, fast-moving team based in Chennai.',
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

            // Open Roles
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24),
              child: Column(
                children: roles.map((role) {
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
                        Text(
                          role['team'].toUpperCase(),
                          style: GoogleFonts.inter(
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                            letterSpacing: 1.5,
                            color: AppTheme.primary,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(role['title'], style: AppTheme.display(24)),
                        const SizedBox(height: 12),
                        Row(
                          children: [
                            const Icon(Icons.location_on_outlined, size: 14, color: AppTheme.primary),
                            const SizedBox(width: 4),
                            Text(role['location'], style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.6))),
                            const SizedBox(width: 16),
                            const Icon(Icons.access_time, size: 14, color: AppTheme.primary),
                            const SizedBox(width: 4),
                            Text(role['type'], style: GoogleFonts.inter(fontSize: 12, color: AppTheme.ink.withValues(alpha: 0.6))),
                          ],
                        ),
                        const SizedBox(height: 20),
                        Text(role['description'], style: GoogleFonts.inter(fontSize: 14, color: AppTheme.ink.withValues(alpha: 0.8), height: 1.5)),
                        const SizedBox(height: 24),
                        SizedBox(
                          width: double.infinity,
                          child: ElevatedButton(
                            onPressed: () {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(content: Text('Please email your resume to careers@pickabuuu.com')),
                              );
                            },
                            style: ElevatedButton.styleFrom(
                              backgroundColor: AppTheme.ink,
                              foregroundColor: Colors.white,
                              elevation: 0,
                              padding: const EdgeInsets.symmetric(vertical: 16),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
                            ),
                            child: Text(
                              'APPLY NOW',
                              style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.bold, letterSpacing: 1.5),
                            ),
                          ),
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
