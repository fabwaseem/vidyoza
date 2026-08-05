import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  Sse,
} from "@nestjs/common";
import { ApiOperation, ApiParam, ApiResponse, ApiSecurity, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { JobEvent } from "@vidyoza/shared";
import { Observable, map } from "rxjs";
import type { AuthedRequest } from "../auth/api-key.guard";
import { Public } from "../common/decorators/public.decorator";
import { DownloadsService } from "./downloads.service";
import { CreateDownloadDto } from "./dto/create-download.dto";

interface SseMessage {
  data: string;
}

@ApiTags("Downloads")
@Controller({ path: "downloads", version: "2" })
export class DownloadsController {
  constructor(private readonly downloads: DownloadsService) {}

  @Post()
  @ApiSecurity("api-key")
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: "Create a download job (video or audio)" })
  @ApiResponse({ status: 202, description: "Job accepted and queued" })
  @ApiResponse({ status: 400, description: "Invalid URL or options" })
  @ApiResponse({ status: 429, description: "Rate limit exceeded" })
  create(@Body() dto: CreateDownloadDto, @Req() req: AuthedRequest) {
    return this.downloads.create(dto, req.apiKey);
  }

  @Public()
  @Get(":id")
  @ApiOperation({ summary: "Get a download job by id" })
  @ApiParam({ name: "id", format: "uuid" })
  get(@Param("id", ParseUUIDPipe) id: string) {
    return this.downloads.get(id);
  }

  @Public()
  @Sse(":id/events")
  @ApiOperation({
    summary: "Live job events (SSE)",
    description:
      "Server-Sent Events stream: status, progress, complete and error events serialized as JSON.",
  })
  events(@Param("id", ParseUUIDPipe) id: string): Observable<SseMessage> {
    return this.downloads.events$(id).pipe(
      map((event: JobEvent): SseMessage => ({ data: JSON.stringify(event) })),
    );
  }

  @Public()
  @Delete(":id")
  @ApiOperation({ summary: "Cancel a queued or running download" })
  @ApiResponse({ status: 200, description: "Job cancelled" })
  @ApiResponse({ status: 409, description: "Job already finished" })
  cancel(@Param("id", ParseUUIDPipe) id: string) {
    return this.downloads.cancel(id);
  }
}
