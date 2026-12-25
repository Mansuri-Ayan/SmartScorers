import { loginSchema, registerSchema } from "@smartscorers/shared";
import { Router, type Router as ExpressRouter } from "express";
import { loginController } from "../controller/auth/login.js";
import { logoutController } from "../controller/auth/logout.js";
import { meController } from "../controller/auth/me.js";
import { refreshController } from "../controller/auth/refresh.js";
import { registerController } from "../controller/auth/register.js";
import { isAuthenticated } from "../middlewares/isAuthenticated.js";
import { authLimiter } from "../middlewares/rateLimiter.js";
import { tenantContext } from "../middlewares/tenantContext.js";
import { validateRequest } from "../middlewares/validateRequest.js";

export const authRouter: ExpressRouter = Router();

authRouter.post(
  "/register",
  authLimiter,
  validateRequest({ body: registerSchema }),
  registerController,
);

authRouter.post(
  "/login",
  authLimiter,
  validateRequest({ body: loginSchema }),
  loginController,
);

authRouter.post("/refresh", authLimiter, refreshController);
authRouter.post("/logout", logoutController);
authRouter.get("/me", isAuthenticated, tenantContext, meController);
