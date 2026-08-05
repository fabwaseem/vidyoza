import { z } from "zod";

const booleanish = (defaultValue: "true" | "false") =>
  z
    .string()
    .optional()
    .default(defaultValue)
    .transform((v) => v === "true" || v === "1");

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3001),
  // No default: a silently-wrong connection string is worse than a boot failure.
  DATABASE_URL: z.string().min(1),
  ALLOWED_ORIGINS: z.string().optional().default(""),
  /**
   * Shared secret between the Next.js proxy and this API. The web app injects
   * it as X-Frontend-Key on every proxied request; requests that carry neither
   * this secret nor a valid API key are rejected in production.
   */
  FRONTEND_SECRET: z.string().optional().default(""),
  ADMIN_TOKEN: z.string().optional().default(""),
  /** Expose /docs (Swagger). Always on outside production. */
  SWAGGER_ENABLED: booleanish("false"),
  THROTTLE_TTL_SECONDS: z.coerce.number().int().positive().default(60),
  THROTTLE_LIMIT: z.coerce.number().int().positive().default(60),
  MAX_CONCURRENT_JOBS: z.coerce.number().int().min(1).max(10).default(3),
  MAX_DURATION_SECONDS: z.coerce.number().int().positive().default(3600),
  FILE_TTL_MINUTES: z.coerce.number().int().positive().default(120),
  MEDIA_CACHE_TTL_SECONDS: z.coerce.number().int().min(0).default(300),
  DOWNLOADS_DIR: z.string().optional().default(""),
  BIN_DIR: z.string().optional().default(""),
  COOKIES_FILE: z.string().optional().default(""),
  /** Base64-encoded Netscape cookies.txt — for hosts without file mounts. */
  COOKIES_B64: z.string().optional().default(""),
  /** Explicit binary overrides; skip auto-detection entirely when set. */
  YTDLP_PATH: z.string().optional().default(""),
  FFMPEG_PATH: z.string().optional().default(""),
  /** Forwarded to yt-dlp as --proxy (helps with datacenter-IP blocks). */
  YTDLP_PROXY: z.string().optional().default(""),
  /** Extra yt-dlp args, whitespace-separated (e.g. extractor tuning). */
  YTDLP_EXTRA_ARGS: z.string().optional().default(""),
  YTDLP_FORCE_IPV4: booleanish("false"),
  YTDLP_AUTO_UPDATE: booleanish("true"),
  YTDLP_CONCURRENT_FRAGMENTS: z.coerce.number().int().min(1).max(16).default(4),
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
