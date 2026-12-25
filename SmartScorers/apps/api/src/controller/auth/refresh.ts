import type { Request, Response } from "express";
import {
  clearRefreshCookie,
  extractClientMetadata,
  readRefreshCookie,
  setRefreshCookie,
} from "../../lib/cookies.js";
import { refreshTokenRepository, unitOfWork, usersRepository } from "../../repositories/index.js";
import { createAuthService } from "../../services/auth.service.js";
import { sendSuccess } from "../../utils/apiResponse.js";

const authService = createAuthService({
  usersRepo: usersRepository,
  refreshTokenRepo: refreshTokenRepository,
  unitOfWork,
});

export async function refreshController(req: Request, res: Response): Promise<void> {
  const rawToken = readRefreshCookie(req);
  try {
    const result = await authService.refresh(rawToken, extractClientMetadata(req));
    setRefreshCookie(res, result.refreshToken);
    sendSuccess(res, result.session, {
      message: "Session refreshed",
    });
  } catch (err) {
    clearRefreshCookie(res);
    throw err;
  }
}
