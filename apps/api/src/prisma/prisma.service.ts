import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { existsSync, mkdirSync } from "fs";
import { dirname, isAbsolute, join } from "path";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    // Ensure the SQLite data directory exists before the engine connects.
    const url = process.env.DATABASE_URL ?? "file:./data/vidyoza.db";
    if (url.startsWith("file:")) {
      const raw = url.slice("file:".length).split("?")[0];
      const filePath = isAbsolute(raw) ? raw : join(process.cwd(), "prisma", raw);
      const dir = dirname(filePath);
      if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    }
    super();
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.logger.log("Database connected");
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
