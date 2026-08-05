import { Controller, Get, HttpStatus, Query } from "@nestjs/common";
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { MediaService } from "./media.service";

@ApiTags("Media")
@Controller({ path: "media", version: "2" })
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Get("info")
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiOperation({ summary: "Fetch normalized media info for a supported URL" })
  @ApiQuery({ name: "url", required: true })
  @ApiResponse({ status: HttpStatus.OK, description: "Media info" })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: "Invalid or unsupported URL" })
  getInfo(@Query("url") url: string) {
    return this.media.getInfo(url);
  }

  @Get("playlist")
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  @ApiOperation({ summary: "Fetch entries of a playlist URL (flat, max 100)" })
  @ApiQuery({ name: "url", required: true })
  getPlaylist(@Query("url") url: string) {
    return this.media.getPlaylist(url);
  }

  @Get("platforms")
  @ApiOperation({ summary: "List supported platforms" })
  getPlatforms() {
    return this.media.getPlatforms();
  }
}
