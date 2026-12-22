import { Router, Request, Response } from "express";
import db from "../db";
import { ok, serverError } from "../utils/response";
import { optionalAuth } from "../middleware/auth";

const router = Router();

// GET /api/discover/wishlists — main discovery feed
router.get("/wishlists", optionalAuth, async (req: Request, res: Response) => {
  try {
    const { 
      q, 
      occasion, 
      city, 
      date_range, 
      min_budget, 
      max_budget, 
      has_cover,
      sort, 
      limit = "48",
      offset = "0"
    } = req.query;

    const queryParams: any[] = [];
    let queryStr = `
      SELECT 
        w.id, w.slug, w.event_name, w.event_date, w.event_type, w.event_type_custom, w.display_name, w.cover_image_url, w.cover_variants, w.bio, 
        w.view_count, w.gifted_count, w.share_count, w.is_featured, w.published_at,
        w.city_id,
        c.name as city_name, c.slug as city_slug,
        o.name as occasion_name, o.slug as occasion_slug,
        COALESCE(t.score, 0) as trending_score,
        p.name as owner_name, p.profile_photo_url as owner_photo_url,
        p.email_verified as owner_email_verified, p.phone as owner_phone,
        (SELECT COUNT(*) FROM wish_items WHERE wishlist_id = w.id) as item_count,
        (SELECT SUM(cost) FROM wish_items WHERE wishlist_id = w.id) as total_budget
      FROM wishlists w
      JOIN profiles p ON w.user_id = p.id
      LEFT JOIN occasions o ON w.event_type = REPLACE(o.slug, '-', '_')
      LEFT JOIN cities c ON w.city_id = c.slug
      LEFT JOIN trending_scores t ON w.id = t.wishlist_id
      WHERE w.is_public = 1 AND w.status = 'active' AND w.event_date >= CURDATE()
    `;

    if (req.user) {
      queryStr += ` AND NOT EXISTS (
        SELECT 1 FROM gifter_blocklist gb 
        LEFT JOIN profiles p ON p.email = ?
        WHERE gb.wishlist_id = w.id 
        AND (LOWER(gb.email) = ? OR (p.phone IS NOT NULL AND gb.phone = p.phone))
      )`;
      const email = req.user.email?.toLowerCase() || "";
      queryParams.push(email, email);
    }

    if (q) {
      // Search v1.1 - Typo tolerance & Tokenized matching
      const tokens = String(q).trim().split(/\s+/).filter(t => t.length > 0);
      if (tokens.length > 0) {
        const tokenClauses = tokens.map(() => `(LOWER(w.display_name) LIKE LOWER(?) OR LOWER(w.event_name) LIKE LOWER(?) OR LOWER(p.name) LIKE LOWER(?) OR LOWER(w.bio) LIKE LOWER(?) OR LOWER(c.name) LIKE LOWER(?) OR LOWER(o.name) LIKE LOWER(?))`).join(" AND ");
        queryStr += ` AND (${tokenClauses})`;
        tokens.forEach(token => {
          const searchStr = `%${token}%`;
          queryParams.push(searchStr, searchStr, searchStr, searchStr, searchStr, searchStr);
        });
      }
    }

    if (occasion) {
      const occasionsList = String(occasion).split(",");
      queryStr += ` AND w.event_type IN (${occasionsList.map(() => '?').join(',')})`;
      queryParams.push(...occasionsList);
    }
    if (city && city !== 'all-india') {
      queryStr += ` AND w.city_id = ?`;
      queryParams.push(city);
    }
    if (has_cover === 'true') {
      queryStr += ` AND w.cover_image_url IS NOT NULL`;
    }
    if (date_range === 'this_week') {
      queryStr += ` AND w.event_date >= CURDATE() AND w.event_date <= DATE_ADD(CURDATE(), INTERVAL 7 DAY)`;
    } else if (date_range === 'this_month') {
      queryStr += ` AND w.event_date >= CURDATE() AND w.event_date <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)`;
    }

    let wrappedQuery = `SELECT * FROM (${queryStr}) AS base WHERE 1=1`;

    if (min_budget) {
      wrappedQuery += ` AND total_budget >= ?`;
      queryParams.push(Number(min_budget));
    }
    if (max_budget) {
      wrappedQuery += ` AND total_budget <= ?`;
      queryParams.push(Number(max_budget));
    }

    let sortClause = ` ORDER BY trending_score DESC, base.published_at DESC, base.id DESC`;
    if (sort === 'newest') sortClause = ` ORDER BY base.published_at DESC, base.id DESC`;
    if (sort === 'most_gifted') sortClause = ` ORDER BY base.gifted_count DESC, base.published_at DESC`;
    if (sort === 'ending_soon') sortClause = ` ORDER BY base.event_date ASC, base.published_at DESC`;
    if (sort === 'budget_asc') sortClause = ` ORDER BY base.total_budget ASC, base.published_at DESC`;
    if (sort === 'budget_desc') sortClause = ` ORDER BY base.total_budget DESC, base.published_at DESC`;
    
    wrappedQuery += sortClause;
    wrappedQuery += ` LIMIT ? OFFSET ?`;
    queryParams.push(Number(limit), Number(offset));

    const [rows] = await db.query(wrappedQuery, queryParams);

    // Also return total count for pagination
    let countQuery = `SELECT COUNT(*) as total FROM (${queryStr}) AS countBase WHERE 1=1`;
    const countParams = [...queryParams.slice(0, queryParams.length - 2)]; // exclude LIMIT/OFFSET params
    if (min_budget) {
      // already in wrappedQuery params; re-add for count
    }
    
    const [[countRow]] = await db.query(countQuery, countParams) as any;
    
    return ok(res, {
      wishlists: rows,
      total: countRow.total,
      limit: Number(limit),
      offset: Number(offset)
    });
  } catch (e) {
    return serverError(res, e);
  }
});

