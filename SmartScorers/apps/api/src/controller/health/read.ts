import type { Request, Response } from "express";
import { pingValkey } from "../../lib/valkey.js";
import { database } from "../../repositories/index.js";
import { createHealthService } from "../../services/health.service.js";
import { sendSuccess } from "../../utils/apiResponse.js";

const healthService = createHealthService({ database, pingValkey });

function isDirectLoopback(req: Request): boolean {
  if (req.header("x-forwarded-for") || req.header("x-real-ip")) {
    return false;
  }
  const addr = req.socket.remoteAddress ?? "";
  return addr === "127.0.0.1" || addr === "::1" || addr === "::ffff:127.0.0.1";
}

export async function readHealth(req: Request, res: Response): Promise<void> {
  const payload = await healthService.getStatus({
    includeDetails: isDirectLoopback(req),
  });
  const statusCode = payload.services.postgres.ok ? 200 : 503;
  sendSuccess(res, payload, { statusCode });
}
