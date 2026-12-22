import { Router, Request, Response } from "express";
import { z } from "zod";
import db from "../db";
import { requireAuth } from "../middleware/auth";
import { adminOnly } from "../middleware/adminOnly";
import { ok, created, badRequest, notFound, serverError, noContent } from "../utils/response";

const router = Router();

// Field list aliased to match the frontend BlogPost shape (image, readTime, date).
const FIELDS = `id, slug, title, excerpt, content, category, image_url AS image,
                author, read_time AS readTime, created_at AS date, is_published`;

function slugify(s: string): string {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 180);
}

const postSchema = z.object({
  title: z.string().trim().min(3).max(255),
  slug: z.string().trim().max(180).regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers and hyphens").optional(),
  excerpt: z.string().trim().max(500).nullish(),
  content: z.string().trim().min(20),
  category: z.string().trim().max(60).nullish(),
  image_url: z.string().trim().max(2000).nullish(),
  author: z.string().trim().max(120).nullish(),
  read_time: z.number().int().min(1).max(120).nullish(),
  is_published: z.boolean().optional(),
});

// GET /api/blog — public list of published posts (newest first)
router.get("/", async (_req: Request, res: Response) => {
  try {
    const [rows] = await db.query(`SELECT ${FIELDS} FROM blog_posts WHERE is_published = 1 ORDER BY created_at DESC`);
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// GET /api/blog/admin — admin: every post including drafts (defined before /:slug)
router.get("/admin", requireAuth, adminOnly, async (_req: Request, res: Response) => {
  try {
    const [rows] = await db.query(`SELECT ${FIELDS} FROM blog_posts ORDER BY created_at DESC`);
    return ok(res, rows);
  } catch (e) { return serverError(res, e); }
});

// GET /api/blog/:slug — public single published post
router.get("/:slug", async (req: Request, res: Response) => {
  try {
    const [rows] = await db.query(`SELECT ${FIELDS} FROM blog_posts WHERE slug = ? AND is_published = 1`, [req.params.slug]);
    const post = (rows as any[])[0];
    if (!post) return notFound(res, "Post not found");
    return ok(res, post);
  } catch (e) { return serverError(res, e); }
});

// POST /api/blog — admin create
router.post("/", requireAuth, adminOnly, async (req: Request, res: Response) => {
  const parsed = postSchema.safeParse(req.body);
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);
  const d = parsed.data;
  const slug = (d.slug && d.slug.length ? d.slug : slugify(d.title)) || `post-${Date.now()}`;
  try {
    await db.query(
      `INSERT INTO blog_posts (slug, title, excerpt, content, category, image_url, author, read_time, is_published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [slug, d.title, d.excerpt ?? null, d.content, d.category ?? null, d.image_url ?? null,
       d.author ?? "Pickabuuu Editorial", d.read_time ?? 5, d.is_published === false ? 0 : 1]
    );
    return created(res, { slug });
  } catch (e: any) {
    if (e.code === "ER_DUP_ENTRY") return badRequest(res, "A post with that slug already exists");
    return serverError(res, e);
  }
});

// PUT /api/blog/:id — admin update
router.put("/:id", requireAuth, adminOnly, async (req: Request, res: Response) => {
  const parsed = postSchema.partial().safeParse(req.body);
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);
  const d = parsed.data as Record<string, any>;
  const fields: Record<string, any> = {};
  for (const k of ["title", "slug", "excerpt", "content", "category", "image_url", "author", "read_time"]) {
    if (d[k] !== undefined) fields[k] = d[k] === "" ? null : d[k];
  }
  if (d.is_published !== undefined) fields.is_published = d.is_published ? 1 : 0;
  if (Object.keys(fields).length === 0) return badRequest(res, "Nothing to update");
  const sets = Object.keys(fields).map((k) => `${k} = ?`).join(", ");
  try {
    const [r]: any = await db.query(`UPDATE blog_posts SET ${sets} WHERE id = ?`, [...Object.values(fields), req.params.id]);
    if (r.affectedRows === 0) return notFound(res, "Post not found");
    return ok(res, { updated: true });
  } catch (e: any) {
    if (e.code === "ER_DUP_ENTRY") return badRequest(res, "A post with that slug already exists");
    return serverError(res, e);
  }
});

// DELETE /api/blog/:id — admin delete
router.delete("/:id", requireAuth, adminOnly, async (req: Request, res: Response) => {
  try {
    await db.query("DELETE FROM blog_posts WHERE id = ?", [req.params.id]);
    return noContent(res);
  } catch (e) { return serverError(res, e); }
});

export default router;
