-- =============================================================
-- Pickabuuu Demo Account Seed
-- User: demo@pickabuuu.com / Demo@Pikabuu1
-- Run: mysql -u root pickabuuu < seed-demo.sql
-- =============================================================

SET @uid = 'demo0000-0000-0000-0000-000000000099';

-- ─── Clean up any previous demo data ────────────────────────
DELETE FROM plan_inspiration WHERE plan_id IN (SELECT id FROM event_plans WHERE user_id = @uid);
DELETE FROM plan_tasks       WHERE plan_id IN (SELECT id FROM event_plans WHERE user_id = @uid);
DELETE FROM plan_guests      WHERE plan_id IN (SELECT id FROM event_plans WHERE user_id = @uid);
DELETE FROM event_plans      WHERE user_id = @uid;
DELETE FROM wish_items       WHERE wishlist_id IN (SELECT id FROM wishlists WHERE user_id = @uid);
DELETE FROM cheers           WHERE wishlist_id IN (SELECT id FROM wishlists WHERE user_id = @uid);
DELETE FROM wishlists        WHERE user_id = @uid;
DELETE FROM profiles         WHERE id = @uid;
DELETE FROM users            WHERE id = @uid;
DELETE FROM vendors          WHERE slug LIKE 'demo-%';

-- ─── User & Profile ──────────────────────────────────────────
INSERT INTO users (id, email, password_hash, name, created_at) VALUES (
  @uid,
  'demo@pickabuuu.com',
  '$2a$12$17USpoUEkVf9fDXbqwnuneI0ZN1jSWXoywJu2q26MkK.zIjxFdnvS',
  'Priya Sharma',
  NOW()
);

INSERT INTO profiles (
  id, name, email, phone, gender, dob, city, address_line1, address_line2,
  state, pincode, is_verified, free_uses_remaining, credits_balance, is_admin, created_at, updated_at
) VALUES (
  @uid, 'Priya Sharma', 'demo@pickabuuu.com', '+91 98765 43210',
  'female', '1996-07-15', 'Mumbai',
  'Flat 4B, Shree Sai Apartments, Linking Road', 'Bandra West',
  'Maharashtra', '400050', 1, 5, 85, 0, NOW(), NOW()
);

-- ─── Vendors (8 listings) ────────────────────────────────────
INSERT INTO vendors (slug, business_name, category, subcategory, city, areas_served, about, banner_url, website_url, whatsapp_number, instagram_url, contact_name, contact_email, is_active, is_featured, is_verified, total_leads) VALUES

('demo-royal-moments', 'Royal Moments Photography', 'Photography & Video', 'Wedding Photography',
 'Mumbai', 'Bandra, Juhu, Andheri, Worli, Powai',
 'Royal Moments captures the magic of your celebrations with cinematic storytelling and a journalistic eye. With over 8 years of experience shooting weddings, engagements, and milestone events across Maharashtra, our team delivers timeless images that you will treasure forever. We specialise in candid photography, drone coverage, and same-day edit reels.',
 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=1200&q=80',
 'https://royalmoments.in', '+91 98201 11111', 'https://instagram.com/royalmomentsphotos',
 'Rohan Mehta', 'rohan@royalmoments.in', 1, 1, 1, 42),

('demo-grand-mahal', 'The Grand Mahal', 'Venues', 'Banquet Hall',
 'Mumbai', 'Andheri, Jogeshwari, Goregaon',
 'The Grand Mahal is a premium banquet hall in the heart of Andheri West, Mumbai. With a capacity of up to 800 guests, state-of-the-art AV infrastructure, dedicated bridal suites, and an in-house catering team, we are the preferred venue for weddings, receptions, and corporate galas. Our event managers work with you from booking to send-off.',
 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=1200&q=80',
 'https://thegrandmahal.com', '+91 98201 22222', 'https://instagram.com/grandmahalvenues',
 'Suresh Kapoor', 'events@thegrandmahal.com', 1, 1, 1, 67),

('demo-spice-garden', 'Spice Garden Caterers', 'Food & Beverage', 'Vegetarian & Non-Vegetarian Catering',
 'Mumbai', 'All of Mumbai, Thane, Navi Mumbai',
 'Spice Garden has been serving authentic Indian cuisine at celebrations for over 15 years. From traditional Maharashtrian wedding feasts and South Indian spreads to North Indian buffets and live counters, our 200+ item menu covers every palate and preference. We handle everything — from pooja prasad to the wedding dinner — with FSSAI-certified kitchens and professional service staff.',
 'https://images.unsplash.com/photo-1567529692333-de9fd6772897?w=1200&q=80',
 'https://spicegarden.co.in', '+91 98201 33333', 'https://instagram.com/spicegardencatering',
 'Anita Desai', 'anita@spicegarden.co.in', 1, 0, 1, 89),

('demo-bloom-blossom', 'Bloom & Blossom Decorators', 'Decoration', 'Floral & Thematic Decoration',
 'Pune', 'Koregaon Park, Aundh, Hinjewadi, Baner',
 'Bloom & Blossom transforms any space into a breathtaking celebration setting. Our team of designers specialise in luxury floral mandap setups, marigold entrance arches, pastel baby shower themes, and contemporary minimalist décor. We source fresh flowers daily from Pune Flower Market and work with your theme, budget, and venue size.',
 'https://images.unsplash.com/photo-1519741497674-611481863552?w=1200&q=80',
 'https://bloomandblossom.in', '+91 98201 44444', 'https://instagram.com/bloomblossomdecor',
 'Kavya Joshi', 'kavya@bloomandblossom.in', 1, 1, 1, 34),

