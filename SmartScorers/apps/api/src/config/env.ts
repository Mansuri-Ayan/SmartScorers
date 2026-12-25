import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

// Load root workspace .env in dev, then allow app-local apps/api/.env overrides.
dotenv.config({ path: path.resolve(import.meta.dirname, "../../../../.env") });
dotenv.config();

const durationStringSchema = z
  .string()
  .trim()
  .regex(/^\d+[smhd]$/, "Duration must be like 15m, 1h, 14d, or 60s");

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    CORS_ORIGIN: z
      .string()
      .min(1)
      .default("http://localhost:5173")
      .transform((v) =>
        v
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    VALKEY_HOST: z.string().min(1).default("127.0.0.1"),
    VALKEY_PORT: z.coerce.number().int().min(1).max(65535).default(6379),
    VALKEY_PASSWORD: z.string().min(1, "VALKEY_PASSWORD is required"),
    JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
    JWT_REFRESH_SECRET: z.string().min(32, "JWT_REFRESH_SECRET must be at least 32 characters"),
    JWT_ACCESS_EXPIRES_IN: durationStringSchema.default("15m"),
    JWT_REFRESH_EXPIRES_IN: durationStringSchema.default("14d"),
  })
  .refine((cfg) => cfg.JWT_ACCESS_SECRET !== cfg.JWT_REFRESH_SECRET, {
    message: "JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be distinct",
    path: ["JWT_REFRESH_SECRET"],
  })
  .refine(
    (cfg) =>
      cfg.NODE_ENV !== "production" ||
      (!cfg.JWT_ACCESS_SECRET.startsWith("CHANGE_ME") &&
        !cfg.JWT_REFRESH_SECRET.startsWith("CHANGE_ME")),
    {
      message: "Production environment must not use default CHANGE_ME JWT secrets",
      path: ["JWT_ACCESS_SECRET"],
    },
  );

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment configuration:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
