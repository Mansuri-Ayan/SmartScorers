import { createDatabase } from "@smartscorers/db";
import { env } from "../config/env.js";

export const database = createDatabase(env.DATABASE_URL);
