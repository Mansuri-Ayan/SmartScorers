import { Router, type Router as ExpressRouter } from "express";
import { healthRouter } from "./health.router.js";

export const apiRouter: ExpressRouter = Router();

apiRouter.use("/health", healthRouter);
