import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { disconnectValkey, pingValkey } from "./lib/valkey.js";
import { database } from "./repositories/index.js";

async function connectDatabaseWithRetry(maxAttempts = 5, delayMs = 1_500): Promise<void> {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await database.connect();
      return;
    } catch (err) {
      logger.warn({ attempt, maxAttempts, err }, "PostgreSQL connection attempt failed");
      if (attempt === maxAttempts) throw err;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

async function main(): Promise<void> {
  await connectDatabaseWithRetry();
  const valkeyStatus = await pingValkey();
  if (!valkeyStatus.ok) {
    logger.warn({ error: valkeyStatus.error }, "Valkey unavailable at boot; continuing in degraded mode");
  }

  const app = createApp();
  const server = app.listen(env.PORT, "0.0.0.0", () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, "SmartScorers API listening");
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, "Shutting down API server");
    server.close(async () => {
      await Promise.allSettled([database.disconnect(), disconnectValkey()]);
      process.exit(0);
    });
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

process.on("unhandledRejection", (reason) => {
  logger.error({ reason }, "Unhandled promise rejection");
  process.exit(1);
});

process.on("uncaughtException", (err) => {
  logger.error({ err }, "Uncaught exception");
  process.exit(1);
});

void main();