('demo-melody-makers', 'Melody Makers Band', 'Entertainment', 'Live Band & DJs',
 'Bangalore', 'Whitefield, Koramangala, Indiranagar, HSR Layout',
 'Melody Makers is Bangalore''s most requested live entertainment group. Our 12-member band performs Bollywood hits, Punjabi folk, Telugu chartbusters, and EDM remixes to keep your dance floor packed from the first song to the last. We also provide solo singers, sangeet choreographers, dhol players, and professional DJ setups with L-Acoustics rigs.',
 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=1200&q=80',
 'https://melodymakers.in', '+91 98201 55555', 'https://instagram.com/melodymakerslive',
 'Arjun Nair', 'arjun@melodymakers.in', 1, 0, 1, 28),

('demo-glow-up-studio', 'Glow Up Beauty Studio', 'Beauty & Wellness', 'Bridal Makeup & Mehendi',
 'Mumbai', 'Bandra, Santacruz, Khar, Juhu',
 'Glow Up is a boutique bridal studio by celebrity makeup artist Pooja Verma. We offer HD bridal makeup, airbrush foundation, hair styling, and traditional mehendi application by specialist artists. Our signature bridal package includes a trial session, day-of touch-up kit, and a complimentary family makeup session for the mother of the bride.',
 'https://images.unsplash.com/photo-1487412947147-5cebf100d293?w=1200&q=80',
 'https://glowupbeauty.in', '+91 98201 66666', 'https://instagram.com/glowupbridalmumbai',
 'Pooja Verma', 'pooja@glowupbeauty.in', 1, 1, 1, 56),

('demo-perfect-plans', 'Perfect Plans Co.', 'Planning & Coordination', 'Full Event Planning',
 'Delhi', 'South Delhi, Gurgaon, Noida, Faridabad',
 'Perfect Plans Co. is a full-service event management agency specialising in North Indian weddings, destination celebrations, and corporate events. Our team of 15 planners manages vendor coordination, timeline creation, budget tracking, and on-day logistics so you can be fully present. We have successfully executed over 300 events across India and Southeast Asia.',
 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=1200&q=80',
 'https://perfectplans.co.in', '+91 98201 77777', 'https://instagram.com/perfectplansco',
 'Neha Sharma', 'neha@perfectplans.co.in', 1, 0, 1, 19),

('demo-royal-returns', 'Royal Returns Gift Shop', 'Gifts & Return Gifts', 'Return Gifts & Packaging',
 'Mumbai', 'Dadar, Parel, Worli, Lower Parel',
 'Royal Returns specialises in curated return gifts for weddings, baby showers, housewarmings, and birthday celebrations. Our catalogue includes over 500 items — from handcrafted brass diyas and silver coins to organic hampers, artisan chocolates, and personalised keepsakes. Bulk orders (50+) get complimentary gift wrapping, customised tags, and free delivery within Mumbai.',
 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=1200&q=80',
 'https://royalreturns.in', '+91 98201 88888', 'https://instagram.com/royalreturnsgifts',
 'Rajesh Pillai', 'rajesh@royalreturns.in', 1, 0, 1, 61);


-- ─── Wishlists (5 listings) ──────────────────────────────────
-- 1. Birthday
INSERT INTO wishlists (id, user_id, slug, event_type, event_name, event_date, closing_date,
  wishmaker_message, status, visibility, credit_awarded, published_at, created_at, updated_at)
VALUES (
  'wl001000-0000-0000-0000-000000000001', @uid,
  'priya30th', 'birthday', 'Priya''s 30th Birthday',
  '2026-07-15', '2026-07-14',
  'Turning 30 and couldn''t be more excited! If you''re thinking of getting me something, this list has everything I genuinely love — from cozy home things to the tech I''ve been eyeing forever. No pressure at all, your presence is gift enough. But if you insist... 😄',
  'active', 'public', 0, NOW(), NOW(), NOW()
);

-- 2. Wedding
INSERT INTO wishlists (id, user_id, slug, event_type, event_name, event_date, closing_date,
  wishmaker_message, status, visibility, credit_awarded, published_at, created_at, updated_at)
VALUES (
  'wl002000-0000-0000-0000-000000000002', @uid,
  'wedding26', 'wedding', 'Priya & Arjun''s Wedding',
  '2026-12-20', '2026-12-18',
  'We are so overjoyed to be getting married and even more overjoyed that you''re part of our celebration! We''ve put together a registry of things we genuinely need as we start our home together. Whether you pick something from here or not, knowing you''ll be there means everything to us. With love — Priya & Arjun.',
  'active', 'public', 0, NOW(), NOW(), NOW()
);

-- 3. Baby Shower
INSERT INTO wishlists (id, user_id, slug, event_type, event_name, event_date, closing_date,
  wishmaker_message, status, visibility, credit_awarded, published_at, created_at, updated_at)
VALUES (
  'wl003000-0000-0000-0000-000000000003', @uid,
  'meerababy', 'baby_shower', 'Baby Shower — Meera''s Little One',
  '2026-08-10', '2026-08-09',
  'Our little one is arriving and we couldn''t be more thrilled! If you''d like to send something for the baby or for this exhausted mama-to-be, here''s a list of things that would genuinely be useful and loved. Thank you for being part of this beautiful journey.',
  'active', 'public', 0, NOW(), NOW(), NOW()
);

-- 4. Housewarming
INSERT INTO wishlists (id, user_id, slug, event_type, event_name, event_date, closing_date,
  wishmaker_message, status, visibility, credit_awarded, published_at, created_at, updated_at)
