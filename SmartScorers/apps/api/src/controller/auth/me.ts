import type { Request, Response } from "express";
import { UnauthorizedError } from "../../errors/UnauthorizedError.js";
import { refreshTokenRepository, unitOfWork, usersRepository } from "../../repositories/index.js";
import { createAuthService } from "../../services/auth.service.js";
import { sendSuccess } from "../../utils/apiResponse.js";

const authService = createAuthService({
  usersRepo: usersRepository,
  refreshTokenRepo: refreshTokenRepository,
  unitOfWork,
});

export async function meController(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new UnauthorizedError("Authentication required", "UNAUTHORIZED");
  }

  const profile = await authService.getMe({
    userId: req.user.userId,
    branchId: req.user.branchId,
  });
  sendSuccess(res, profile);
}
