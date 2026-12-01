import path from "node:path";
import cookieParser from "cookie-parser";
import express, { type Express } from "express";
import { UPLOADS_DIR } from "./lib/upload.ts";
import { errorHandler } from "./middleware/errorHandler.ts";
import { authRouter } from "./routes/auth.routes.ts";
import { collectionsRouter } from "./routes/collections.routes.ts";
import { flashcardsRouter } from "./routes/flashcards.routes.ts";

export function createApp(): Express {
  const app = express();

  app.use(cookieParser());
  app.use(express.json());

  app.use((req, _res, next) => {
    console.log(new Date().toLocaleString(), req.method, req.url);
    next();
  });

  app.use("/uploads", express.static(UPLOADS_DIR));
  app.use(express.static(path.resolve(process.cwd(), "public")));

  app.use("/api/auth", authRouter);
  app.use("/api/collections", collectionsRouter);
  app.use("/api/collections/:collectionId/cards", flashcardsRouter);

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  app.use(errorHandler);

  return app;
}
