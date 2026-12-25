import {
  createBranchSchema,
  createInstituteSchema,
  instituteIdParamSchema,
} from "@smartscorers/shared";
import type { Request, Response } from "express";
import { requireActorContext } from "../../middlewares/isAuthorized.js";
import {
  accessRepository,
  tenantsRepository,
  unitOfWork,
  usersRepository,
} from "../../repositories/index.js";
import { createTenantsService } from "../../services/tenants.service.js";
import { sendSuccess } from "../../utils/apiResponse.js";

const tenantsService = createTenantsService({
  tenantsRepo: tenantsRepository,
  accessRepo: accessRepository,
  usersRepo: usersRepository,
  unitOfWork,
});

export async function createInstituteController(req: Request, res: Response): Promise<void> {
  const actor = requireActorContext(req);
  const body = createInstituteSchema.parse(req.body);
  const ipAddress = req.ip ? req.ip.slice(0, 45) : null;
  const result = await tenantsService.onboardInstitute(body, actor, ipAddress);
  sendSuccess(res, result, { statusCode: 201, message: "Institute onboarded" });
}

export async function createBranchController(req: Request, res: Response): Promise<void> {
  const actor = requireActorContext(req);
  const { id } = instituteIdParamSchema.parse(req.params);
  const body = createBranchSchema.parse(req.body);
  const branch = await tenantsService.createBranch(id, body, actor);
  sendSuccess(res, branch, { statusCode: 201, message: "Branch created" });
}
