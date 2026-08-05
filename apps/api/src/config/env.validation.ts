import { z } from "zod";

const booleanish = z
  .string()
  .optional()
  .transform((v) => v === "true" || v === "1");

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_URL: z.string().min(1).default("file:./data/vidyoza.db"),
  ALLOWED_ORIGINS: z.string().optional().default(""),
  REQUIRE_API_KEY: booleanish,
  ADMIN_TOKEN: z.string().optional().default(""),
  THROTTLE_TTL_SECONDS: z.coerce.number().int().positive().default(60),
  THROTTLE_LIMIT: z.coerce.number().int().positive().default(60),
  MAX_CONCURRENT_JOBS: z.coerce.number().int().min(1).max(10).default(3),
  MAX_DURATION_SECONDS: z.coerce.number().int().positive().default(3600),
  FILE_TTL_MINUTES: z.coerce.number().int().positive().default(120),
  DOWNLOADS_DIR: z.string().optional().default(""),
  BIN_DIR: z.string().optional().default(""),
  COOKIES_FILE: z.string().optional().default(""),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  return result.data;
}
