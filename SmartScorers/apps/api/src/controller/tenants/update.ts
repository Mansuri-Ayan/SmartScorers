import {
  branchParamsSchema,
  instituteIdParamSchema,
  updateBranchSchema,
  updateInstituteEntitlementsSchema,
  updateInstituteSchema,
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

export async function updateInstituteController(req: Request, res: Response): Promise<void> {
  const actor = requireActorContext(req);
  const { id } = instituteIdParamSchema.parse(req.params);
  const body = updateInstituteSchema.parse(req.body);
  const ipAddress = req.ip ? req.ip.slice(0, 45) : null;
  const updated = await tenantsService.updateInstitute(id, body, actor, ipAddress);
  sendSuccess(res, updated, { message: "Institute updated" });
}

export async function updateBranchController(req: Request, res: Response): Promise<void> {
  const actor = requireActorContext(req);
  const { id, branchId } = branchParamsSchema.parse(req.params);
  const body = updateBranchSchema.parse(req.body);
  const updated = await tenantsService.updateBranch(id, branchId, body, actor);
  sendSuccess(res, updated, { message: "Branch updated" });
}

export async function updateInstituteEntitlementsController(
  req: Request,
  res: Response,
): Promise<void> {
  const actor = requireActorContext(req);
  const { id } = instituteIdParamSchema.parse(req.params);
  const body = updateInstituteEntitlementsSchema.parse(req.body);
  const ipAddress = req.ip ? req.ip.slice(0, 45) : null;
  const result = await tenantsService.updateInstituteEntitlements(id, body, actor, ipAddress);
  sendSuccess(res, result, { message: "Institute entitlements updated" });
}
