import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import multer from "multer";
import { BadRequestError } from "./errors.ts";

export const UPLOADS_DIR = path.resolve(process.cwd(), "uploads");
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = MIME_TO_EXT[file.mimetype] ?? path.extname(file.originalname).toLowerCase();
    cb(null, `${randomUUID()}${ext}`);
  },
});

export const cardImageUpload = multer({
  storage,
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
  },
  fileFilter: (_req, file, cb) => {
    if (!MIME_TO_EXT[file.mimetype]) {
      cb(new BadRequestError("Only JPEG, PNG, WebP, and GIF images are allowed"));
      return;
    }
    cb(null, true);
  },
}).fields([
  { name: "frontImage", maxCount: 1 },
  { name: "backImage", maxCount: 1 },
]);

export type UploadedCardFiles = {
  frontImage?: Express.Multer.File[];
  backImage?: Express.Multer.File[];
};

export async function deleteUploadedFile(filename: string | null | undefined): Promise<void> {
  if (!filename) return;
  const safeName = path.basename(filename);
  if (!safeName || safeName === ".gitkeep") return;

  try {
    await fs.unlink(path.join(UPLOADS_DIR, safeName));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error(`Failed to delete uploaded file ${safeName}:`, err);
    }
  }
}

export async function cleanupUploadedFiles(files: UploadedCardFiles | undefined): Promise<void> {
  if (!files) return;
  const frontFile = files.frontImage?.[0];
  const backFile = files.backImage?.[0];
  await Promise.all([
    deleteUploadedFile(frontFile?.filename),
    deleteUploadedFile(backFile?.filename),
  ]);
}
