import type { HealthStatusPayload } from "@smartscorers/shared";
import type { ValkeyPingResult } from "../lib/valkey.js";
import type { Database } from "../repositories/contracts/database.js";

export interface HealthServiceDeps {
  database: Database;
  pingValkey: () => Promise<ValkeyPingResult>;
}

export function createHealthService({ database, pingValkey }: HealthServiceDeps) {
  return {
    async getStatus(options?: { includeDetails?: boolean }): Promise<HealthStatusPayload> {
      const [db, valkey] = await Promise.all([database.ping(), pingValkey()]);
      const status = db.ok && valkey.ok ? "ok" : db.ok || valkey.ok ? "degraded" : "down";
      const timestamp = new Date().toISOString();

      if (!options?.includeDetails) {
        return {
          status,
          timestamp,
          services: {
            postgres: { ok: db.ok },
            valkey: { ok: valkey.ok },
          },
        };
      }

      return {
        status,
        uptimeSec: Math.round(process.uptime()),
        timestamp,
        services: {
          postgres: {
            ok: db.ok,
            latencyMs: db.latencyMs,
            details: db.ok ? { database: db.database, user: db.user } : undefined,
            error: db.error,
          },
          valkey: {
            ok: valkey.ok,
            latencyMs: valkey.latencyMs,
            details: valkey.ok ? { response: valkey.response } : undefined,
            error: valkey.error,
          },
        },
      };
    },
  };
}
