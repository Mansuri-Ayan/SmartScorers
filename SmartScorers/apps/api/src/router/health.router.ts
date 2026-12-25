import { Router, type Router as ExpressRouter } from "express";
import { readHealth } from "../controller/health/read.js";

export const healthRouter: ExpressRouter = Router();

healthRouter.get("/", readHealth);
