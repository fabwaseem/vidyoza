import { Injectable } from "@nestjs/common";
import type { MediaInfo } from "@vidyoza/shared";
import { PLATFORM_META, PLATFORMS, detectPlatform, isValidHttpUrl } from "@vidyoza/shared";
import { ApiException, ErrorCode } from "../common/errors";
import { AppConfigService } from "../config/app-config.service";
import { YtdlpService } from "../engine/ytdlp.service";

const CACHE_MAX_ENTRIES = 500;

interface CacheEntry {
  promise: Promise<MediaInfo>;
  expires: number;
}

@Injectable()
export class MediaService {
  /**
   * TTL cache keyed by URL, storing the promise rather than the value so
   * concurrent requests for the same URL share a single yt-dlp process
   * (extraction takes seconds — the dedup matters as much as the cache).
   */
  private readonly cache = new Map<string, CacheEntry>();

  constructor(
    private readonly ytdlp: YtdlpService,
    private readonly config: AppConfigService,
  ) {}

  private assertSupported(url: string): void {
    if (!url || !isValidHttpUrl(url)) {
      throw new ApiException(ErrorCode.INVALID_URL, "Please provide a valid http(s) URL.");
    }
    if (!detectPlatform(url)) {
      throw new ApiException(
        ErrorCode.UNSUPPORTED_PLATFORM,
        "This URL does not belong to a supported platform (YouTube, Instagram, TikTok, X/Twitter, Facebook).",
      );
    }
  }

  async getInfo(url: string) {
    this.assertSupported(url);
    try {
      return await this.getInfoCached(url.trim());
    } catch (error) {
      throw new ApiException(
        ErrorCode.EXTRACTION_FAILED,
        error instanceof Error ? error.message : "Failed to fetch media info.",
      );
    }
  }

  private getInfoCached(url: string): Promise<MediaInfo> {
    const ttl = this.config.mediaCacheTtlMs;
    if (ttl <= 0) return this.ytdlp.getMediaInfo(url);

    const now = Date.now();
    const hit = this.cache.get(url);
    if (hit && hit.expires > now) return hit.promise;

    const promise = this.ytdlp.getMediaInfo(url);
    // Failures are evicted immediately so a transient error isn't cached.
    promise.catch(() => this.cache.delete(url));

    if (this.cache.size >= CACHE_MAX_ENTRIES) {
      const oldest = this.cache.keys().next().value;
      if (oldest !== undefined) this.cache.delete(oldest);
    }
    this.cache.set(url, { promise, expires: now + ttl });
    return promise;
  }

  async getPlaylist(url: string) {
    this.assertSupported(url);
    try {
      return await this.ytdlp.getPlaylistInfo(url);
    } catch (error) {
      throw new ApiException(
        ErrorCode.EXTRACTION_FAILED,
        error instanceof Error ? error.message : "Failed to fetch playlist info.",
      );
    }
  }

  getPlatforms() {
    return PLATFORMS.map((id) => PLATFORM_META[id]);
  }
}