// GET /api/discover/occasions/:slug — occasion landing feed
// Returns featured wishlists, trending wishlists, editorial content, FAQ items
router.get("/occasions/:slug", async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    const { city, sort = "trending", limit = "24", offset = "0" } = req.query;

    // 1. Get occasion metadata
    const [occasions] = await db.query(
      `SELECT slug, name, editorial_content, faq_items
       FROM occasions WHERE slug = ? AND is_active = 1`,
      [slug]
    );
    const occasion = (occasions as any[])[0];
    if (!occasion) {
      return res.status(404).json({ error: "Occasion not found" });
    }

    const eventType = slug.replace(/-/g, '_');

    // 2. Get featured wishlists for this occasion (up to 4)
    const [featured] = await db.query(`
      SELECT w.id, w.slug, w.event_name, w.event_date, w.event_type, w.event_type_custom, w.display_name, 
             w.cover_image_url, w.cover_variants, w.bio,
             w.view_count, w.gifted_count, w.share_count, w.is_featured, w.published_at,
             c.name as city_name, c.slug as city_slug,
             p.name as owner_name, p.profile_photo_url as owner_photo_url,
             (SELECT COUNT(*) FROM wish_items WHERE wishlist_id = w.id) as item_count
      FROM wishlists w
      JOIN profiles p ON w.user_id = p.id
      LEFT JOIN cities c ON w.city_id = c.slug
      WHERE w.is_public = 1 AND w.status = 'active' AND w.event_date >= CURDATE() 
        AND w.event_type = ? AND w.is_featured = 1
      ORDER BY w.published_at DESC
      LIMIT 4
    `, [eventType]);

    // 3. Get trending wishlists for this occasion
    const trendingParams: any[] = [eventType];
    let trendingQuery = `
      SELECT w.id, w.slug, w.event_name, w.event_date, w.event_type, w.event_type_custom, w.display_name, 
             w.cover_image_url, w.cover_variants, w.bio,
             w.view_count, w.gifted_count, w.share_count, w.is_featured, w.published_at,
             c.name as city_name, c.slug as city_slug,
             COALESCE(t.score, 0) as trending_score,
             p.name as owner_name, p.profile_photo_url as owner_photo_url,
             (SELECT COUNT(*) FROM wish_items WHERE wishlist_id = w.id) as item_count,
             (SELECT SUM(cost) FROM wish_items WHERE wishlist_id = w.id) as total_budget
      FROM wishlists w
      JOIN profiles p ON w.user_id = p.id
      LEFT JOIN cities c ON w.city_id = c.slug
      LEFT JOIN trending_scores t ON w.id = t.wishlist_id
      WHERE w.is_public = 1 AND w.status = 'active' AND w.event_date >= CURDATE() AND w.event_type = ?
    `;

    if (city && city !== 'all-india') {
      trendingQuery += ` AND w.city_id = ?`;
      trendingParams.push(city);
    }

    let sortClause = ` ORDER BY COALESCE(t.score, 0) DESC`;
    if (sort === 'newest') sortClause = ` ORDER BY w.published_at DESC`;
    if (sort === 'most_gifted') sortClause = ` ORDER BY w.gifted_count DESC`;
    if (sort === 'ending_soon') sortClause = ` ORDER BY w.event_date ASC`;

    trendingQuery += sortClause;
    trendingQuery += ` LIMIT ? OFFSET ?`;
    trendingParams.push(Number(limit), Number(offset));

    const [trending] = await db.query(trendingQuery, trendingParams);

    // 4. Get count of public wishlists for this occasion
    const [countResult] = await db.query(
      `SELECT COUNT(*) as total FROM wishlists WHERE is_public = 1 AND status = 'active' AND event_date >= CURDATE() AND event_type = ?`,
      [eventType]
    );

    // 5. Get available cities for this occasion (for sub-nav chips)
    const [cities] = await db.query(`
      SELECT c.slug, c.name, COUNT(w.id) as wishlist_count
      FROM cities c
      JOIN wishlists w ON w.city_id = c.slug
      WHERE w.is_public = 1 AND w.status = 'active' AND w.event_date >= CURDATE() AND w.event_type = ?
        AND c.is_active = 1 AND c.slug != 'all-india'
      GROUP BY c.slug, c.name
      ORDER BY wishlist_count DESC
      LIMIT 15
    `, [eventType]);

    return ok(res, {
      occasion: {
        slug: occasion.slug,
        name: occasion.name,
        group_name: occasion.group_name,
        theme_primary: occasion.theme_primary,
        theme_bg: occasion.theme_bg,
        editorial_content: occasion.editorial_content || null,
        faq_items: occasion.faq_items ? (typeof occasion.faq_items === 'string' ? JSON.parse(occasion.faq_items) : occasion.faq_items) : [],
      },
      featured,
      trending,
      total: (countResult as any[])[0]?.total || 0,
      cities,
    });
  } catch (e) {
    return serverError(res, e);
  }
});

