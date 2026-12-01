import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { env } from "../lib/env.ts";
import { UnauthorizedError } from "../lib/errors.ts";
import { jwtPayloadSchema } from "../validation-schemas/auth.ts";

export const AUTH_COOKIE_NAME = "flashcards_token";

export const checkAuth: RequestHandler = (req, _res, next) => {
  const cookies = req.cookies as Record<string, unknown> | undefined;
  const token = cookies?.[AUTH_COOKIE_NAME];

  if (typeof token !== "string" || !token) {
    next(new UnauthorizedError("Authentication required"));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const parsed = jwtPayloadSchema.safeParse(decoded);
    if (!parsed.success) {
      next(new UnauthorizedError("Authentication required"));
      return;
    }
    req.user = parsed.data;
    next();
  } catch {
    next(new UnauthorizedError("Authentication required"));
  }
};
