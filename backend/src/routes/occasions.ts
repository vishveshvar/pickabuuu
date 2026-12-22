import { Router, Request, Response } from "express";
import db from "../db";
import { ok, serverError } from "../utils/response";

const router = Router();

router.get("/", async (_req: Request, res: Response) => {
  try {
    const [rows] = await db.query(`
      SELECT slug as value, name as label, 
             CASE 
               WHEN slug IN ('birthday', 'milestone_birthday', 'first_birthday', 'wedding', 'anniversary', 'baby_shower', 'housewarming', 'engagement') THEN 'Popular'
               WHEN slug IN ('diwali', 'dhanteras', 'holi', 'raksha_bandhan', 'bhai_dooj', 'navratri', 'ganesh_chaturthi', 'janmashtami', 'makar_sankranti', 'pongal', 'onam', 'ugadi', 'vishu', 'baisakhi', 'chhath', 'lohri', 'eid', 'ramzan', 'christmas', 'easter', 'guru_nanak_jayanti', 'parsi_navjote') THEN 'Festivals'
               WHEN slug = 'other' THEN 'Other'
               ELSE 'Special Days'
             END as group_name, 
             '#000' as theme_primary, 
             '#fff' as theme_bg
      FROM occasions WHERE is_active = 1 
      ORDER BY (CASE WHEN slug = 'birthday' THEN 0 WHEN slug = 'other' THEN 2 ELSE 1 END) ASC, name ASC
    `);
    return ok(res, rows);
  } catch (e) {
    return serverError(res, e);
  }
});

export default router;
