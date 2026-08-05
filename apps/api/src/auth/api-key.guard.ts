import { CanActivate, ExecutionContext, HttpStatus, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import { AppConfigService } from "../config/app-config.service";
import { IS_PUBLIC_KEY } from "../common/decorators/public.decorator";
import { ApiException, ErrorCode } from "../common/errors";
import { ApiKeyService, ValidatedKey } from "./api-key.service";

export type AuthedRequest = Request & { apiKey?: ValidatedKey };

/**
 * Optional API-key authentication. When REQUIRE_API_KEY=false every request
 * passes; when a key is supplied anyway it is still validated and attached.
 */
@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly config: AppConfigService,
    private readonly apiKeys: ApiKeyService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const raw =
      request.header("x-api-key") ??
      request.header("authorization")?.replace(/^Bearer\s+/i, "") ??
      "";

    if (raw) {
      const key = await this.apiKeys.validate(raw);
      if (!key) {
        throw new ApiException(
          ErrorCode.INVALID_API_KEY,
          "Invalid, expired or blocked API key",
          HttpStatus.UNAUTHORIZED,
        );
      }
      if (this.apiKeys.consumeQuota(key) < 0) {
        throw new ApiException(
          ErrorCode.RATE_LIMITED,
          "API key rate limit exceeded",
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      request.apiKey = key;
      return true;
    }

    if (isPublic || !this.config.requireApiKey) return true;

    throw new ApiException(
      ErrorCode.INVALID_API_KEY,
      "Missing API key. Provide it via the X-API-Key header.",
      HttpStatus.UNAUTHORIZED,
    );
  }
}
