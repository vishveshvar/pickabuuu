import { Router, Request, Response } from "express";
import { z } from "zod";
import db from "../db";
import { requireAuth } from "../middleware/auth";
import { adminOnly } from "../middleware/adminOnly";
import { ok, created, badRequest, notFound, serverError, noContent } from "../utils/response";

const router = Router();

// requirements is stored as newline-separated TEXT; expose it as a string[].
function mapJob(r: any) {
  return {
    id: r.id,
    title: r.title,
    type: r.type,
    location: r.location,
    team: r.team,
    description: r.description,
    requirements: String(r.requirements || "").split("\n").map((s: string) => s.trim()).filter(Boolean),
    apply_email: r.apply_email,
    is_published: r.is_published,
    date: r.created_at,
  };
}

const jobSchema = z.object({
  title: z.string().trim().min(2).max(180),
  type: z.string().trim().max(80).nullish(),
  location: z.string().trim().max(120).nullish(),
  team: z.string().trim().max(80).nullish(),
  description: z.string().trim().min(10),
  requirements: z.array(z.string().trim().max(500)).max(40).nullish(),
  apply_email: z.string().trim().email("Invalid email").max(160).nullish(),
  is_published: z.boolean().optional(),
});

// GET /api/jobs — public published list (newest first)
router.get("/", async (_req: Request, res: Response) => {
  try {
    const [rows] = await db.query("SELECT * FROM job_posts WHERE is_published = 1 ORDER BY created_at DESC");
    return ok(res, (rows as any[]).map(mapJob));
  } catch (e) { return serverError(res, e); }
});

// GET /api/jobs/admin — admin: every job incl. drafts (before any :id route)
router.get("/admin", requireAuth, adminOnly, async (_req: Request, res: Response) => {
  try {
    const [rows] = await db.query("SELECT * FROM job_posts ORDER BY created_at DESC");
    return ok(res, (rows as any[]).map(mapJob));
  } catch (e) { return serverError(res, e); }
});

// POST /api/jobs — admin create
router.post("/", requireAuth, adminOnly, async (req: Request, res: Response) => {
  const parsed = jobSchema.safeParse(req.body);
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);
  const d = parsed.data;
  try {
    await db.query(
      `INSERT INTO job_posts (title, type, location, team, description, requirements, apply_email, is_published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [d.title, d.type ?? null, d.location ?? null, d.team ?? null, d.description,
       (d.requirements ?? []).join("\n"), d.apply_email ?? null, d.is_published === false ? 0 : 1]
    );
    return created(res, { message: "Job posted" });
  } catch (e) { return serverError(res, e); }
});

// PUT /api/jobs/:id — admin update
router.put("/:id", requireAuth, adminOnly, async (req: Request, res: Response) => {
  const parsed = jobSchema.partial().safeParse(req.body);
  if (!parsed.success) return badRequest(res, parsed.error.errors[0].message);
  const d = parsed.data as Record<string, any>;
  const fields: Record<string, any> = {};
  for (const k of ["title", "type", "location", "team", "description", "apply_email"]) {
    if (d[k] !== undefined) fields[k] = d[k] === "" ? null : d[k];
  }
  if (d.requirements !== undefined) fields.requirements = (d.requirements ?? []).join("\n");
  if (d.is_published !== undefined) fields.is_published = d.is_published ? 1 : 0;
  if (Object.keys(fields).length === 0) return badRequest(res, "Nothing to update");
  const sets = Object.keys(fields).map((k) => `${k} = ?`).join(", ");
  try {
    const [r]: any = await db.query(`UPDATE job_posts SET ${sets} WHERE id = ?`, [...Object.values(fields), req.params.id]);
    if (r.affectedRows === 0) return notFound(res, "Job not found");
    return ok(res, { updated: true });
  } catch (e) { return serverError(res, e); }
});

// DELETE /api/jobs/:id — admin delete
router.delete("/:id", requireAuth, adminOnly, async (req: Request, res: Response) => {
  try {
    await db.query("DELETE FROM job_posts WHERE id = ?", [req.params.id]);
    return noContent(res);
  } catch (e) { return serverError(res, e); }
});

export default router;
