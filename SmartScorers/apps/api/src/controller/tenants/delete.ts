import { branchParamsSchema, instituteIdParamSchema } from "@smartscorers/shared";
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

export async function deleteInstituteController(req: Request, res: Response): Promise<void> {
  const actor = requireActorContext(req);
  const { id } = instituteIdParamSchema.parse(req.params);
  const ipAddress = req.ip ? req.ip.slice(0, 45) : null;
  await tenantsService.deleteInstitute(id, actor, ipAddress);
  sendSuccess(res, { deleted: true }, { message: "Institute deactivated" });
}

export async function deleteBranchController(req: Request, res: Response): Promise<void> {
  const actor = requireActorContext(req);
  const { id, branchId } = branchParamsSchema.parse(req.params);
  await tenantsService.deleteBranch(id, branchId, actor);
  sendSuccess(res, { deleted: true }, { message: "Branch deleted" });
}
