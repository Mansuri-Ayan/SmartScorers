import {
  isPermissionAllowedForScope,
  type BranchListQueryParams,
  type CreateBranchBody,
  type CreateInstituteBody,
  type EntitlementListQueryParams,
  type InstituteListQueryParams,
  type PaginatedResult,
  type UpdateBranchBody,
  type UpdateInstituteBody,
  type UpdateInstituteEntitlementsBody,
} from "@smartscorers/shared";
import { BadRequestError } from "../errors/BadRequestError.js";
import { ConflictError } from "../errors/ConflictError.js";
import { ForbiddenError } from "../errors/ForbiddenError.js";
import { NotFoundError } from "../errors/NotFoundError.js";
import { hashPassword } from "../lib/password.js";
import type { AccessRepository } from "../repositories/contracts/access.repository.js";
import type { TenantsRepository } from "../repositories/contracts/tenants.repository.js";
import type { UnitOfWork } from "../repositories/contracts/unitOfWork.js";
import type { UsersRepository } from "../repositories/contracts/users.repository.js";
import type {
  ActorScopeContext,
  BranchDetail,
  BranchListItem,
  InstituteDetail,
  InstituteEntitlementEntry,
  InstituteListItem,
  OnboardedInstituteResult,
} from "../types/domain/index.js";
import { buildPaginationMeta, parsePagination } from "../utils/pagination.js";

export interface TenantsServiceDeps {
  tenantsRepo: TenantsRepository;
  accessRepo: AccessRepository;
  usersRepo: UsersRepository;
  unitOfWork: UnitOfWork;
}

function assertInstituteAccess(actor: ActorScopeContext, targetInstituteId: string): void {
  if (!actor.isPlatformAdmin && actor.instituteId !== targetInstituteId) {
    throw new ForbiddenError("Access denied for this institute", "FORBIDDEN");
  }
}

function assertPlatformAdmin(actor: ActorScopeContext): void {
  if (!actor.isPlatformAdmin) {
    throw new ForbiddenError("Platform administrator access is required", "FORBIDDEN");
  }
}

