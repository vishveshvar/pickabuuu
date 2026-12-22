import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import db from "../db";
import { ok, serverError } from "../utils/response";

const router = Router();

// GET /api/products?category=
router.get("/", async (req: Request, res: Response) => {
  const { category } = req.query;
  try {
    const [rows] = category
      ? await db.query("SELECT * FROM affiliate_products WHERE is_active = 1 AND category = ? ORDER BY position ASC LIMIT 12", [category])
      : await db.query("SELECT * FROM affiliate_products WHERE is_active = 1 ORDER BY position ASC LIMIT 20");
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// GET /api/products/trending?category=
router.get("/trending", async (req: Request, res: Response) => {
  const { category } = req.query;
  try {
    const [rows] = category
      ? await db.query(
          `SELECT p.*, COUNT(ac.id) AS click_count
           FROM affiliate_products p
           LEFT JOIN affiliate_clicks ac ON ac.product_id = p.id AND ac.clicked_at > DATE_SUB(NOW(), INTERVAL 30 DAY)
           WHERE p.is_active = 1 AND p.category = ?
           GROUP BY p.id ORDER BY click_count DESC LIMIT 12`,
          [category]
        )
      : await db.query(
          `SELECT p.*, COUNT(ac.id) AS click_count
           FROM affiliate_products p
           LEFT JOIN affiliate_clicks ac ON ac.product_id = p.id AND ac.clicked_at > DATE_SUB(NOW(), INTERVAL 30 DAY)
           WHERE p.is_active = 1
           GROUP BY p.id ORDER BY click_count DESC LIMIT 20`
        );
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// POST /api/products/click
router.post("/click", async (req: Request, res: Response) => {
  const { product_id, wishlist_id, gifter_user_id, source } = req.body;
  if (!product_id) return ok(res, null);
  try {
    await db.query(
      "INSERT INTO affiliate_clicks (id, product_id, wishlist_id, gifter_user_id, source) VALUES (?,?,?,?,?)",
      [uuidv4(), product_id, wishlist_id || null, gifter_user_id || null, source || "wishlist"]
    );
    return ok(res, { tracked: true });
  } catch (e) { return serverError(res, e); }
});

export default router;
