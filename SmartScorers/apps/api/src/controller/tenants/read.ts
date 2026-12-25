import {
  branchListQuerySchema,
  entitlementListQuerySchema,
  instituteIdParamSchema,
  instituteListQuerySchema,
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

export async function listInstitutesController(req: Request, res: Response): Promise<void> {
  const actor = requireActorContext(req);
  const query = instituteListQuerySchema.parse(req.query);
  const result = await tenantsService.listInstitutes(query, actor);
  sendSuccess(res, result.items, { meta: { ...result.meta } });
}

export async function getInstituteByIdController(req: Request, res: Response): Promise<void> {
  const actor = requireActorContext(req);
  const { id } = instituteIdParamSchema.parse(req.params);
  const institute = await tenantsService.getInstituteById(id, actor);
  sendSuccess(res, institute);
}

export async function listBranchesController(req: Request, res: Response): Promise<void> {
  const actor = requireActorContext(req);
  const { id } = instituteIdParamSchema.parse(req.params);
  const query = branchListQuerySchema.parse(req.query);
  const result = await tenantsService.listBranches(id, query, actor);
  sendSuccess(res, result.items, { meta: { ...result.meta } });
}

export async function listInstituteEntitlementsController(
  req: Request,
  res: Response,
): Promise<void> {
  const actor = requireActorContext(req);
  const { id } = instituteIdParamSchema.parse(req.params);
  const query = entitlementListQuerySchema.parse(req.query);
  const result = await tenantsService.listInstituteEntitlements(id, query, actor);
  sendSuccess(res, result.items, { meta: { ...result.meta } });
}
