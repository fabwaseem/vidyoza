import { Controller, Get, Headers, Param, Res } from "@nestjs/common";
import { ApiOperation, ApiParam, ApiProduces, ApiResponse, ApiTags } from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";
import type { Response } from "express";
import { Public } from "../common/decorators/public.decorator";
import { FilesService } from "./files.service";

@ApiTags("Files")
@Controller({ path: "files", version: "2" })
export class FilesController {
  constructor(private readonly files: FilesService) {}

  @Public()
  @SkipThrottle()
  @Get(":filename")
  @ApiOperation({ summary: "Stream a finished download (supports HTTP range)" })
  @ApiParam({ name: "filename" })
  @ApiProduces("application/octet-stream")
  @ApiResponse({ status: 200, description: "Full file" })
  @ApiResponse({ status: 206, description: "Partial content" })
  @ApiResponse({ status: 404, description: "File not found or expired" })
  async download(
    @Param("filename") filename: string,
    @Headers("range") range: string | undefined,
    @Res() res: Response,
  ) {
    const { stream, status, headers } = await this.files.stream(filename, range);
    res.status(status).set(headers);
    stream.pipe(res);
  }

  @Public()
  @Get(":filename/metadata")
  @ApiOperation({ summary: "Metadata for a finished download" })
  @ApiParam({ name: "filename" })
  metadata(@Param("filename") filename: string) {
    return this.files.getMetadata(filename);
  }
}
