import multer from "multer";
import path from "path";
import fs from "fs";
import { Request, Response, NextFunction } from "express";
import { uuid } from "../utils/uuid";

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);

const MAGIC_SIGNATURES: { mime: string; bytes: number[]; offset?: number }[] = [
  { mime: "image/jpeg",  bytes: [0xFF, 0xD8, 0xFF] },
  { mime: "image/png",   bytes: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A] },
  { mime: "image/gif",   bytes: [0x47, 0x49, 0x46, 0x38] },
  { mime: "image/webp",  bytes: [0x52, 0x49, 0x46, 0x46], offset: 0 }, // "RIFF" at 0
];

function detectMimeFromBuffer(buf: Buffer): string | null {
  for (const sig of MAGIC_SIGNATURES) {
    const start = sig.offset ?? 0;
    const match = sig.bytes.every((b, i) => buf[start + i] === b);
    if (!match) continue;
    // Extra check for WebP: bytes 8-11 must be "WEBP"
    if (sig.mime === "image/webp") {
      if (buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) return sig.mime;
      continue;
    }
    return sig.mime;
  }
  return null;
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dir = process.env.UPLOAD_DIR || "./uploads";
    try { fs.mkdirSync(dir, { recursive: true }); } catch { /* already exists */ }
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuid()}${ext}`);
  },
});

const fileFilter = (_req: Express.Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    cb(new Error("Only image files are allowed (jpg, png, webp, gif)"));
    return;
  }
  cb(null, true);
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

// Post-upload magic-byte verification — place after upload.single/array()
export function verifyImageMagicBytes(req: Request, res: Response, next: NextFunction): void {
  const files: Express.Multer.File[] = [];
  if (req.file) files.push(req.file);
  if (Array.isArray(req.files)) files.push(...req.files);
  else if (req.files) {
    for (const key in req.files as Record<string, Express.Multer.File[]>) {
      files.push(...(req.files as Record<string, Express.Multer.File[]>)[key]);
    }
  }

  if (files.length === 0) { next(); return; }

  try {
    for (const file of files) {
      const buf = Buffer.alloc(12);
      const fd = fs.openSync(file.path, "r");
      fs.readSync(fd, buf, 0, 12, 0);
      fs.closeSync(fd);

      const detected = detectMimeFromBuffer(buf);
      if (!detected) {
        for (const f of files) fs.unlink(f.path, () => {});
        res.status(400).json({ error: `File content is not a recognised image format: ${file.originalname}` });
        return;
      }
    }
    next();
  } catch {
    for (const f of files) fs.unlink(f.path, () => {});
    res.status(500).json({ error: "Could not verify file type" });
  }
}
