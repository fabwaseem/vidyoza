import { HttpStatus, Injectable } from "@nestjs/common";
import { createReadStream, type ReadStream } from "fs";
import * as fs from "fs/promises";
import { AppConfigService } from "../config/app-config.service";
import { ApiException, ErrorCode } from "../common/errors";
import {
  contentDisposition,
  contentTypeFor,
  safeJoin,
} from "../common/utils/filename";

export interface FileStreamResult {
  stream: ReadStream;
  status: number;
  headers: Record<string, string | number>;
}

@Injectable()
export class FilesService {
  constructor(private readonly config: AppConfigService) {}

  private async resolve(filename: string): Promise<{ path: string; size: number }> {
    const decoded = decodeURIComponent(filename);
    const target = safeJoin(this.config.downloadsDir, decoded);
    if (!target) {
      throw new ApiException(ErrorCode.FILE_NOT_FOUND, "Invalid filename", HttpStatus.BAD_REQUEST);
    }
    try {
      const stat = await fs.stat(target);
      if (!stat.isFile()) throw new Error("not a file");
      return { path: target, size: stat.size };
    } catch {
      throw new ApiException(
        ErrorCode.FILE_NOT_FOUND,
        "File not found or expired",
        HttpStatus.NOT_FOUND,
      );
    }
  }

  async getMetadata(filename: string) {
    const { path, size } = await this.resolve(filename);
    const stat = await fs.stat(path);
    return {
      filename: decodeURIComponent(filename),
      size,
      contentType: contentTypeFor(filename),
      createdAt: stat.birthtime,
      modifiedAt: stat.mtime,
    };
  }

  async stream(filename: string, range?: string): Promise<FileStreamResult> {
    const { path, size } = await this.resolve(filename);
    const decoded = decodeURIComponent(filename);

    const common = {
      "Content-Type": contentTypeFor(decoded),
      "Content-Disposition": contentDisposition(decoded),
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, max-age=0",
      "X-Content-Type-Options": "nosniff",
    };

    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
      if (match) {
        const start = match[1] ? parseInt(match[1], 10) : 0;
        const end = match[2] ? Math.min(parseInt(match[2], 10), size - 1) : size - 1;
        if (start <= end && start < size) {
          return {
            stream: createReadStream(path, { start, end }),
            status: HttpStatus.PARTIAL_CONTENT,
            headers: {
              ...common,
              "Content-Range": `bytes ${start}-${end}/${size}`,
              "Content-Length": end - start + 1,
            },
          };
        }
      }
      // Unsatisfiable range
      throw new ApiException(
        ErrorCode.FILE_NOT_FOUND,
        "Requested range not satisfiable",
        HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE,
      );
    }

    return {
      stream: createReadStream(path),
      status: HttpStatus.OK,
      headers: { ...common, "Content-Length": size },
    };
  }
}