VALUES (
  'wl004000-0000-0000-0000-000000000004', @uid,
  'homewarm26', 'house_warming', 'Our New Home — Griha Pravesh',
  '2026-06-28', '2026-06-27',
  'We''re finally moving into our own place and doing the Griha Pravesh on June 28th! If you want to bless our new home with a gift, this list has everything from kitchen essentials to little décor things that would make our new space feel like ours. Come, bless the house, eat good food, and celebrate with us!',
  'active', 'public', 0, NOW(), NOW(), NOW()
);

-- 5. Diwali
INSERT INTO wishlists (id, user_id, slug, event_type, event_name, event_date, closing_date,
  wishmaker_message, status, visibility, credit_awarded, published_at, created_at, updated_at)
VALUES (
  'wl005000-0000-0000-0000-000000000005', @uid,
  'diwali26', 'diwali', 'Diwali 2026 Wishlist',
  '2026-10-20', '2026-10-19',
  'Diwali is almost here and I''ve made a list of things I''d absolutely love this festive season! From home décor to beauty treats, it''s all here. Wishing you and your family a sparkling and joyful Diwali!',
  'active', 'public', 0, NOW(), NOW(), NOW()
);


-- ─── Wish Items — Birthday Wishlist ──────────────────────────
INSERT INTO wish_items (id, wishlist_id, name, category, description, item_story, image_url, external_link, external_platform, cost, priority, quantity, status, position) VALUES

(UUID(), 'wl001000-0000-0000-0000-000000000001',
 'Apple AirPods Pro (2nd Gen)', 'Electronics',
 'The ones with the noise-cancellation and transparency mode. I commute on the local train every day and these would genuinely change my life.',
 'I have been using wired earphones since forever and finally want to upgrade. This is my most-wanted gift!',
 'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=600&q=80',
 'https://www.amazon.in/dp/B0BDHB9Y8H', 'Amazon', 24900.00, 'most_wanted', 1, 'open', 0),

(UUID(), 'wl001000-0000-0000-0000-000000000001',
 'Kindle Paperwhite (16 GB)', 'Books & Reading',
 'The waterproof one with warm light. I read every night and this would finally stop me from using my phone in bed.',
 'I''ve been borrowing my cousin''s Kindle for two years and it''s time I got my own.',
 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&q=80',
 'https://www.amazon.in/dp/B09TMF6742', 'Amazon', 14999.00, 'most_wanted', 1, 'open', 1),

(UUID(), 'wl001000-0000-0000-0000-000000000001',
 'Prestige Iris 750W Mixer Grinder', 'Kitchen',
 'A good 3-jar mixer for everyday cooking. The one we have at home is 12 years old and making very sad sounds.',
 'Every time I make chutneys I pray the mixer doesn''t give up. Time for a proper upgrade!',
 'https://images.unsplash.com/photo-1570222094114-d054a817e56b?w=600&q=80',
 'https://www.amazon.in/dp/B07PRCMKBZ', 'Amazon', 3499.00, 'would_love', 1, 'open', 2),

(UUID(), 'wl001000-0000-0000-0000-000000000001',
 'Forest Essentials Gift Set', 'Beauty & Personal Care',
 'The Ayurvedic luxury gift set — body butter, face serum, and rose water toner. Pure indulgence.',
 'I keep walking past their store and never buy anything for myself. Birthday seems like the right time.',
 'https://images.unsplash.com/photo-1607346256330-dee7af15f7c5?w=600&q=80',
 'https://www.forestessentialsindia.com', 'Brand Website', 4800.00, 'would_love', 1, 'open', 3),

(UUID(), 'wl001000-0000-0000-0000-000000000001',
 'Scented Candle Set by Ariro', 'Home Décor',
 'Their Oud & Rose and Jasmine & Sandalwood variants. I love the way they make a room feel calmer.',
 'I''m obsessed with candles but never buy them because they feel like a luxury. Gift me the luxury!',
 'https://images.unsplash.com/photo-1602607895016-9c9e5f3a68b9?w=600&q=80',
 'https://ariro.in', 'Brand Website', 1800.00, 'nice_to_have', 2, 'open', 4),

(UUID(), 'wl001000-0000-0000-0000-000000000001',
 'Handwoven Cotton Saree (Pochampally)', 'Clothing',
 'A traditional Pochampally ikat in deep teal or mustard. For festivals and family functions.',
 'I have been wearing the same 3 sarees for every family event for 4 years. It''s time.',
 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=600&q=80',
 'https://www.amazon.in/s?k=pochampally+ikat+saree', 'Amazon', 2800.00, 'would_love', 1, 'open', 5),

(UUID(), 'wl001000-0000-0000-0000-000000000001',
 'Subscription to Headspace (1 Year)', 'Wellness',
 'One year of guided meditation and sleep sounds. I keep downloading and deleting the free version.',
 'My therapist recommended it. My birthday feels like the right push to actually commit to it.',
 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=600&q=80',
 'https://www.headspace.com/gift', 'Brand Website', 4999.00, 'nice_to_have', 1, 'open', 6);


-- ─── Wish Items — Wedding Wishlist ───────────────────────────
INSERT INTO wish_items (id, wishlist_id, name, category, description, item_story, image_url, external_link, external_platform, cost, priority, quantity, is_group_gift, group_gift_target_amount, status, position) VALUES

(UUID(), 'wl002000-0000-0000-0000-000000000002',
 'Samsung 65" 4K QLED Smart TV', 'Electronics',
 'The Q70D or above. We''ve planned a proper TV wall in our new living room and this is the centrepiece.',
 'Arjun and I have been watching movies on a laptop for 3 years. Our new home deserves a proper TV.',
 'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=600&q=80',
 'https://www.amazon.in/dp/B0BXWF3MZP', 'Amazon', 89990.00, 'most_wanted', 1, 1, 89990.00, 'open', 0),

