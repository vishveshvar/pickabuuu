import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../theme/app_theme.dart';

class LegalScreen extends StatelessWidget {
  final String title;
  final String date;
  final List<Map<String, String>> sections;

  const LegalScreen({
    super.key,
    required this.title,
    required this.date,
    required this.sections,
  });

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
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'PICKABUUU',
                    style: GoogleFonts.inter(
                      fontSize: 10,
                      fontWeight: FontWeight.bold,
                      letterSpacing: 2.5,
                      color: AppTheme.primary.withValues(alpha: 0.6),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Text(
                    title,
                    style: AppTheme.display(32),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Effective: $date',
                    style: GoogleFonts.inter(fontSize: 13, color: AppTheme.ink.withValues(alpha: 0.5)),
                  ),
                  const SizedBox(height: 24),
                  Container(
                    height: 1,
                    width: double.infinity,
                    color: AppTheme.primary.withValues(alpha: 0.1),
                  ),
                ],
              ),
            ),

            // Content
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: sections.map((s) {
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 24),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          s['title']!,
                          style: GoogleFonts.inter(
                            fontSize: 16,
                            fontWeight: FontWeight.w700,
                            color: AppTheme.primary,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          s['content']!,
                          style: GoogleFonts.inter(
                            fontSize: 14,
                            fontWeight: FontWeight.w400,
                            color: AppTheme.ink.withValues(alpha: 0.8),
                            height: 1.6,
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

class LegalContent {
  static const termsSections = [
    {
      'title': '1. Acceptance',
      'content': 'By creating an account or using Pickabuuu, you agree to these Terms and our Privacy Policy. If you do not agree, please do not use the service.'
    },
    {
      'title': '2. Eligibility',
      'content': 'You must be at least 18 years old and able to enter a binding contract under Indian law. Adults may create wishlists on behalf of minors in their care; the adult remains responsible for the content.'
    },
    {
      'title': '3. Your account',
      'content': 'You are responsible for the accuracy of your information and for all activity on your account. Notify us immediately if you suspect unauthorised access.'
    },
    {
      'title': '4. Acceptable use',
      'content': 'You agree not to upload or share content that is unlawful, hateful, defamatory, obscene, infringes intellectual-property rights, promotes self-harm or violence, or solicits gifts of illegal goods or services. You may not impersonate others or misuse the service to harass anyone.'
    },
    {
      'title': '5. Moderation & flagging',
      'content': 'We use automated and manual moderation. We may remove content, suspend or delete accounts that violate these Terms or applicable law. Wishlist messages from guests are visible publicly only after the wishlist owner approves them.'
    },
    {
      'title': '6. User-generated content licence',
      'content': 'You retain ownership of the content you post. You grant Pickabuuu a worldwide, royalty-free licence to host, display, copy and adapt that content solely to operate and improve the service. You are responsible for ensuring you have the rights to anything you upload.'
    },
    {
      'title': '7. Pricing & plans',
      'content': 'Pickabuuu offers a free tier (3 wishlists per year) and paid plans: ₹299 for 3 listings or ₹1,999 for unlimited listings, each valid for one year from purchase. Prices are inclusive of applicable taxes unless stated otherwise. Payments are processed by our payment partner; we do not store your card details.'
    },
    {
      'title': '8. Refunds',
      'content': 'Digital plans are non-refundable once any listing has been used. If a charge was made in error, write to support@pickabuuu.app within 7 days for review.'
    },
    {
      'title': '9. Gift fulfillment',
      'content': 'Pickabuuu is a wishlist tool. We do not sell, ship or guarantee any gifts. All gift transactions, including any monetary contributions or shipping arrangements, happen directly between the wishlist owner and the gifter. We are not party to those transactions.'
    },
    {
      'title': '10. Third-party links',
      'content': 'Wishlists may contain links to third-party stores. We are not responsible for the content, prices, availability or policies of those sites.'
    },
    {
      'title': '11. Termination',
      'content': 'You may delete your account at any time. We may suspend or terminate accounts for violations of these Terms with notice where reasonable.'
    },
    {
      'title': '12. Limitation of liability',
      'content': 'To the maximum extent permitted by law, Pickabuuu\'s total liability for any claim arising from the service is limited to the amount you paid us in the 12 months preceding the claim. We are not liable for indirect, incidental or consequential damages.'
    },
    {
      'title': '13. Governing law & jurisdiction',
      'content': 'These Terms are governed by the laws of India. Courts in Bengaluru, Karnataka shall have exclusive jurisdiction over any disputes.'
    },
    {
      'title': '14. Contact & grievance',
      'content': 'Grievance Officer: support@pickabuuu.app. Acknowledgement within 24 hours; resolution within 15 days.'
    },
  ];

  static const privacySections = [
    {
      'title': '1. Who we are',
      'content': 'Pickabuuu (“we”, “us”) is a wishlist platform that lets people share gift wishes with friends and family for life’s celebrations. This policy explains what personal information we collect, how we use it, and the choices you have. We comply with applicable Indian law including the Information Technology Act, 2000 and the Digital Personal Data Protection Act, 2023 (DPDP Act).'
    },
    {
      'title': '2. Information we collect',
      'content': 'Account data: name, email, phone (optional), city, profile photo. Wishlist content: event details, wish items, photos, messages, links you add. Gifter data: name, email, phone, optional shipping city, gift commitments and messages. Engagement data: page views, RSVP status, cheers (after approval), commitments. Technical data: IP-derived city (hashed), device identifier (for passcode rate-limiting), browser type.'
    },
    {
      'title': '3. How we use your information',
      'content': 'To create, host and display your wishlist on the link you choose. To let gifters commit to items, send notes and request your shipping address (only if you allow it). To send transactional emails (verification, password reset, gift reminders, thank-you nudges). To moderate user-generated content (messages, item descriptions) for harmful, illegal or offensive material. To improve product features and surface relevant gift recommendations.'
    },
    {
      'title': '4. Sharing',
      'content': 'We never sell personal data. We share data only with: (a) infrastructure providers strictly to operate the service (database, email, payments); (b) law enforcement where required by valid Indian law; (c) third parties only with your explicit consent. Wishlist owners control who sees their wishlist via public, unlisted or private (passcode) modes.'
    },
    {
      'title': '5. Storage & security',
      'content': 'Data is hosted on managed infrastructure with encryption in transit and at rest. Access is restricted via role-based permissions and database-level row security. Passcodes for private wishlists are stored as one-way bcrypt hashes; we cannot read them back.'
    },
    {
      'title': '6. Your rights',
      'content': 'You may at any time: access your data, correct inaccuracies, delete your account, or withdraw consent. Email support@pickabuuu.app. We action verified requests within 30 days.'
    },
    {
      'title': '7. Children',
      'content': 'Pickabuuu is not intended for users under 18. Adults may create wishlists on behalf of minors (e.g. baby showers, first birthdays); the adult is the data controller for that content.'
    },
    {
      'title': '8. Cookies & analytics',
      'content': 'We use first-party cookies and local storage strictly to keep you signed in, remember preferences, and rate-limit passcode attempts. We do not run third-party advertising trackers.'
    },
    {
      'title': '9. Grievance Officer (India)',
      'content': 'In line with the Information Technology (Intermediary Guidelines) Rules, 2021, our designated Grievance Officer is reachable at support@pickabuuu.app. Complaints will be acknowledged within 24 hours and resolved within 15 days.'
    },
    {
      'title': '10. Changes',
      'content': 'We will update this page when our practices change and notify account holders by email for material updates.'
    }
  ];

  static const grievanceSections = [
    {
      'title': 'Grievance Officer',
      'content': 'In accordance with the Information Technology (Intermediary Guidelines) Rules, 2021, the name and contact details of the Grievance Officer are provided below.'
    },
    {
      'title': 'Contact Details',
      'content': 'Name: Pickabuuu Legal Team\nEmail: support@pickabuuu.app\nHours: Mon - Fri (10 AM - 6 PM IST)'
    },
    {
      'title': 'Response Time',
      'content': 'We aim to acknowledge your complaint within 24 hours and resolve it within 15 days of receipt.'
    },
  ];
}