// GET /api/discover/cities/:slug — city landing feed
router.get("/cities/:slug", async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    const { occasion, sort = "trending", limit = "24", offset = "0" } = req.query;

    // 1. Get city metadata
    const [cities] = await db.query(
      `SELECT slug, name, lat, lng
       FROM cities WHERE LOWER(slug) = ?`,
      [slug.toLowerCase()]
    );
    let city = (cities as any[])[0];
    if (!city) {
      // Check if any wishlist or vendor was registered with this city
      const [customWl] = await db.query(
        `SELECT DISTINCT city_id as name FROM wishlists WHERE LOWER(REPLACE(city_id, ' ', '-')) = ? AND is_public = 1 AND status = 'active' LIMIT 1`,
        [slug.toLowerCase()]
      ) as any;
      if (customWl.length > 0) {
        city = { slug, name: customWl[0].name, lat: null, lng: null };
      } else {
        const [customVendor] = await db.query(
          `SELECT DISTINCT city as name FROM vendors WHERE LOWER(REPLACE(city, ' ', '-')) = ? LIMIT 1`,
          [slug.toLowerCase()]
        ) as any;
        if (customVendor.length > 0) {
          city = { slug, name: customVendor[0].name, lat: null, lng: null };
        }
      }
    }
    if (!city) {
      return res.status(404).json({ error: "City not found" });
    }

    // 2. Get trending wishlists in this city
    const trendingParams: any[] = [slug];
    let trendingQuery = `
      SELECT w.id, w.slug, w.event_date, w.event_type, w.display_name, 
             w.cover_image_url, w.cover_variants, w.bio,
             w.view_count, w.gifted_count, w.share_count, w.is_featured, w.published_at,
             o.name as occasion_name, o.slug as occasion_slug,
             COALESCE(t.score, 0) as trending_score,
             p.name as owner_name, p.profile_photo_url as owner_photo_url,
             (SELECT COUNT(*) FROM wish_items WHERE wishlist_id = w.id) as item_count
      FROM wishlists w
      JOIN profiles p ON w.user_id = p.id
      LEFT JOIN occasions o ON w.event_type = REPLACE(o.slug, '-', '_')
      LEFT JOIN trending_scores t ON w.id = t.wishlist_id
      WHERE w.is_public = 1 AND w.status = 'active' AND w.event_date >= CURDATE() AND w.city_id = ?
    `;

    if (occasion) {
      trendingQuery += ` AND w.event_type = ?`;
      trendingParams.push((occasion as string).replace(/-/g, '_'));
    }

    let sortClause = ` ORDER BY COALESCE(t.score, 0) DESC`;
    if (sort === 'newest') sortClause = ` ORDER BY w.published_at DESC`;
    if (sort === 'most_gifted') sortClause = ` ORDER BY w.gifted_count DESC`;

    trendingQuery += sortClause;
    trendingQuery += ` LIMIT ? OFFSET ?`;
    trendingParams.push(Number(limit), Number(offset));

    const [trending] = await db.query(trendingQuery, trendingParams);

    // 3. Get count
    let countQuery = `SELECT COUNT(*) as total FROM wishlists WHERE is_public = 1 AND status = 'active' AND event_date >= CURDATE() AND city_id = ?`;
    const countParams: any[] = [slug];
    if (occasion) {
      countQuery += ` AND event_type = ?`;
      countParams.push((occasion as string).replace(/-/g, '_'));
    }
    
    const [countResult] = await db.query(countQuery, countParams);

    // 4. Get occasion breakdown for sub-nav chips
    const [occasions] = await db.query(`
      SELECT o.slug as slug, o.name as name, COUNT(w.id) as wishlist_count
      FROM occasions o
      JOIN wishlists w ON w.event_type = REPLACE(o.slug, '-', '_')
      WHERE w.is_public = 1 AND w.status = 'active' AND w.event_date >= CURDATE() AND w.city_id = ?
        AND o.is_active = 1
      GROUP BY o.slug, o.name
      ORDER BY wishlist_count DESC
    `, [slug]);

    // 5. Get nearby cities (by distance, within 200km)
    let nearbyCities: any[] = [];
    if (city.lat && city.lng) {
      const [nearby] = await db.query(`
        SELECT slug, name, 
          (6371 * acos(cos(radians(?)) * cos(radians(lat)) * cos(radians(lng) - radians(?)) + sin(radians(?)) * sin(radians(lat)))) AS distance
        FROM cities 
        WHERE slug != ? AND slug != 'all-india' AND is_active = 1
        HAVING distance < 300
        ORDER BY distance
        LIMIT 6
      `, [city.lat, city.lng, city.lat, slug]);
      nearbyCities = nearby as any[];
    }

    return ok(res, {
      city: {
        slug: city.slug,
        name: city.name,
        state: city.state,
        editorial_content: city.editorial_content || null,
      },
      trending,
      total: (countResult as any[])[0]?.total || 0,
      occasions,
      nearby_cities: nearbyCities,
    });
  } catch (e) {
    return serverError(res, e);
  }
});

