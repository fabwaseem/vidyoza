import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";
import { Public } from "../common/decorators/public.decorator";
import { BinariesService } from "../engine/binaries.service";
import { PrismaService } from "../prisma/prisma.service";

@ApiTags("Health")
@Controller({ path: "health", version: "2" })
export class HealthController {
  private readonly startedAt = Date.now();

  constructor(
    private readonly binaries: BinariesService,
    private readonly prisma: PrismaService,
  ) {}

  @Public()
  @SkipThrottle()
  @Get()
  @ApiOperation({ summary: "Service health, engine and database status" })
  async check() {
    let database = false;
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      database = true;
    } catch {
      database = false;
    }

    const engine = await this.binaries.versions();

    return {
      status: database && engine.ytdlp ? "ok" : "degraded",
      uptimeSeconds: Math.round((Date.now() - this.startedAt) / 1000),
      database,
      engine: {
        ytdlpVersion: engine.ytdlp,
        ytdlpSource: engine.ytdlpSource,
        ffmpegAvailable: engine.ffmpeg,
        jsRuntime: engine.jsRuntime,
        error: engine.error,
      },
      timestamp: new Date().toISOString(),
    };
  }
}
