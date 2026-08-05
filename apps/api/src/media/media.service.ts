import { Injectable } from "@nestjs/common";
import { PLATFORM_META, PLATFORMS, detectPlatform, isValidHttpUrl } from "@vidyoza/shared";
import { ApiException, ErrorCode } from "../common/errors";
import { YtdlpService } from "../engine/ytdlp.service";

@Injectable()
export class MediaService {
  constructor(private readonly ytdlp: YtdlpService) {}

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
      return await this.ytdlp.getMediaInfo(url.trim());
    } catch (error) {
      throw new ApiException(
        ErrorCode.EXTRACTION_FAILED,
        error instanceof Error ? error.message : "Failed to fetch media info.",
      );
    }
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
