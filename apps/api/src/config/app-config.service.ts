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

  get frontendSecret(): string {
    return this.config.get("FRONTEND_SECRET", { infer: true });
  }

  get adminToken(): string {
    return this.config.get("ADMIN_TOKEN", { infer: true });
  }

  get swaggerEnabled(): boolean {
    return !this.isProduction || this.config.get("SWAGGER_ENABLED", { infer: true });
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

  get mediaCacheTtlMs(): number {
    return this.config.get("MEDIA_CACHE_TTL_SECONDS", { infer: true }) * 1000;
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

  get cookiesB64(): string {
    return this.config.get("COOKIES_B64", { infer: true });
  }

  get ytdlpPath(): string {
    return this.config.get("YTDLP_PATH", { infer: true });
  }

  get ffmpegPathOverride(): string {
    return this.config.get("FFMPEG_PATH", { infer: true });
  }

  get ytdlpProxy(): string {
    return this.config.get("YTDLP_PROXY", { infer: true });
  }

  get ytdlpExtraArgs(): string[] {
    return this.config
      .get("YTDLP_EXTRA_ARGS", { infer: true })
      .split(/\s+/)
      .filter(Boolean);
  }

  get ytdlpForceIpv4(): boolean {
    return this.config.get("YTDLP_FORCE_IPV4", { infer: true });
  }

  get ytdlpAutoUpdate(): boolean {
    return this.config.get("YTDLP_AUTO_UPDATE", { infer: true });
  }

  get ytdlpConcurrentFragments(): number {
    return this.config.get("YTDLP_CONCURRENT_FRAGMENTS", { infer: true });
  }
}