export function createTenantsService({
  tenantsRepo,
  accessRepo,
  usersRepo,
  unitOfWork,
}: TenantsServiceDeps) {
  async function resolveEntitlements(
    items: ReadonlyArray<{ permissionKey: string; isAllowed: boolean }>,
  ): Promise<Array<{ permissionId: string; permissionKey: string; isAllowed: boolean }>> {
    if (items.length === 0) {
      return [];
    }

    const deduped = new Map<string, boolean>();
    for (const item of items) {
      deduped.set(item.permissionKey, item.isAllowed);
    }

    const keys = Array.from(deduped.keys());
    for (const key of keys) {
      if (!isPermissionAllowedForScope(key, "INSTITUTE")) {
        throw new BadRequestError(
          `Permission '${key}' cannot be configured as an institute entitlement`,
          "INVALID_ENTITLEMENT_SCOPE",
        );
      }
    }

    const found = await accessRepo.findPermissionsByKeys(keys);
    const idByKey = new Map(found.map((entry) => [entry.key, entry.id]));
    const missing = keys.filter((k) => !idByKey.has(k));
    if (missing.length > 0) {
      throw new BadRequestError(
        `Unknown or inactive permission keys: ${missing.join(", ")}`,
        "UNKNOWN_PERMISSIONS",
      );
    }

    return keys.map((key) => ({
      permissionId: idByKey.get(key)!,
      permissionKey: key,
      isAllowed: deduped.get(key)!,
    }));
  }

  return {
    async listInstitutes(
      query: InstituteListQueryParams,
      actor: ActorScopeContext,
    ): Promise<PaginatedResult<InstituteListItem>> {
      assertPlatformAdmin(actor);
      const { page, limit } = parsePagination(query);
      const { items, totalItems } = await tenantsRepo.listInstitutes({
        page,
        limit,
        search: query.search,
        type: query.type,
        status: query.status,
      });

      return {
        items,
        meta: buildPaginationMeta(page, limit, totalItems),
      };
    },

    async getInstituteById(id: string, actor: ActorScopeContext): Promise<InstituteDetail> {
      assertInstituteAccess(actor, id);
      const institute = await tenantsRepo.findInstituteById(id);
      if (!institute) {
        throw new NotFoundError("Institute not found", "INSTITUTE_NOT_FOUND");
      }
      return institute;
    },

    async onboardInstitute(
      body: CreateInstituteBody,
      actor: ActorScopeContext,
      ipAddress: string | null,
    ): Promise<OnboardedInstituteResult> {
      assertPlatformAdmin(actor);

      const existingOwner = await usersRepo.findLoginCandidateByEmail(body.owner.email);
      if (existingOwner) {
        throw new ConflictError("Owner email is already registered", "OWNER_EMAIL_EXISTS");
      }

      const resolvedEntitlements = await resolveEntitlements(body.entitlements ?? []);
      const passwordHash = await hashPassword(body.owner.password);

      const mainBranchInput = {
        code: body.mainBranch?.code ?? "main",
        name: body.mainBranch?.name ?? "Main Branch",
        email: body.mainBranch?.email ?? body.email,
        phone: body.mainBranch?.phone ?? body.phone,
        address: body.mainBranch?.address ?? body.address ?? null,
        city: body.mainBranch?.city ?? body.city,
        state: body.mainBranch?.state ?? body.state,
        pincode: body.mainBranch?.pincode ?? body.pincode,
      };

      return unitOfWork.run(async (repos) => {
        const result = await repos.tenants.onboardInstitute({
          code: body.code,
          name: body.name,
          type: body.type,
          ownerName: body.ownerName,
          email: body.email,
          phone: body.phone,
          address: body.address ?? null,
          city: body.city,
          state: body.state,
          country: body.country,
          pincode: body.pincode,
          gstNumber: body.gstNumber ?? null,
          maxBranches: body.maxBranches,
          owner: {
            firstName: body.owner.firstName,
            lastName: body.owner.lastName,
            email: body.owner.email,
            phone: body.owner.phone ?? null,
            passwordHash,
          },
          mainBranch: mainBranchInput,
          entitlements: resolvedEntitlements.map((e) => ({
            permissionId: e.permissionId,
            isAllowed: e.isAllowed,
          })),
          assignedBy: actor.userId,
        });

        await repos.audit.logEvent({
          instituteId: result.institute.id,
          branchId: result.mainBranch.id,
          actorUserId: actor.userId,
          scope: "ENTITLEMENT",
          action: "INSTITUTE_ONBOARDED",
          targetType: "institute",
          targetId: result.institute.id,
          newValue: {
            code: result.institute.code,
            maxBranches: result.institute.maxBranches,
            ownerUserId: result.ownerUser.id,
          },
          ipAddress,
        });

        return result;
      });
    },

    async updateInstitute(
      id: string,
      body: UpdateInstituteBody,
      actor: ActorScopeContext,
      ipAddress: string | null,
    ): Promise<InstituteDetail> {
      assertPlatformAdmin(actor);

      const guard = await tenantsRepo.findInstituteGuardById(id);
      if (!guard) {
        throw new NotFoundError("Institute not found", "INSTITUTE_NOT_FOUND");
      }

      return unitOfWork.run(async (repos) => {
        const updated = await repos.tenants.updateInstitute(id, body);

        if (body.status !== undefined || body.maxBranches !== undefined) {
          await repos.audit.logEvent({
            instituteId: id,
            actorUserId: actor.userId,
            scope: "ENTITLEMENT",
            action: "INSTITUTE_UPDATED",
            targetType: "institute",
            targetId: id,
            oldValue: { status: guard.status, maxBranches: guard.maxBranches },
            newValue: { status: updated.status, maxBranches: updated.maxBranches },
            ipAddress,
          });
        }

        return updated;
      });
    },

    async deleteInstitute(
      id: string,
      actor: ActorScopeContext,
      ipAddress: string | null,
    ): Promise<void> {
      assertPlatformAdmin(actor);

      const guard = await tenantsRepo.findInstituteGuardById(id);
      if (!guard) {
        throw new NotFoundError("Institute not found", "INSTITUTE_NOT_FOUND");
      }

      await unitOfWork.run(async (repos) => {
        await repos.tenants.softDeleteInstitute(id);
        await repos.audit.logEvent({
          instituteId: id,
          actorUserId: actor.userId,
          scope: "ENTITLEMENT",
          action: "INSTITUTE_DEACTIVATED",
          targetType: "institute",
          targetId: id,
          oldValue: { status: guard.status },
          newValue: { status: "INACTIVE" },
          ipAddress,
        });
      });
    },

    async listBranches(
      instituteId: string,
      query: BranchListQueryParams,
      actor: ActorScopeContext,
    ): Promise<PaginatedResult<BranchListItem>> {
      assertInstituteAccess(actor, instituteId);

      const guard = await tenantsRepo.findInstituteGuardById(instituteId);
      if (!guard) {
        throw new NotFoundError("Institute not found", "INSTITUTE_NOT_FOUND");
      }

      const { page, limit } = parsePagination(query);
      const { items, totalItems } = await tenantsRepo.listBranches(instituteId, {
        page,
        limit,
        search: query.search,
        isActive: query.isActive,
      });

      return {
        items,
        meta: buildPaginationMeta(page, limit, totalItems),
      };
    },

    async createBranch(
      instituteId: string,
      body: CreateBranchBody,
      actor: ActorScopeContext,
    ): Promise<BranchDetail> {
      assertInstituteAccess(actor, instituteId);

      return unitOfWork.run(async (repos) => {
        const guard = await repos.tenants.findInstituteGuardById(instituteId);
        if (!guard) {
          throw new NotFoundError("Institute not found", "INSTITUTE_NOT_FOUND");
        }

        const activeCount = await repos.tenants.countActiveBranches(instituteId);
        if (activeCount >= guard.maxBranches) {
          throw new ConflictError(
            `Branch limit reached (${guard.maxBranches} maximum branches)`,
            "MAX_BRANCHES_REACHED",
          );
        }

        return repos.tenants.createBranch(instituteId, {
          code: body.code,
          name: body.name,
          email: body.email ?? null,
          phone: body.phone ?? null,
          address: body.address ?? null,
          city: body.city,
          state: body.state,
          pincode: body.pincode,
          isMainBranch: body.isMainBranch,
          isActive: body.isActive,
        });
      });
    },

    async updateBranch(
      instituteId: string,
      branchId: string,
      body: UpdateBranchBody,
      actor: ActorScopeContext,
    ): Promise<BranchDetail> {
      assertInstituteAccess(actor, instituteId);

      const guard = await tenantsRepo.findBranchGuardById(instituteId, branchId);
      if (!guard) {
        throw new NotFoundError("Branch not found", "BRANCH_NOT_FOUND");
      }

      if (guard.isMainBranch && body.isActive === false) {
        throw new ConflictError(
          "Main branch cannot be deactivated",
          "MAIN_BRANCH_PROTECTED",
        );
      }

      return tenantsRepo.updateBranch(instituteId, branchId, body);
    },

    async deleteBranch(
      instituteId: string,
      branchId: string,
      actor: ActorScopeContext,
    ): Promise<void> {
      assertInstituteAccess(actor, instituteId);

      const guard = await tenantsRepo.findBranchGuardById(instituteId, branchId);
      if (!guard) {
        throw new NotFoundError("Branch not found", "BRANCH_NOT_FOUND");
      }

      if (guard.isMainBranch) {
        throw new ConflictError(
          "Main branch cannot be deleted",
          "MAIN_BRANCH_PROTECTED",
        );
      }

      await tenantsRepo.softDeleteBranch(instituteId, branchId);
    },

    async listInstituteEntitlements(
      instituteId: string,
      query: EntitlementListQueryParams,
      actor: ActorScopeContext,
    ): Promise<PaginatedResult<InstituteEntitlementEntry>> {
      assertInstituteAccess(actor, instituteId);

      const guard = await tenantsRepo.findInstituteGuardById(instituteId);
      if (!guard) {
        throw new NotFoundError("Institute not found", "INSTITUTE_NOT_FOUND");
      }

      const { page, limit } = parsePagination(query);
      const { items, totalItems } = await tenantsRepo.listInstituteEntitlements(instituteId, {
        page,
        limit,
        search: query.search,
        module: query.module,
        allowedOnly: query.allowedOnly,
      });

      return {
        items,
        meta: buildPaginationMeta(page, limit, totalItems),
      };
    },

    async updateInstituteEntitlements(
      instituteId: string,
      body: UpdateInstituteEntitlementsBody,
      actor: ActorScopeContext,
      ipAddress: string | null,
    ): Promise<{ updatedCount: number }> {
      assertPlatformAdmin(actor);

      const guard = await tenantsRepo.findInstituteGuardById(instituteId);
      if (!guard) {
        throw new NotFoundError("Institute not found", "INSTITUTE_NOT_FOUND");
      }

      const resolved = await resolveEntitlements(body.entitlements);

      return unitOfWork.run(async (repos) => {
        const updatedCount = await repos.tenants.upsertInstituteEntitlements(
          instituteId,
          actor.userId,
          resolved.map((e) => ({
            permissionId: e.permissionId,
            isAllowed: e.isAllowed,
          })),
        );

        if (updatedCount > 0) {
          await repos.audit.logEvents(
            resolved.map((e) => ({
              instituteId,
              actorUserId: actor.userId,
              scope: "ENTITLEMENT" as const,
              action: e.isAllowed ? "ENTITLEMENT_ENABLED" : "ENTITLEMENT_DISABLED",
              targetType: "institute",
              targetId: instituteId,
              permissionKey: e.permissionKey,
              newValue: { isAllowed: e.isAllowed },
              ipAddress,
            })),
          );
        }

        return { updatedCount };
      });
    },
  };
}
