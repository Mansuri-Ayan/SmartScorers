import { Router, type Router as ExpressRouter } from "express";
import { accessRouter } from "./access.router.js";
import { authRouter } from "./auth.router.js";
import { healthRouter } from "./health.router.js";
import { tenantsRouter } from "./tenants.router.js";

export const apiRouter: ExpressRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/access", accessRouter);
apiRouter.use("/tenants", tenantsRouter);
