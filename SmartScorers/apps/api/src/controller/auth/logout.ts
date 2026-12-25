import type { Request, Response } from "express";
import { clearRefreshCookie, readRefreshCookie } from "../../lib/cookies.js";
import { refreshTokenRepository, unitOfWork, usersRepository } from "../../repositories/index.js";
import { createAuthService } from "../../services/auth.service.js";
import { sendSuccess } from "../../utils/apiResponse.js";

const authService = createAuthService({
  usersRepo: usersRepository,
  refreshTokenRepo: refreshTokenRepository,
  unitOfWork,
});

export async function logoutController(req: Request, res: Response): Promise<void> {
  const rawToken = readRefreshCookie(req);
  await authService.logout(rawToken);
  clearRefreshCookie(res);
  sendSuccess(res, { loggedOut: true }, { message: "Logged out successfully" });
}
