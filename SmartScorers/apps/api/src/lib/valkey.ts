import { Redis } from "ioredis";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";

export interface ValkeyPingResult {
  ok: boolean;
  latencyMs: number;
  response?: string;
  error?: string;
}

/** Valkey client configured to fail fast when offline so reads can fall back to PostgreSQL. */
export const valkey = new Redis({
  host: env.VALKEY_HOST,
  port: env.VALKEY_PORT,
  password: env.VALKEY_PASSWORD,
  lazyConnect: true,
  connectTimeout: 2_000,
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
  retryStrategy(times) {
    if (times > 3) return null;
    return Math.min(times * 200, 1_000);
  },
});

valkey.on("error", (err) => {
  logger.warn({ err: err.message }, "Valkey connection error");
});

/** Connect if needed and verify Valkey responds with PONG. */
export async function pingValkey(): Promise<ValkeyPingResult> {
  const start = performance.now();
  try {
    if (valkey.status === "wait") {
      await valkey.connect();
    }
    const response = await valkey.ping();
    return {
      ok: response === "PONG",
      latencyMs: Math.round((performance.now() - start) * 100) / 100,
      response,
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Math.round((performance.now() - start) * 100) / 100,
      error: err instanceof Error ? err.message : "Valkey ping failed",
    };
  }
}

/** Gracefully close the Valkey connection. */
export async function disconnectValkey(): Promise<void> {
  if (valkey.status !== "end") {
    await valkey.quit().catch(() => {
      valkey.disconnect();
    });
  }
}
