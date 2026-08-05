import { Injectable } from "@nestjs/common";
import { randomBytes } from "crypto";
import { PrismaService } from "../prisma/prisma.service";

export interface ValidatedKey {
  id: string;
  name: string;
  rateLimitPerMinute: number;
  maxDurationSeconds: number;
}

@Injectable()
export class ApiKeyService {
  /** In-memory sliding window: keyId -> request timestamps (ms). */
  private readonly windows = new Map<string, number[]>();

  constructor(private readonly prisma: PrismaService) {}

  async createKey(input: {
    name: string;
    rateLimitPerMinute?: number;
    maxDurationSeconds?: number;
    expiresAt?: Date;
  }) {
    const key = `vz_${randomBytes(24).toString("hex")}`;
    return this.prisma.apiKey.create({
      data: {
        key,
        name: input.name,
        rateLimitPerMinute: input.rateLimitPerMinute ?? 100,
        maxDurationSeconds: input.maxDurationSeconds ?? 3600,
        expiresAt: input.expiresAt ?? null,
      },
    });
  }

  async listKeys() {
    const keys = await this.prisma.apiKey.findMany({ orderBy: { createdAt: "desc" } });
    // Never expose full secrets on list.
    return keys.map((k) => ({ ...k, key: `${k.key.slice(0, 8)}…${k.key.slice(-4)}` }));
  }

  async blockKey(id: string, reason: string) {
    return this.prisma.apiKey.update({
      where: { id },
      data: { isBlocked: true, blockReason: reason },
    });
  }

  async deleteKey(id: string) {
    return this.prisma.apiKey.delete({ where: { id } });
  }

  /** Returns the key record when valid, or null. */
  async validate(rawKey: string): Promise<ValidatedKey | null> {
    if (!rawKey || rawKey.length > 128) return null;
    const record = await this.prisma.apiKey.findUnique({ where: { key: rawKey } });
    if (!record) return null;
    if (record.isBlocked) return null;
    if (record.expiresAt && record.expiresAt.getTime() < Date.now()) return null;

    void this.prisma.apiKey
      .update({ where: { id: record.id }, data: { lastUsedAt: new Date() } })
      .catch(() => undefined);

    return {
      id: record.id,
      name: record.name,
      rateLimitPerMinute: record.rateLimitPerMinute,
      maxDurationSeconds: record.maxDurationSeconds,
    };
  }

  /** Per-key sliding-window rate limit. Returns remaining quota or -1 when exceeded. */
  consumeQuota(key: ValidatedKey): number {
    const now = Date.now();
    const windowMs = 60_000;
    const stamps = (this.windows.get(key.id) ?? []).filter((t) => now - t < windowMs);
    if (stamps.length >= key.rateLimitPerMinute) {
      this.windows.set(key.id, stamps);
      return -1;
    }
    stamps.push(now);
    this.windows.set(key.id, stamps);
    return key.rateLimitPerMinute - stamps.length;
  }
}
