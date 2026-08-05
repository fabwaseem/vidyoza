import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { join } from "path";
import type { Env } from "./env.validation";

/** Typed accessor over validated environment configuration. */
@Injectable()
export class AppConfigService {
  constructor(private readonly config: ConfigService<Env, true>) {}

  get nodeEnv(): string {
    return this.config.get("NODE_ENV", { infer: true });
  }

  get isProduction(): boolean {
    return this.nodeEnv === "production";
  }

  get port(): number {
    return this.config.get("PORT", { infer: true });
  }

  get allowedOrigins(): string[] {
    return this.config
      .get("ALLOWED_ORIGINS", { infer: true })
      .split(",")
      .map((s: string) => s.trim())
      .filter(Boolean);
  }

  get requireApiKey(): boolean {
    return this.config.get("REQUIRE_API_KEY", { infer: true });
  }

  get adminToken(): string {
    return this.config.get("ADMIN_TOKEN", { infer: true });
  }

  get throttleTtlSeconds(): number {
    return this.config.get("THROTTLE_TTL_SECONDS", { infer: true });
  }

  get throttleLimit(): number {
    return this.config.get("THROTTLE_LIMIT", { infer: true });
  }

  get maxConcurrentJobs(): number {
    return this.config.get("MAX_CONCURRENT_JOBS", { infer: true });
  }

  get maxDurationSeconds(): number {
    return this.config.get("MAX_DURATION_SECONDS", { infer: true });
  }

  get fileTtlMinutes(): number {
    return this.config.get("FILE_TTL_MINUTES", { infer: true });
  }

  get downloadsDir(): string {
    return this.config.get("DOWNLOADS_DIR", { infer: true }) || join(process.cwd(), "downloads");
  }

  get binDir(): string {
    return this.config.get("BIN_DIR", { infer: true }) || join(process.cwd(), "bin");
  }

  get cookiesFile(): string {
    return this.config.get("COOKIES_FILE", { infer: true });
  }
}
