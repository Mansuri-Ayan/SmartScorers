import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "./generated/prisma/client.js";
import { applyDbScopeToTx, getDbScope, runWithDbScope } from "./tenantContext.js";

/** Create a bounded PostgreSQL pool suitable for a 1 GiB t3.micro server. */
export function createPgPool(connectionString: string): Pool {
  return new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
}

/** Create a Prisma 7 client that automatically enforces transaction-local RLS scope. */
export function createPrismaClient(pool: Pool): PrismaClient {
  const adapter = new PrismaPg(pool);
  const base = new PrismaClient({ adapter });

  const extended = base.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          const scope = getDbScope();
          if (!scope || scope.inTransaction) {
            return query(args);
          }

          return base.$transaction(async (tx) => {
            await applyDbScopeToTx(tx, scope);
            const modelKey = model.charAt(0).toLowerCase() + model.slice(1);
            const delegate = (
              tx as unknown as Record<string, Record<string, (a: unknown) => Promise<unknown>>>
            )[modelKey];
            const fn = delegate?.[operation];
            if (typeof fn !== "function") {
              throw new Error(`Unsupported Prisma operation ${model}.${operation}`);
            }
            return runWithDbScope({ ...scope, inTransaction: true }, () => fn.call(delegate, args));
          });
        },
      },
    },
  });

  return extended as unknown as PrismaClient;
}

export type { PrismaClient };