(UUID(), 'wl002000-0000-0000-0000-000000000002',
 'Bosch Washing Machine (7 kg, Front Load)', 'Appliances',
 'Serie 4 front-load with inverter motor. Our new apartment has a dedicated laundry space and we need a proper machine.',
 'We''re starting a new chapter and this one is genuinely essential. Being adults is wild.',
 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80',
 'https://www.amazon.in', 'Amazon', 32999.00, 'most_wanted', 1, 1, 32999.00, 'open', 1),

(UUID(), 'wl002000-0000-0000-0000-000000000002',
 'Wakefit Orthopaedic Mattress (Queen, 6 inch)', 'Furniture & Bedding',
 'The memory foam orthopaedic one — Queen size 60x78. For our new bedroom.',
 'Sleep is the foundation of a happy marriage. We''re starting it right.',
 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&q=80',
 'https://www.wakefit.co', 'Brand Website', 18999.00, 'most_wanted', 1, 0, NULL, 'open', 2),

(UUID(), 'wl002000-0000-0000-0000-000000000002',
 'Royal Doulton Dinner Set (12 pieces)', 'Kitchen & Dining',
 'A proper formal dinner set for hosting. The Gordon Ramsay Maze collection in white.',
 'We want to actually host dinner parties. This is the beginning of that dream.',
 'https://images.unsplash.com/photo-1558618042-8d40d15c4658?w=600&q=80',
 'https://www.royaldoulton.com', 'Brand Website', 12500.00, 'would_love', 1, 0, NULL, 'open', 3),

(UUID(), 'wl002000-0000-0000-0000-000000000002',
 'Instant Pot Duo 7-in-1', 'Kitchen',
 'The 8-litre one. Pressure cooker, slow cooker, rice cooker, steamer all in one.',
 'Both of us love cooking but hate cleaning 6 pots. This is the solution.',
 'https://images.unsplash.com/photo-1585515320310-259814833e62?w=600&q=80',
 'https://www.amazon.in', 'Amazon', 8999.00, 'would_love', 1, 0, NULL, 'open', 4),

(UUID(), 'wl002000-0000-0000-0000-000000000002',
 'Sabyasachi Inspired Décor Print (Framed)', 'Home Décor',
 'A large framed hand-printed artwork for our living room wall — something traditional yet contemporary.',
 'Our home needs a soul and this is it.',
 'https://images.unsplash.com/photo-1503174971373-b1f69850bded?w=600&q=80',
 'https://www.etsy.com/in-en', 'Etsy', 4500.00, 'nice_to_have', 1, 0, NULL, 'open', 5);


-- ─── Wish Items — Baby Shower Wishlist ───────────────────────
INSERT INTO wish_items (id, wishlist_id, name, category, description, item_story, image_url, external_link, external_platform, cost, priority, quantity, status, position) VALUES

(UUID(), 'wl003000-0000-0000-0000-000000000003',
 'Chicco Baby Hug 4-in-1 Nest', 'Baby Essentials',
 'The cosleeping nest that can be used as a bouncer, rocking chair, and play mat as the baby grows.',
 'My sister used this and it was the only thing that got her baby to sleep. I need this.',
 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=600&q=80',
 'https://www.firstcry.com', 'FirstCry', 8999.00, 'most_wanted', 1, 'open', 0),

(UUID(), 'wl003000-0000-0000-0000-000000000003',
 'Mee Mee Baby Monitor (Video + Audio)', 'Baby Safety',
 'Wireless video baby monitor with night vision and two-way talk. For peace of mind when the baby is sleeping.',
 'I will not sleep unless I can see the baby. This is non-negotiable.',
 'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?w=600&q=80',
 'https://www.amazon.in', 'Amazon', 6499.00, 'most_wanted', 1, 'open', 1),

(UUID(), 'wl003000-0000-0000-0000-000000000003',
 'Pigeon Electric Breast Pump', 'Feeding',
 'The double electric breast pump for new mothers. Very highly reviewed by Indian mums.',
 'Breastfeeding is not easy and a good pump makes all the difference.',
 'https://images.unsplash.com/photo-1544699828-23e2e37b9d09?w=600&q=80',
 'https://www.firstcry.com', 'FirstCry', 4599.00, 'most_wanted', 1, 'open', 2),

(UUID(), 'wl003000-0000-0000-0000-000000000003',
 'Organic Muslin Swaddle Blankets (Set of 6)', 'Baby Clothing',
 'Soft 100% organic muslin swaddles. Babies need to be swaddled constantly in the early weeks.',
 'These double as burp cloths, stroller covers, and nursing covers. The most versatile baby item.',
 'https://images.unsplash.com/photo-1522771930-78848d9293e8?w=600&q=80',
 'https://www.amazon.in', 'Amazon', 2199.00, 'would_love', 2, 'open', 3),

(UUID(), 'wl003000-0000-0000-0000-000000000003',
 'The Moms Co. Mama Kit', 'Postpartum Care',
 'Stretch mark serum, nipple butter, postpartum belly wrap, and natural body wash. For the mama, not just the baby.',
 'Everyone gifts things for the baby. This wishlist includes something for the mama too.',
 'https://images.unsplash.com/photo-1607748851687-ba9a10438621?w=600&q=80',
 'https://www.themomco.com', 'Brand Website', 3200.00, 'would_love', 1, 'open', 4),

