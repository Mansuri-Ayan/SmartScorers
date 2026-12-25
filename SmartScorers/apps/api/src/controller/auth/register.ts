import { registerSchema } from "@smartscorers/shared";
import type { Request, Response } from "express";
import { extractClientMetadata, setRefreshCookie } from "../../lib/cookies.js";
import { refreshTokenRepository, unitOfWork, usersRepository } from "../../repositories/index.js";
import { createAuthService } from "../../services/auth.service.js";
import { sendSuccess } from "../../utils/apiResponse.js";

const authService = createAuthService({
  usersRepo: usersRepository,
  refreshTokenRepo: refreshTokenRepository,
  unitOfWork,
});

export async function registerController(req: Request, res: Response): Promise<void> {
  const body = registerSchema.parse(req.body);
  const result = await authService.register(body, extractClientMetadata(req));
  setRefreshCookie(res, result.refreshToken);
  sendSuccess(res, result.session, {
    statusCode: 201,
    message: "Account registered successfully",
  });
}
