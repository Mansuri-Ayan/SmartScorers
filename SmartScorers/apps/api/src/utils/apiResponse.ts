import type { ApiSuccessResponse } from "@smartscorers/shared";
import type { Response } from "express";

export function sendSuccess<T>(
  res: Response,
  data: T,
  options?: { statusCode?: number; message?: string; meta?: Record<string, unknown> },
): void {
  const payload: ApiSuccessResponse<T> = {
    success: true,
    data,
    ...(options?.message ? { message: options.message } : {}),
    ...(options?.meta ? { meta: options.meta } : {}),
  };
  res.status(options?.statusCode ?? 200).json(payload);
}
