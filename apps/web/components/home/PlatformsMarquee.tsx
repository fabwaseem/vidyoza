"use client";

import { PLATFORMS, PLATFORM_META } from "@vidyoza/shared";
import Link from "next/link";
import { Marquee } from "@/components/motion/Marquee";
import { PlatformIcon } from "@/components/ui/PlatformIcon";

export function PlatformsMarquee() {
  return (
    <section className="relative py-10">
      <Marquee duration={28}>
        {PLATFORMS.map((platform) => (
          <Link
            key={platform}
            href={`/${PLATFORM_META[platform].slug}`}
            className="glass group flex items-center gap-3 rounded-2xl px-7 py-4 transition-all duration-300 hover:scale-[1.04]"
          >
            <span
              className="opacity-80 transition-opacity group-hover:opacity-100"
              style={{ color: PLATFORM_META[platform].color }}
            >
              <PlatformIcon platform={platform} className="size-7" />
            </span>
            <span className="heading text-xl font-bold tracking-tight text-muted-foreground transition-colors group-hover:text-foreground">
              {PLATFORM_META[platform].name}
            </span>
          </Link>
        ))}
      </Marquee>
    </section>
  );
}
