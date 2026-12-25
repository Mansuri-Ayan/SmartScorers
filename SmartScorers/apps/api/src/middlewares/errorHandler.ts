import type { ApiErrorResponse } from "@smartscorers/shared";
import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { AppError } from "../errors/AppError.js";

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    const body: ApiErrorResponse = {
      success: false,
      message: err.message,
      ...(err.code ? { code: err.code } : {}),
      ...(err.details ? { details: err.details } : {}),
    };
    res.status(err.statusCode).json(body);
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      code: "VALIDATION_ERROR",
      details: err.flatten().fieldErrors,
    } satisfies ApiErrorResponse);
    return;
  }

  logger.error({ err, requestId: req.requestId, path: req.originalUrl }, "Unhandled error");

  res.status(500).json({
    success: false,
    message: env.NODE_ENV === "production" ? "Internal server error" : err instanceof Error ? err.message : "Internal server error",
    code: "INTERNAL_ERROR",
  } satisfies ApiErrorResponse);
}
