import type { JwtPayload } from "../validation-schemas/auth.ts";

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export {};
