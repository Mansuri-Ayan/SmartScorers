import path from "node:path";
import { pathToFileURL } from "node:url";
import { PERMISSION_CATALOG, SYSTEM_ROLES, SYSTEM_ROLE_CODES } from "@smartscorers/shared";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import { createDatabase } from "./database.js";
import type { PrismaClient } from "./generated/prisma/client.js";
import { applyDbScopeToTx, runWithDbScope } from "./tenantContext.js";

export interface AccessSeedSummary {
  permissionsSynced: number;
  rolesSynced: number;
  rolePermissionsCreated: number;
}

export interface SaasAdminSeedInput {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  resetPassword?: boolean;
}

export interface SaasAdminSeedResult {
  status: "created" | "already_exists" | "updated_password" | "skipped";
  userId?: string;
  email?: string;
  reason?: string;
}

const SEED_PERMISSION_SELECT = {
  id: true,
  key: true,
  module: true,
  action: true,
  displayName: true,
  description: true,
  minScope: true,
  isDangerous: true,
  isActive: true,
} as const;

const SEED_ROLE_SELECT = {
  id: true,
  code: true,
  name: true,
  description: true,
  scope: true,
  isSystem: true,
  isDefault: true,
  isActive: true,
  deletedAt: true,
} as const;

/**
 * Idempotently sync canonical permission keys, the 5 system roles
 * (saas_admin, institute_owner, faculty, student, public_student),
 * and missing default role-permission grants (instituteId = null).
 */
export async function seedAccessDefaults(prisma: PrismaClient): Promise<AccessSeedSummary> {
  return prisma.$transaction(
    async (tx) => {
      await applyDbScopeToTx(tx, { instituteId: null, bypassRls: true });
      return runWithDbScope({ instituteId: null, bypassRls: true, inTransaction: true }, async () => {
      const existingPermissions = await tx.permission.findMany({
        select: SEED_PERMISSION_SELECT,
      });
      const existingPermByKey = new Map(existingPermissions.map((p) => [p.key, p]));
      const permissionIdByKey = new Map<string, string>();

      const newPermissions = PERMISSION_CATALOG.filter((p) => !existingPermByKey.has(p.key));
      if (newPermissions.length > 0) {
        await tx.permission.createMany({
          data: newPermissions.map((perm) => ({
            module: perm.module,
            action: perm.action,
            key: perm.key,
            displayName: perm.displayName,
            description: perm.description,
            minScope: perm.minScope,
            isDangerous: perm.isDangerous,
            isActive: true,
          })),
        });
      }

      for (const perm of PERMISSION_CATALOG) {
        const current = existingPermByKey.get(perm.key);
        if (!current) {
          continue;
        }
        permissionIdByKey.set(current.key, current.id);
        const needsUpdate =
          current.module !== perm.module ||
          current.action !== perm.action ||
          current.displayName !== perm.displayName ||
          current.description !== perm.description ||
          current.minScope !== perm.minScope ||
          current.isDangerous !== perm.isDangerous ||
          !current.isActive;

        if (needsUpdate) {
          await tx.permission.update({
            where: { id: current.id },
            data: {
              module: perm.module,
              action: perm.action,
              displayName: perm.displayName,
              description: perm.description,
              minScope: perm.minScope,
              isDangerous: perm.isDangerous,
              isActive: true,
            },
            select: { id: true },
          });
        }
      }

      if (newPermissions.length > 0) {
        const createdRows = await tx.permission.findMany({
          where: { key: { in: newPermissions.map((p) => p.key) } },
          select: { id: true, key: true },
        });
        for (const row of createdRows) {
          permissionIdByKey.set(row.key, row.id);
        }
      }

      const obsoleteIds = existingPermissions
        .filter((p) => !permissionIdByKey.has(p.key))
        .map((p) => p.id);
      if (obsoleteIds.length > 0) {
        await tx.rolePermission.deleteMany({
          where: {
            instituteId: null,
            customisedByOwner: false,
            permissionId: { in: obsoleteIds },
          },
        });
        await tx.permission.updateMany({
          where: { id: { in: obsoleteIds }, isActive: true },
          data: { isActive: false },
        });
      }

      const existingRoles = await tx.role.findMany({
        where: {
          instituteId: null,
          code: { in: SYSTEM_ROLES.map((r) => r.code) },
        },
        select: {
          ...SEED_ROLE_SELECT,
          rolePermissions: {
            where: { instituteId: null },
            select: { permissionId: true },
          },
        },
      });
      const existingRoleByCode = new Map(existingRoles.map((r) => [r.code, r]));

      let rolesSynced = 0;
      let rolePermissionsCreated = 0;

      for (const roleDef of SYSTEM_ROLES) {
        const existingRole = existingRoleByCode.get(roleDef.code);
        let roleId: string;
        const existingPermissionIds = new Set<string>();

        if (existingRole) {
          roleId = existingRole.id;
          for (const rp of existingRole.rolePermissions) {
            existingPermissionIds.add(rp.permissionId);
          }

          const roleChanged =
            existingRole.name !== roleDef.name ||
            existingRole.description !== roleDef.description ||
            existingRole.scope !== roleDef.scope ||
            !existingRole.isSystem ||
            existingRole.isDefault !== roleDef.isDefault ||
            !existingRole.isActive ||
            existingRole.deletedAt !== null;

          if (roleChanged) {
            await tx.role.update({
              where: { id: roleId },
              data: {
                name: roleDef.name,
                description: roleDef.description,
                scope: roleDef.scope,
                isSystem: true,
                isDefault: roleDef.isDefault,
                isActive: true,
                deletedAt: null,
              },
              select: { id: true },
            });
          }
        } else {
          const createdRole = await tx.role.create({
            data: {
              instituteId: null,
              code: roleDef.code,
              name: roleDef.name,
              description: roleDef.description,
              scope: roleDef.scope,
              isSystem: true,
              isDefault: roleDef.isDefault,
              isActive: true,
            },
            select: { id: true },
          });
          roleId = createdRole.id;
        }

        rolesSynced += 1;

        const missingDefaults: Array<{
          instituteId: null;
          roleId: string;
          permissionId: string;
          effect: "ALLOW";
          customisedByOwner: false;
        }> = [];

        for (const permKey of roleDef.defaultPermissionKeys) {
          const permissionId = permissionIdByKey.get(permKey);
          if (permissionId && !existingPermissionIds.has(permissionId)) {
            missingDefaults.push({
              instituteId: null,
              roleId,
              permissionId,
              effect: "ALLOW",
              customisedByOwner: false,
            });
          }
        }

        if (missingDefaults.length > 0) {
          const inserted = await tx.rolePermission.createMany({
            data: missingDefaults,
          });
          rolePermissionsCreated += inserted.count;
        }
      }

      return {
        permissionsSynced: permissionIdByKey.size,
        rolesSynced,
        rolePermissionsCreated,
      };
      });
    },
    { maxWait: 10_000, timeout: 30_000 },
  );
}