(UUID(), 'wl003000-0000-0000-0000-000000000003',
 'Johnson''s Baby Gift Set (Premium Box)', 'Baby Care',
 'Shampoo, lotion, powder, oil, and soap — the complete baby bath routine kit.',
 'A classic for a reason. Every new baby needs this.',
 'https://images.unsplash.com/photo-1555252333-9f8e92e65df9?w=600&q=80',
 'https://www.amazon.in', 'Amazon', 999.00, 'nice_to_have', 3, 'open', 5);


-- ─── Wish Items — Housewarming Wishlist ──────────────────────
INSERT INTO wish_items (id, wishlist_id, name, category, description, item_story, image_url, external_link, external_platform, cost, priority, quantity, status, position) VALUES

(UUID(), 'wl004000-0000-0000-0000-000000000004',
 'Pigeon Non-Stick Cookware Set (5 pcs)', 'Kitchen',
 'Hard anodised tawa, kadhai, two saucepans, and a casserole. Everything you need to set up a kitchen.',
 'Our new kitchen has nothing. This is where we start.',
 'https://images.unsplash.com/photo-1584990347449-a5e5bd3ce4f6?w=600&q=80',
 'https://www.amazon.in', 'Amazon', 3299.00, 'most_wanted', 1, 'open', 0),

(UUID(), 'wl004000-0000-0000-0000-000000000004',
 'Brass Laxmi Ganesh Idol (Temple Quality)', 'Puja & Ritual',
 'A solid brass Lakshmi Ganesh idol for the home mandir, min 6 inches. For our Griha Pravesh puja.',
 'No new home is complete without this blessing.',
 'https://images.unsplash.com/photo-1519430044529-9f4a4b9c4370?w=600&q=80',
 'https://www.amazon.in/s?k=brass+lakshmi+ganesh+idol', 'Amazon', 2800.00, 'most_wanted', 1, 'open', 1),

(UUID(), 'wl004000-0000-0000-0000-000000000004',
 'Dyson V8 Cordless Vacuum Cleaner', 'Home Appliances',
 'The cordless one that does hard floors and carpets. Our new flat has both and I refuse to use a broom.',
 'The first luxury I''ve budgeted for in our new home. Gift it to me and I will owe you forever.',
 'https://images.unsplash.com/photo-1558317374-067fb5f30001?w=600&q=80',
 'https://www.dyson.in', 'Brand Website', 34990.00, 'most_wanted', 1, 'open', 2),

(UUID(), 'wl004000-0000-0000-0000-000000000004',
 'Handloom Dhurrie Rug (5x7 ft, Pastel)', 'Home Décor',
 'A pastel geometric dhurrie for the living room. Something that adds warmth without being too heavy.',
 'I want the living room to feel grounded and cosy. A good rug does that.',
 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&q=80',
 'https://www.industry.in', 'Brand Website', 6500.00, 'would_love', 1, 'open', 3),

(UUID(), 'wl004000-0000-0000-0000-000000000004',
 'Philips Air Fryer (XXL 6.2L)', 'Kitchen Appliances',
 'The big one for a family. Crispy food with no oil and no guilt.',
 'I have always wanted one. A housewarming feels like exactly the right occasion.',
 'https://images.unsplash.com/photo-1585515320310-259814833e62?w=600&q=80',
 'https://www.amazon.in', 'Amazon', 11999.00, 'would_love', 1, 'open', 4);


-- ─── Wish Items — Diwali Wishlist ────────────────────────────
INSERT INTO wish_items (id, wishlist_id, name, category, description, item_story, image_url, external_link, external_platform, cost, priority, quantity, status, position) VALUES

(UUID(), 'wl005000-0000-0000-0000-000000000005',
 'Kama Ayurveda Diwali Gift Set', 'Beauty & Self Care',
 'The luxury Ayurvedic hamper with kumkumadi oil, rose water, and almond body butter. The most beautiful packaging.',
 'I always gift this to others. This Diwali, I''m putting it on my own list.',
 'https://images.unsplash.com/photo-1607346256330-dee7af15f7c5?w=600&q=80',
 'https://www.kamaayurveda.com', 'Brand Website', 5500.00, 'most_wanted', 1, 'open', 0),

(UUID(), 'wl005000-0000-0000-0000-000000000005',
 'Sabyasachi x H&M Silk Dupatta', 'Fashion',
 'One of the limited-edition dupatta styles from the collaboration. In deep red or emerald green.',
 'Sabyasachi x H&M was the collaboration of the century. I need something from it.',
 'https://images.unsplash.com/photo-1583744946564-b52ac1c389c8?w=600&q=80',
 'https://www2.hm.com/en_in', 'H&M', 3999.00, 'most_wanted', 1, 'open', 1),

(UUID(), 'wl005000-0000-0000-0000-000000000005',
 'Cocoa Artisan Diwali Chocolate Box', 'Food & Gourmet',
 'A box of 24 handcrafted Indian-spiced chocolates. Rose & cardamom, saffron & pistachio, gulab jamun filling.',
 'Because mithai is traditional but artisan chocolate is the upgrade we all deserve.',
 'https://images.unsplash.com/photo-1481391032119-d89fee407e44?w=600&q=80',
 'https://www.amazon.in/s?k=artisan+diwali+chocolates', 'Amazon', 1800.00, 'would_love', 1, 'open', 2),

