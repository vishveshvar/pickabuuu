import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../theme/app_theme.dart';

class BlogScreen extends StatelessWidget {
  const BlogScreen({super.key});

  static const List<Map<String, dynamic>> posts = [
    {
      "title": "How to Create the Perfect Wedding Wishlist in India",
      "date": "Jan 15, 2025",
      "category": "Weddings",
      "snippet": "A wedding wishlist is no longer a Western concept, it is becoming the most graceful way for Indian couples to guide their guests. Here is how to do it right.",
      "readTime": 6,
      "image": "assets/images/blog/post_1.jpg",
    },
    {
      "title": "Diwali Gift Guide 2025: Thoughtful Ideas for Every Budget",
      "date": "Jan 28, 2025",
      "category": "Occasions",
      "snippet": "Diwali is India's grandest season of giving. This year, move beyond the dry fruit hamper and discover gifts that genuinely delight, for every relationship and budget.",
      "readTime": 5,
      "image": "assets/images/blog/post_2.jpg",
    },
    {
      "title": "The Art of Gifting: Why a Wishlist Is the New Shagun",
      "date": "Feb 10, 2025",
      "category": "Culture",
      "snippet": "Shagun has always been about auspicious giving, a blessed amount, a heartfelt gesture. The digital wishlist is not a departure from this tradition. It is its evolution.",
      "readTime": 7,
      "image": "assets/images/blog/post_3.jpg",
    },
    {
      "title": "Birthday Wishlist Ideas That Actually Get You What You Want",
      "date": "Feb 22, 2025",
      "category": "Birthdays",
      "snippet": "Stop receiving gifts you will never use. A birthday wishlist, shared with grace, is the most generous thing you can do for the people who love you.",
      "readTime": 5,
      "image": "assets/images/blog/post_4.jpg",
    },
    {
      "title": "Group Gifting in India: How to Pool Money Without the Awkwardness",
      "date": "Mar 05, 2025",
      "category": "Tips",
      "snippet": "The idea is simple: five friends contribute ₹2,000 each and buy something truly meaningful. The execution, however, often devolves into weeks of WhatsApp follow-ups.",
      "readTime": 6,
      "image": "assets/images/blog/post_5.jpg",
    },
    {
      "title": "Baby Shower Wishlist: The New Parent's Complete Guide",
      "date": "Mar 18, 2025",
      "category": "Baby Showers",
      "snippet": "A new baby arrives with an overwhelming list of needs. A well-crafted baby shower wishlist helps you receive exactly what you need: and nothing you will never use.",
      "readTime": 6,
      "image": "assets/images/blog/post_6.jpg",
    },
    {
      "title": "Housewarming Gift Ideas for the Modern Indian Home",
      "date": "Apr 01, 2025",
      "category": "Housewarmings",
      "snippet": "A new home in India is a milestone of profound significance. The gifts that mark it should be equally considered, neither too conventional nor too foreign.",
      "readTime": 5,
      "image": "assets/images/blog/post_7.jpg",
    },
    {
      "title": "Why Experience Gifts Are Trending at Indian Celebrations",
      "date": "Apr 15, 2025",
      "category": "Trends",
      "snippet": "As Indian homes become better furnished and wardrobes more complete, the question 'what do they need?' increasingly has only one honest answer: an experience.",
      "readTime": 5,
      "image": "assets/images/blog/post_8.jpg",
    },
    {
      "title": "The Etiquette of Wishlist Sharing in Indian Culture",
      "date": "Apr 28, 2025",
      "category": "Culture",
      "snippet": "There is a right way and a wrong way to share a wishlist in India. The difference lies entirely in tone, timing, and who you share it with.",
      "readTime": 6,
      "image": "assets/images/blog/post_9.jpg",
    },
    {
      "title": "Eid Gift Ideas: Meaningful Presents for Your Loved Ones",
      "date": "May 10, 2025",
      "category": "Occasions",
      "snippet": "Eid is a celebration of gratitude, community, and generosity. The gifts you give should reflect all three: chosen with care, offered with joy.",
      "readTime": 5,
      "image": "assets/images/blog/post_10.jpg",
    },
    {
      "title": "How to Write the Perfect Thank-You Note After a Gift",
      "date": "May 22, 2025",
      "category": "Tips",
      "snippet": "A thank-you note is not a formality. It is the final act of a gifting exchange, the moment that transforms a transaction into a lasting memory.",
      "readTime": 4,
      "image": "assets/images/blog/post_11.jpg",
    },
    {
      "title": "Anniversary Wishlist Guide: Celebrating Every Milestone",
      "date": "Jun 05, 2025",
      "category": "Anniversaries",
      "snippet": "Every anniversary marks a year of choosing each other. The gifts that honour this should be equally intentional, neither generic nor forgotten.",
      "readTime": 5,
      "image": "assets/images/blog/post_12.jpg",
    },
    {
      "title": "Naming Ceremony Gifting: Traditions and Modern Touches",
      "date": "Jun 18, 2025",
      "category": "Occasions",
      "snippet": "The naming ceremony: naamkaran in Hindu tradition, aqiqah in Islamic practice, is one of a child's first formal introductions to the world. Gift accordingly.",
      "readTime": 5,
      "image": "assets/images/blog/post_13.jpg",
    },
    {
      "title": "How to Set a Wishlist Budget Without Offending Anyone",
      "date": "Jul 01, 2025",
      "category": "Tips",
      "snippet": "Price ranges on a wishlist can feel presumptuous. They can also be the single most thoughtful thing you do for your guests. Here is how to get the balance right.",
      "readTime": 5,
      "image": "assets/images/blog/post_14.jpg",
    },
    {
      "title": "The Psychology of Gift-Giving: Why We Love It",
      "date": "Jul 15, 2025",
      "category": "Culture",
      "snippet": "We give gifts to express love, mark occasions, and reinforce bonds. Understanding the psychology behind giving makes us better at it.",
      "readTime": 6,
      "image": "assets/images/blog/post_15.jpg",
    },
    {
      "title": "Top 10 Gifts for the Indian Wedding Season 2025",
      "date": "Jul 28, 2025",
      "category": "Weddings",
      "snippet": "Wedding season in India means weeks of celebrations, events, and gifting decisions. Here are the ten gifts that will be remembered in 2025.",
      "readTime": 5,
      "image": "assets/images/blog/post_16.jpg",
    },
    {
      "title": "Digital Wishlists vs Physical Gift Registries: What's Better in 2025?",
      "date": "Aug 10, 2025",
      "category": "Trends",
      "snippet": "The physical department store registry is fading. Digital wishlists have taken over: and for good reason. But the transition is not complete everywhere.",
      "readTime": 6,
      "image": "assets/images/blog/post_17.jpg",
    },
    {
      "title": "Sustainable Gifting: Eco-Friendly Ideas for Indian Celebrations",
      "date": "Aug 25, 2025",
      "category": "Trends",
      "snippet": "The gifts we give leave a footprint. Increasingly, Indian consumers are asking whether that footprint has to be so heavy: and finding that it does not.",
      "readTime": 5,
      "image": "assets/images/blog/post_18.jpg",
    },
    {
      "title": "How to Protect Your Privacy When Sharing a Wishlist Online",
      "date": "Sep 08, 2025",
      "category": "Tips",
      "snippet": "A wishlist contains personal information, your home address, your preferences, your relationships. Here is how to share one without compromising your privacy.",
      "readTime": 5,
      "image": "assets/images/blog/post_19.jpg",
    },
    {
      "title": "The Complete Guide to Raksha Bandhan Gift Giving",
      "date": "Sep 20, 2025",
      "category": "Occasions",
      "snippet": "Raksha Bandhan is one of India's most tender celebrations, a brother's promise of protection, sealed with a silk thread and returned with a gift. Here is how to honour it.",
      "readTime": 6,
      "image": "assets/images/blog/post_20.jpg",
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
                    'PICKABUUU · JOURNAL',
                    style: GoogleFonts.inter(
                      fontSize: 10,
                      fontWeight: FontWeight.bold,
                      letterSpacing: 2.5,
                      color: AppTheme.cream.withValues(alpha: 0.5),
                    ),
                  ),
                  const SizedBox(height: 20),
                  Text(
                    'Ideas &',
                    textAlign: TextAlign.center,
                    style: AppTheme.display(42, color: AppTheme.cream),
                  ),
                  Text(
                    'inspiration.',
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
                    'Thoughts on modern gifting, celebrations, and etiquette.',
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

            // Post List
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24),
              child: Column(
                children: posts.map((post) {
                  return Container(
                    margin: const EdgeInsets.only(bottom: 24),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      border: Border.all(color: AppTheme.line),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        AspectRatio(
                          aspectRatio: 16 / 9,
                          child: Image.asset(
                            post['image'],
                            fit: BoxFit.cover,
                            errorBuilder: (context, error, stackTrace) => Container(
                              color: AppTheme.line,
                              child: const Center(child: Icon(Icons.image_not_supported, color: AppTheme.ink)),
                            ),
                          ),
                        ),
                        Padding(
                          padding: const EdgeInsets.all(24),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                post['category'].toUpperCase(),
                                style: GoogleFonts.inter(
                                  fontSize: 10,
                                  fontWeight: FontWeight.bold,
                                  letterSpacing: 2.8,
                                  color: AppTheme.accent,
                                ),
                              ),
                              const SizedBox(height: 12),
                              Text(post['title'], style: AppTheme.display(20)),
                              const SizedBox(height: 12),
                              Text(
                                post['snippet'],
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: GoogleFonts.inter(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w300,
                                  color: AppTheme.ink.withValues(alpha: 0.7),
                                  height: 1.5,
                                ),
                              ),
                              const SizedBox(height: 20),
                              Row(
                                children: [
                                  Icon(Icons.calendar_today_outlined, size: 12, color: AppTheme.ink.withValues(alpha: 0.7)),
                                  const SizedBox(width: 4),
                                  Text(
                                    post['date'].toUpperCase(),
                                    style: GoogleFonts.inter(fontSize: 10, letterSpacing: 2.4, color: AppTheme.ink.withValues(alpha: 0.7)),
                                  ),
                                  const SizedBox(width: 16),
                                  Icon(Icons.access_time_outlined, size: 12, color: AppTheme.ink.withValues(alpha: 0.7)),
                                  const SizedBox(width: 4),
                                  Text(
                                    '${post['readTime']} MIN READ',
                                    style: GoogleFonts.inter(fontSize: 10, letterSpacing: 2.4, color: AppTheme.ink.withValues(alpha: 0.7)),
                                  ),
                                ],
                              ),
                            ],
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