/** Idempotently bootstrap a SAAS_ADMIN account from explicit credentials. */
export async function seedSaasAdmin(
  prisma: PrismaClient,
  input: SaasAdminSeedInput,
): Promise<SaasAdminSeedResult> {
  const email = input.email.trim().toLowerCase();
  const password = input.password;
  if (!email || password.length < 8) {
    return {
      status: "skipped",
      reason: "Valid SAAS_ADMIN_EMAIL and password (>= 8 chars) are required",
    };
  }

  return prisma.$transaction(async (tx) => {
    await applyDbScopeToTx(tx, { instituteId: null, bypassRls: true });
    return runWithDbScope({ instituteId: null, bypassRls: true, inTransaction: true }, async () => {
    const saasAdminRole = await tx.role.findFirst({
      where: {
        instituteId: null,
        code: SYSTEM_ROLE_CODES.SAAS_ADMIN,
        isActive: true,
        deletedAt: null,
      },
      select: { id: true },
    });

    if (!saasAdminRole) {
      throw new Error("System role saas_admin must be seeded before bootstrapping SAAS_ADMIN");
    }

    const existing = await tx.user.findUnique({
      where: { email },
      select: {
        id: true,
        userType: true,
        deletedAt: true,
        userRoles: {
          where: { roleId: saasAdminRole.id, branchId: null },
          select: { id: true },
        },
      },
    });

    if (existing) {
      if (existing.userType !== "SAAS_ADMIN" || existing.deletedAt !== null) {
        throw new Error(`Cannot bootstrap SAAS_ADMIN: ${email} belongs to a non-admin or deleted user`);
      }

      if (existing.userRoles.length === 0) {
        await tx.userRole.create({
          data: {
            instituteId: null,
            userId: existing.id,
            roleId: saasAdminRole.id,
            branchId: null,
          },
          select: { id: true },
        });
      }

      if (input.resetPassword) {
        const passwordHash = await bcrypt.hash(password, 12);
        await tx.user.update({
          where: { id: existing.id },
          data: {
            passwordHash,
            status: "ACTIVE",
            isEmailVerified: true,
            tokenVersion: { increment: 1 },
          },
          select: { id: true },
        });
        return { status: "updated_password", userId: existing.id, email };
      }

      return { status: "already_exists", userId: existing.id, email };
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const created = await tx.user.create({
      data: {
        instituteId: null,
        branchId: null,
        userType: "SAAS_ADMIN",
        firstName: input.firstName?.trim() || "Platform",
        lastName: input.lastName?.trim() || "Admin",
        email,
        passwordHash,
        status: "ACTIVE",
        isEmailVerified: true,
        userRoles: {
          create: [
            {
              instituteId: null,
              roleId: saasAdminRole.id,
              branchId: null,
            },
          ],
        },
      },
      select: { id: true, email: true },
    });

    return { status: "created", userId: created.id, email: created.email };
    });
  });
}

async function runSeedCli(): Promise<void> {
  dotenv.config({ path: path.resolve(import.meta.dirname, "../../../.env") });
  dotenv.config({ path: path.resolve(import.meta.dirname, "../../.env") });
  dotenv.config();

  const connectionString =
    process.env["DIRECT_DATABASE_URL"]?.trim() || process.env["DATABASE_URL"]?.trim();
  if (!connectionString) {
    throw new Error("DIRECT_DATABASE_URL or DATABASE_URL must be configured to run seed");
  }

  const db = createDatabase(connectionString);
  try {
    await db.connect();
    const summary = await seedAccessDefaults(db.prisma);
    console.log("SmartScorers access seed complete:", summary);

    const adminEmail = process.env["SAAS_ADMIN_EMAIL"]?.trim();
    const adminPassword = process.env["SAAS_ADMIN_PASSWORD"];
    if (adminEmail && adminPassword) {
      const adminResult = await seedSaasAdmin(db.prisma, {
        email: adminEmail,
        password: adminPassword,
        firstName: process.env["SAAS_ADMIN_FIRST_NAME"],
        lastName: process.env["SAAS_ADMIN_LAST_NAME"],
        resetPassword: process.env["SAAS_ADMIN_RESET_PASSWORD"] === "true",
      });
      console.log("SmartScorers SaaS Admin seed:", adminResult);
    }
  } finally {
    await db.disconnect();
  }
}

const entryArg = process.argv[1];
if (entryArg && import.meta.url === pathToFileURL(path.resolve(entryArg)).href) {
  runSeedCli().catch((err: unknown) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
}
