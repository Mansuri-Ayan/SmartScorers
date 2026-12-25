import type { ApiErrorResponse } from "@smartscorers/shared";
import { rateLimit } from "express-rate-limit";

function buildRateLimitHandler(message: string) {
  return (_req: unknown, res: { status: (code: number) => { json: (body: ApiErrorResponse) => void } }) => {
    res.status(429).json({
      success: false,
      message,
      code: "RATE_LIMIT_EXCEEDED",
    });
  };
}

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: true,
  legacyHeaders: false,
  handler: buildRateLimitHandler("Too many requests, please try again later."),
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: buildRateLimitHandler("Too many authentication attempts, please try again later."),
});
