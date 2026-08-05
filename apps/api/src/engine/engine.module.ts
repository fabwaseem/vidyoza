import { Global, Module } from "@nestjs/common";
import { BinariesService } from "./binaries.service";
import { YtdlpService } from "./ytdlp.service";

@Global()
@Module({
  providers: [BinariesService, YtdlpService],
  exports: [BinariesService, YtdlpService],
})
export class EngineModule {}
