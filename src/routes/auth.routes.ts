import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import { Router, type CookieOptions, type Response } from "express";
import jwt from "jsonwebtoken";
import { db } from "../db/index.ts";
import { users } from "../db/schema.ts";
import { env } from "../lib/env.ts";
import { ConflictError, UnauthorizedError } from "../lib/errors.ts";
import { toUserDto } from "../lib/mappers.ts";
import { AUTH_COOKIE_NAME, checkAuth } from "../middleware/checkAuth.ts";
import { validateBody } from "../middleware/validate.ts";
import {
  loginSchema,
  registerSchema,
  type LoginInput,
  type RegisterInput,
} from "../validation-schemas/auth.ts";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function getAuthCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    maxAge: SEVEN_DAYS_MS,
  };
}

function setAuthCookie(res: Response, userId: number, email: string): void {
  const token = jwt.sign({ userId, email }, env.JWT_SECRET, {
    expiresIn: "7d",
  });
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
}

export const authRouter = Router();

authRouter.post("/register", validateBody(registerSchema), async (req, res) => {
  const { email, password } = req.body as RegisterInput;

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing) {
    throw new ConflictError("Email is already registered");
  }

  const passwordHash = await bcrypt.hash(password, 10);

  let created;
  try {
    [created] = await db
      .insert(users)
      .values({ email, passwordHash })
      .returning();
  } catch (err) {
    if ((err as { code?: string }).code === "23505") {
      throw new ConflictError("Email is already registered");
    }
    throw err;
  }

  if (!created) {
    throw new Error("Failed to create user");
  }

  setAuthCookie(res, created.id, created.email);
  res.status(201).json({ user: toUserDto(created) });
});

authRouter.post("/login", validateBody(loginSchema), async (req, res) => {
  const { email, password } = req.body as LoginInput;

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!user) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new UnauthorizedError("Invalid email or password");
  }

  setAuthCookie(res, user.id, user.email);
  res.json({ user: toUserDto(user) });
});

authRouter.post("/logout", (_req, res) => {
  const { maxAge: _maxAge, ...clearOptions } = getAuthCookieOptions();
  res.clearCookie(AUTH_COOKIE_NAME, clearOptions);
  res.json({ ok: true });
});

authRouter.get("/me", checkAuth, async (req, res) => {
  const userId = req.user?.userId;
  if (!userId) {
    throw new UnauthorizedError("Authentication required");
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) {
    throw new UnauthorizedError("Authentication required");
  }

  res.json({ user: toUserDto(user) });
});
