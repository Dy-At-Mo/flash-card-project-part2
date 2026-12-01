import type { ErrorRequestHandler } from "express";
import { MulterError } from "multer";
import { ApplicationError } from "../lib/errors.ts";
import { cleanupUploadedFiles, type UploadedCardFiles } from "../lib/upload.ts";

export const errorHandler: ErrorRequestHandler = async (err, req, res, _next) => {
  if (req.files && !Array.isArray(req.files)) {
    await cleanupUploadedFiles(req.files as UploadedCardFiles);
  }

  if (err instanceof MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      res.status(400).json({ error: "Image file exceeds 5MB limit" });
      return;
    }
    res.status(400).json({ error: err.message });
    return;
  }

  if (err instanceof ApplicationError) {
    const body: { error: string; details?: unknown } = { error: err.message };
    if (err.details !== undefined) {
      body.details = err.details;
    }
    res.status(err.statusCode).json(body);
    return;
  }

  if (err instanceof SyntaxError && "status" in err && (err as { status?: number }).status === 400) {
    res.status(400).json({ error: "Invalid JSON payload" });
    return;
  }

  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Internal server error" });
};
