import type { Pool } from "pg";
import { createPgPool, createPrismaClient, type PrismaClient } from "./client.js";

export interface DatabasePingResult {
  ok: boolean;
  latencyMs: number;
  database?: string;
  user?: string;
  error?: string;
}

export interface Database {
  readonly prisma: PrismaClient;
  readonly pool: Pool;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  ping(): Promise<DatabasePingResult>;
}

/** Build the PostgreSQL + Prisma database handle with connect, disconnect, and ping. */
export function createDatabase(connectionString: string): Database {
  const pool = createPgPool(connectionString);
  const prisma = createPrismaClient(pool);

  return {
    prisma,
    pool,
    async connect() {
      await prisma.$connect();
      await prisma.$queryRaw`SELECT 1`;
    },
    async disconnect() {
      await prisma.$disconnect();
      await pool.end();
    },
    async ping(): Promise<DatabasePingResult> {
      const start = performance.now();
      try {
        const rows = await prisma.$queryRaw<Array<{ db: string; usr: string }>>`
          SELECT current_database() AS db, current_user AS usr
        `;
        const row = rows[0];
        return {
          ok: true,
          latencyMs: Math.round((performance.now() - start) * 100) / 100,
          database: row?.db,
          user: row?.usr,
        };
      } catch (err) {
        return {
          ok: false,
          latencyMs: Math.round((performance.now() - start) * 100) / 100,
          error: err instanceof Error ? err.message : "Database ping failed",
        };
      }
    },
  };
}