(UUID(), 'wl005000-0000-0000-0000-000000000005',
 'Nykaa Festive Beauty Box', 'Beauty & Makeup',
 'The curated festive edition with eye shadows, lipsticks, and highlighter — all within a gorgeous rangoli-print box.',
 'Diwali is the one time I actually wear a full face of glam. I need the right tools.',
 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=600&q=80',
 'https://www.nykaa.com', 'Nykaa', 2499.00, 'would_love', 1, 'open', 3),

(UUID(), 'wl005000-0000-0000-0000-000000000005',
 'Tata Tea Gold Premium Gift Pack', 'Food & Beverages',
 'The premium Diwali gifting edition with masala tea, green tea, and a hand-painted ceramic mug set.',
 'Nothing says festive season like a beautiful cup of chai. This one comes fully gift-ready.',
 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=600&q=80',
 'https://www.amazon.in', 'Amazon', 899.00, 'nice_to_have', 2, 'open', 4);


-- ─── Event Plans (4 plans) ───────────────────────────────────
-- Plan 1: Birthday
INSERT INTO event_plans (slug, user_id, event_type, event_name, event_date, city, guest_count_range, venue_type, venue_name, has_catering, food_preference, catering_spread, catering_budget, total_budget, budget_tier, selected_services, is_published, created_at, updated_at)
VALUES (
  'priya-30th-birthday', @uid, 'birthday', 'Priya''s 30th Birthday Party',
  '2026-07-15', 'Mumbai', '50-100', 'banquet_hall', 'The Grand Mahal, Andheri',
  1, 'vegetarian', 'full_buffet', 80000, 200000, 'premium',
  '["Photography & Video","Decoration","Food & Beverage","Entertainment"]',
  1, NOW(), NOW()
);

SET @plan1_id = LAST_INSERT_ID();

-- Plan 2: Wedding
INSERT INTO event_plans (slug, user_id, event_type, event_name, event_date, city, guest_count_range, venue_type, venue_name, has_catering, food_preference, catering_spread, catering_budget, total_budget, budget_tier, selected_services, is_published, created_at, updated_at)
VALUES (
  'priya-arjun-wedding', @uid, 'wedding', 'Priya & Arjun''s Wedding Reception',
  '2026-12-20', 'Mumbai', '200-300', 'hotel', 'Taj Lands End, Bandra',
  1, 'both', 'full_buffet', 350000, 1500000, 'premium',
  '["Photography & Video","Decoration","Entertainment","Beauty & Wellness","Planning & Coordination","Venues","Fashion & Styling","Stationery & Invitations"]',
  1, NOW(), NOW()
);

SET @plan2_id = LAST_INSERT_ID();

-- Plan 3: Baby Shower
INSERT INTO event_plans (slug, user_id, event_type, event_name, event_date, city, guest_count_range, venue_type, venue_name, has_catering, food_preference, catering_spread, catering_budget, total_budget, budget_tier, selected_services, is_published, created_at, updated_at)
VALUES (
  'meera-baby-shower', @uid, 'baby_shower', 'Baby Shower — Meera''s Little One',
  '2026-08-10', 'Mumbai', '30-50', 'home', 'Home (Bandra West)',
  1, 'vegetarian', 'light_snacks', 25000, 60000, 'standard',
  '["Decoration","Food & Beverage","Photography & Video"]',
  0, NOW(), NOW()
);

SET @plan3_id = LAST_INSERT_ID();

-- Plan 4: Housewarming
INSERT INTO event_plans (slug, user_id, event_type, event_name, event_date, city, guest_count_range, venue_type, venue_name, has_catering, food_preference, catering_spread, catering_budget, total_budget, budget_tier, selected_services, is_published, created_at, updated_at)
VALUES (
  'griha-pravesh-2026', @uid, 'house_warming', 'Griha Pravesh & Housewarming Puja',
  '2026-06-28', 'Mumbai', '50-100', 'home', 'New Flat — Bandra Kurla Complex',
  1, 'vegetarian', 'traditional_menu', 40000, 100000, 'standard',
  '["Ceremony & Rituals","Decoration","Food & Beverage","Gifts & Return Gifts"]',
  1, NOW(), NOW()
);

SET @plan4_id = LAST_INSERT_ID();


-- ─── Plan Tasks — Birthday ────────────────────────────────────
INSERT INTO plan_tasks (plan_id, title, category, due_bucket, due_date, is_done, sort_order) VALUES
(@plan1_id, 'Book the venue (The Grand Mahal)', 'Venue', '90_days', '2026-04-16', 1, 0),
(@plan1_id, 'Finalise headcount and send invites', 'Guests', '60_days', '2026-05-15', 1, 1),
(@plan1_id, 'Book Royal Moments Photography', 'Photography', '60_days', '2026-05-15', 1, 2),
(@plan1_id, 'Confirm menu with Spice Garden Caterers', 'Catering', '60_days', '2026-05-20', 1, 3),
(@plan1_id, 'Order birthday cake (custom fondant)', 'Cake', '30_days', '2026-06-15', 1, 4),
(@plan1_id, 'Decide on décor theme and colour palette', 'Decoration', '30_days', '2026-06-15', 0, 5),
(@plan1_id, 'Book Bloom & Blossom for decoration', 'Decoration', '30_days', '2026-06-20', 0, 6),
(@plan1_id, 'Create Pickabuuu wishlist and share link', 'Gifts', '30_days', '2026-06-15', 1, 7),
(@plan1_id, 'Finalise DJ playlist with entertainment team', 'Entertainment', '2_weeks', '2026-07-01', 0, 8),
(@plan1_id, 'Order return gifts (50+ units from Royal Returns)', 'Return Gifts', '2_weeks', '2026-07-01', 0, 9),
(@plan1_id, 'Confirm RSVPs and share venue address', 'Guests', '1_week', '2026-07-08', 0, 10),
(@plan1_id, 'Pickup custom birthday sash and balloon arch kit', 'Decoration', '1_week', '2026-07-08', 0, 11),
(@plan1_id, 'Final walkthrough at venue with coordinator', 'Venue', 'day_before', '2026-07-14', 0, 12),
(@plan1_id, 'Arrive 90 minutes early for makeup and setup', 'Logistics', 'day_of', '2026-07-15', 0, 13);


