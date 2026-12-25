import { z } from "zod";

const clientEnvSchema = z.object({
  VITE_API_URL: z
    .string()
    .min(1)
    .refine((v) => v.startsWith("/") || URL.canParse(v), {
      message: "VITE_API_URL must be an absolute URL or a root-relative path starting with '/'",
    })
    .default("/api/v1"),
});

const parsed = clientEnvSchema.safeParse({
  VITE_API_URL: import.meta.env.VITE_API_URL,
});

if (!parsed.success) {
  throw new Error(`Invalid frontend environment config: ${JSON.stringify(parsed.error.flatten().fieldErrors)}`);
}

export const env = parsed.data;
