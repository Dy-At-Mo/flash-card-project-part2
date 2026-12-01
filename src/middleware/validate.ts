import type { RequestHandler } from "express";
import { z, type ZodType } from "zod";
import { ValidationError } from "../lib/errors.ts";

export function validateBody<T>(schema: ZodType<T>): RequestHandler {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body ?? {});
    if (!parsed.success) {
      next(new ValidationError("Invalid request body", z.treeifyError(parsed.error)));
      return;
    }
    req.body = parsed.data;
    next();
  };
}

export function validateParams<T>(schema: ZodType<T>): RequestHandler {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.params);
    if (!parsed.success) {
      next(new ValidationError("Invalid route parameters", z.treeifyError(parsed.error)));
      return;
    }
    next();
  };
}
