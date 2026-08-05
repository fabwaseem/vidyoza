import { Global, Module } from "@nestjs/common";
import { AdminController } from "./admin.controller";
import { ApiKeyService } from "./api-key.service";

@Global()
@Module({
  controllers: [AdminController],
  providers: [ApiKeyService],
  exports: [ApiKeyService],
})
export class AuthModule {}
