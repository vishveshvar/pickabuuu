import { Router, Request, Response } from "express";
import path from "path";
import fs from "fs";
import { upload, verifyImageMagicBytes } from "../middleware/upload";
import { requireAuth } from "../middleware/auth";
import { ok, serverError, badRequest } from "../utils/response";
import sharp from "sharp";

const router = Router();

// POST /api/upload/image
router.post("/image", requireAuth, upload.single("file"), verifyImageMagicBytes, async (req: Request, res: Response) => {
  try {
    if (!req.file) return badRequest(res, "No file uploaded");
    
    const file = req.file;
    const dir = process.env.UPLOAD_DIR || "./uploads";
    const baseUrl = process.env.UPLOAD_BASE_URL || "http://localhost:4000/uploads";

    const ext = path.extname(file.originalname).toLowerCase();
    const basename = path.basename(file.path, ext);
    const outFilename = `${basename}-opt.webp`;
    const outPath = path.join(dir, outFilename);

    try {
      // Auto compress to optimized WebP (max 1200px, quality 85, auto-orient from EXIF)
      await sharp(file.path)
        .rotate()
        .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 85, effort: 4 })
        .toFile(outPath);

      // Clean up raw original uncompressed upload file to save storage
      if (fs.existsSync(file.path) && file.path !== outPath) {
        fs.unlink(file.path, () => {});
      }

      const url = `${baseUrl}/${outFilename}`;
      return ok(res, { url });
    } catch (sharpErr) {
      // Fallback to original file if sharp conversion fails
      const fallbackUrl = `${baseUrl}/${path.basename(file.path)}`;
      return ok(res, { url: fallbackUrl });
    }
  } catch (e) { return serverError(res, e); }
});

// POST /api/upload/cover
router.post("/cover", requireAuth, upload.single("file"), verifyImageMagicBytes, async (req: Request, res: Response) => {
  try {
    if (!req.file) return badRequest(res, "No file uploaded");
    
    const file = req.file;
    const dir = process.env.UPLOAD_DIR || "./uploads";
    const baseUrl = process.env.UPLOAD_BASE_URL || "http://localhost:4000/uploads";
    
    // Original extension and basename
    const ext = path.extname(file.originalname).toLowerCase();
    const basename = path.basename(file.path, ext); // e.g. uuid
    
    const widths = [320, 640, 1024, 1600];
    const variants: Record<string, string> = {};
    
    // Generate each variant as WebP
    for (const width of widths) {
      const outFilename = `${basename}-${width}w.webp`;
      const outPath = path.join(dir, outFilename);
      
      await sharp(file.path)
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toFile(outPath);
        
      variants[`${width}w`] = `${baseUrl}/${outFilename}`;
    }
    
    // Also convert the original to webp if we want, or just return the original URL
    const originalUrl = `${baseUrl}/${path.basename(file.path)}`;
    
    return ok(res, { url: originalUrl, variants });
  } catch (e) { 
    return serverError(res, e); 
  }
});

export default router;
