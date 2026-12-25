import path from "node:path";
import dotenv from "dotenv";
import { defineConfig, env } from "prisma/config";

dotenv.config({ path: path.resolve(import.meta.dirname, "../../.env") });
dotenv.config();

const cliDatabaseUrl =
  process.env["DIRECT_DATABASE_URL"]?.trim() || env("DATABASE_URL");

export default defineConfig({
  schema: "prisma/schema",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: cliDatabaseUrl,
  },
});