-- ─── Plan Tasks — Wedding ─────────────────────────────────────
INSERT INTO plan_tasks (plan_id, title, category, due_bucket, due_date, is_done, sort_order) VALUES
(@plan2_id, 'Block hotel room block for out-of-town guests', 'Accommodation', '90_days', '2026-09-21', 1, 0),
(@plan2_id, 'Sign contract with Perfect Plans Co. (wedding planner)', 'Planning', '90_days', '2026-09-21', 1, 1),
(@plan2_id, 'Book Royal Moments for full wedding coverage (2 days)', 'Photography', '90_days', '2026-09-21', 1, 2),
(@plan2_id, 'Visit 3+ venues — shortlist Taj Lands End', 'Venue', '90_days', '2026-09-21', 1, 3),
(@plan2_id, 'Sign venue contract and pay advance', 'Venue', '60_days', '2026-10-20', 1, 4),
(@plan2_id, 'Finalise caterers and tasting session', 'Catering', '60_days', '2026-10-20', 1, 5),
(@plan2_id, 'Design and print wedding invitations', 'Invitations', '60_days', '2026-10-25', 1, 6),
(@plan2_id, 'Book bridal makeup trial with Glow Up Studio', 'Beauty', '60_days', '2026-10-20', 1, 7),
(@plan2_id, 'Finalise décor package with Bloom & Blossom', 'Decoration', '60_days', '2026-10-20', 0, 8),
(@plan2_id, 'Book Melody Makers Band for sangeet night', 'Entertainment', '30_days', '2026-11-20', 0, 9),
(@plan2_id, 'Create wedding gift registry and share with guests', 'Gifts', '30_days', '2026-11-20', 1, 10),
(@plan2_id, 'Order lehenga and groom sherwani — final fitting', 'Fashion', '30_days', '2026-11-20', 0, 11),
(@plan2_id, 'Confirm head count with caterer', 'Catering', '2_weeks', '2026-12-06', 0, 12),
(@plan2_id, 'Create wedding day timeline and share with all vendors', 'Planning', '2_weeks', '2026-12-06', 0, 13),
(@plan2_id, 'Final mehendi booking confirmation', 'Beauty', '1_week', '2026-12-13', 0, 14),
(@plan2_id, 'Bridal makeup day-of — arrive at salon by 6 AM', 'Beauty', 'day_of', '2026-12-20', 0, 15),
(@plan2_id, 'Groom preparation and first look setup', 'Photography', 'day_of', '2026-12-20', 0, 16);


-- ─── Plan Tasks — Baby Shower ─────────────────────────────────
INSERT INTO plan_tasks (plan_id, title, category, due_bucket, due_date, is_done, sort_order) VALUES
(@plan3_id, 'Decide theme (pastel rainbow / floral / storybook)', 'Theme', '30_days', '2026-07-11', 1, 0),
(@plan3_id, 'Finalise guest list and send invites', 'Guests', '30_days', '2026-07-11', 1, 1),
(@plan3_id, 'Order decoration items — balloons, flowers, banner', 'Decoration', '30_days', '2026-07-11', 1, 2),
(@plan3_id, 'Create Pickabuuu baby shower wishlist', 'Gifts', '30_days', '2026-07-11', 1, 3),
(@plan3_id, 'Book photographer for the event', 'Photography', '30_days', '2026-07-15', 0, 4),
(@plan3_id, 'Order custom baby shower cake', 'Cake', '2_weeks', '2026-07-27', 0, 5),
(@plan3_id, 'Arrange light snacks and refreshments menu', 'Catering', '2_weeks', '2026-07-27', 0, 6),
(@plan3_id, 'Prepare fun games (name that song, advice cards, etc.)', 'Activities', '1_week', '2026-08-03', 0, 7),
(@plan3_id, 'Buy return gifts for guests', 'Return Gifts', '1_week', '2026-08-03', 0, 8),
(@plan3_id, 'Final setup and decoration on the morning', 'Decoration', 'day_before', '2026-08-09', 0, 9);


-- ─── Plan Tasks — Housewarming ────────────────────────────────
INSERT INTO plan_tasks (plan_id, title, category, due_bucket, due_date, is_done, sort_order) VALUES
(@plan4_id, 'Book pandit for Griha Pravesh muhurta', 'Ceremony', '30_days', '2026-05-28', 1, 0),
(@plan4_id, 'Confirm auspicious time (muhurta) with pandit', 'Ceremony', '30_days', '2026-05-28', 1, 1),
(@plan4_id, 'Finalise guest list and send Whatsapp invitations', 'Guests', '30_days', '2026-05-28', 1, 2),
(@plan4_id, 'Create Pickabuuu housewarming wishlist', 'Gifts', '30_days', '2026-05-28', 1, 3),
(@plan4_id, 'Order puja samagri and fresh flowers for mandir', 'Ceremony', '2_weeks', '2026-06-14', 0, 4),
(@plan4_id, 'Arrange catering — traditional Maharashtrian menu', 'Catering', '2_weeks', '2026-06-14', 0, 5),
(@plan4_id, 'Buy brass idols and set up home mandir', 'Ceremony', '1_week', '2026-06-21', 0, 6),
(@plan4_id, 'Order return gifts for guests (dry fruit boxes)', 'Return Gifts', '1_week', '2026-06-21', 0, 7),
(@plan4_id, 'Clean and decorate flat — entrance rangoli', 'Decoration', 'day_before', '2026-06-27', 0, 8),
(@plan4_id, 'Receive pandit and begin puja by 8 AM', 'Ceremony', 'day_of', '2026-06-28', 0, 9);