// POST /api/discover/track-share — track share events by channel
router.post("/track-share", async (req: Request, res: Response) => {
  try {
    const { wishlist_id, channel } = req.body;
    if (!wishlist_id || !channel) {
      return res.status(400).json({ error: "wishlist_id and channel are required" });
    }

    const validChannels = ['whatsapp', 'ig_story', 'copy_link', 'twitter', 'other'];
    if (!validChannels.includes(channel)) {
      return res.status(400).json({ error: "Invalid channel" });
    }

    // Increment share_count on the wishlist
    await db.query(
      `UPDATE wishlists SET share_count = share_count + 1 WHERE id = ?`,
      [wishlist_id]
    );

    return ok(res, { success: true });
  } catch (e) {
    return serverError(res, e);
  }
});

// GET /api/discover/occasions — list all active occasions
router.get("/occasions", async (_req: Request, res: Response) => {
  try {
    const [occasions] = await db.query(
      `SELECT slug as slug, name as name, 'Celebrations' as group_name, '#000' as theme_primary, '#fff' as theme_bg
       FROM occasions WHERE is_active = 1 ORDER BY name ASC`
    );
    return ok(res, occasions);
  } catch (e) {
    return serverError(res, e);
  }
});

// GET /api/discover/cities — list all active cities
router.get("/cities", async (_req: Request, res: Response) => {
  try {
    const [cities] = await db.query(
      `SELECT slug, name, state FROM cities WHERE is_active = 1
       UNION
       SELECT DISTINCT LOWER(REPLACE(city_id, ' ', '-')) as slug, city_id as name, NULL as state 
       FROM wishlists WHERE city_id IS NOT NULL AND city_id != '' AND city_id != 'all-india'
       UNION
       SELECT DISTINCT LOWER(REPLACE(city, ' ', '-')) as slug, city as name, NULL as state 
       FROM vendors WHERE city IS NOT NULL AND city != ''
       ORDER BY name ASC`
    );
    return ok(res, cities);
  } catch (e) {
    return serverError(res, e);
  }
});

// GET /api/discover/brands/:platform — list affiliate products for a partner brand
router.get("/brands/:platform", async (req: Request, res: Response) => {
  try {
    const { platform } = req.params;
    const [products] = await db.query(
      `SELECT id, title, description, image_url, affiliate_url, price, currency 
       FROM affiliate_products 
       WHERE platform = ? AND is_active = 1 
       ORDER BY position ASC, created_at DESC`,
      [platform]
    );
    return ok(res, products);
  } catch (e) {
    return serverError(res, e);
  }
});

export default router;