-- ─── Plan Guests — Birthday ────────────────────────────────────
INSERT INTO plan_guests (plan_id, name, phone, rsvp_status) VALUES
(@plan1_id, 'Ananya Kapoor', '+91 98765 11111', 'confirmed'),
(@plan1_id, 'Rohan Mehta', '+91 98765 22222', 'confirmed'),
(@plan1_id, 'Deepika Nair', '+91 98765 33333', 'confirmed'),
(@plan1_id, 'Siddharth Joshi', '+91 98765 44444', 'confirmed'),
(@plan1_id, 'Kavya Iyer', '+91 98765 55555', 'invited'),
(@plan1_id, 'Nikhil Sharma', '+91 98765 66666', 'invited'),
(@plan1_id, 'Pooja Verma', '+91 98765 77777', 'declined'),
(@plan1_id, 'Arjun Patel', '+91 98765 88888', 'confirmed');


-- ─── Plan Guests — Wedding ─────────────────────────────────────
INSERT INTO plan_guests (plan_id, name, phone, rsvp_status) VALUES
(@plan2_id, 'Rahul & Priya Sharma (Parents)', '+91 97654 11111', 'confirmed'),
(@plan2_id, 'Suresh & Meena Patel (In-laws)', '+91 97654 22222', 'confirmed'),
(@plan2_id, 'Aisha Kapoor', '+91 97654 33333', 'confirmed'),
(@plan2_id, 'Vikram Singh', '+91 97654 44444', 'confirmed'),
(@plan2_id, 'Sneha Reddy', '+91 97654 55555', 'invited'),
(@plan2_id, 'Karan Malhotra', '+91 97654 66666', 'confirmed'),
(@plan2_id, 'Tanvi Shah', '+91 97654 77777', 'invited');


-- ─── Plan Guests — Baby Shower ────────────────────────────────
INSERT INTO plan_guests (plan_id, name, phone, rsvp_status) VALUES
(@plan3_id, 'Sunita Sharma (Mom)', '+91 96543 11111', 'confirmed'),
(@plan3_id, 'Anjali Mehta', '+91 96543 22222', 'confirmed'),
(@plan3_id, 'Ritu Desai', '+91 96543 33333', 'invited'),
(@plan3_id, 'Priya Kapoor', '+91 96543 44444', 'confirmed'),
(@plan3_id, 'Neha Joshi', '+91 96543 55555', 'invited');


-- ─── Plan Guests — Housewarming ───────────────────────────────
INSERT INTO plan_guests (plan_id, name, phone, rsvp_status) VALUES
(@plan4_id, 'Pandit Ramesh Shastri', '+91 95432 11111', 'confirmed'),
(@plan4_id, 'Ravi & Sudha Sharma (Parents)', '+91 95432 22222', 'confirmed'),
(@plan4_id, 'Nakul Patel (Best Friend)', '+91 95432 33333', 'confirmed'),
(@plan4_id, 'Ananya Iyer (Neighbour)', '+91 95432 44444', 'invited'),
(@plan4_id, 'Vijay & Priya Malhotra', '+91 95432 55555', 'confirmed'),
(@plan4_id, 'Sunita Kapoor (Colleague)', '+91 95432 66666', 'invited');


-- ─── Cheers (testimonials on wishlists) ───────────────────────
INSERT INTO cheers (id, wishlist_id, guest_name, message, approval_status, created_at) VALUES
(UUID(), 'wl001000-0000-0000-0000-000000000001', 'Ananya', 'Happy 30th Priya!! I got you the Kindle, can''t wait to see your face 😄 Love you to bits!', 'approved', NOW()),
(UUID(), 'wl001000-0000-0000-0000-000000000001', 'Rohan', 'Best wishlist I''ve ever seen. So well thought out! Got you the Forest Essentials set — you deserve it!', 'approved', NOW()),
(UUID(), 'wl002000-0000-0000-0000-000000000002', 'Karan', 'Congratulations Priya & Arjun! We pitched in for the TV — wishing you both a lifetime of happiness and Netflix 😂❤️', 'approved', NOW()),
(UUID(), 'wl003000-0000-0000-0000-000000000003', 'Anjali', 'This is the most organised wishlist ever! Got the mama kit for you — because YOU deserve to be taken care of too 💕', 'approved', NOW());


-- ─── Done ─────────────────────────────────────────────────────
SELECT 'Demo account seeded successfully!' AS status;
SELECT email, name, credits_balance, free_uses_remaining FROM profiles WHERE id = @uid;
SELECT COUNT(*) AS vendor_count FROM vendors WHERE slug LIKE 'demo-%';
SELECT COUNT(*) AS wishlist_count FROM wishlists WHERE user_id = @uid;
SELECT COUNT(*) AS wish_item_count FROM wish_items WHERE wishlist_id IN (SELECT id FROM wishlists WHERE user_id = @uid);
SELECT COUNT(*) AS plan_count FROM event_plans WHERE user_id = @uid;
SELECT COUNT(*) AS task_count FROM plan_tasks WHERE plan_id IN (SELECT id FROM event_plans WHERE user_id = @uid);
