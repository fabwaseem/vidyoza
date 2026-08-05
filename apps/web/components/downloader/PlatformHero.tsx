"use client";

import { PLATFORM_META, type Platform } from "@vidyoza/shared";
import { Downloader } from "@/components/downloader/Downloader";
import { AnimatedText } from "@/components/motion/AnimatedText";
import { FadeIn } from "@/components/motion/FadeIn";
import { PlatformIcon } from "@/components/ui/PlatformIcon";

const PLATFORM_TAGLINES: Record<Platform, string> = {
  youtube: "Videos, Shorts and music — up to 4K, or straight to MP3.",
  instagram: "Reels, posts and IGTV in their original quality.",
  tiktok: "TikToks without the watermark, ready to share.",
  twitter: "Save clips from X/Twitter threads before they vanish.",
  facebook: "Public videos and reels from Facebook, HD or SD.",
};

export function PlatformHero({ platform }: { platform: Platform }) {
  const meta = PLATFORM_META[platform];

  return (
    <section className="relative flex min-h-[88dvh] flex-col justify-center pt-36 pb-16">
      <div className="shell">
        <FadeIn y={16} className="mb-8 flex justify-center">
          <div className="glass flex items-center gap-2.5 rounded-full px-5 py-2.5">
            <span style={{ color: meta.color }}>
              <PlatformIcon platform={platform} className="size-5" />
            </span>
            <span className="text-sm font-semibold">{meta.name} Downloader</span>
          </div>
        </FadeIn>

        <div className="mx-auto max-w-3xl text-center">
          <h1 className="heading text-balance text-4xl font-extrabold uppercase leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
            <AnimatedText text={`Download from`} delay={0.05} />
            <br />
            <span className="text-gradient">
              <AnimatedText text={meta.name} delay={0.25} />
            </span>
          </h1>
          <FadeIn delay={0.45} y={18}>
            <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">
              {PLATFORM_TAGLINES[platform]}
            </p>
          </FadeIn>
        </div>

        <FadeIn delay={0.6} y={26} className="mx-auto mt-11 w-full max-w-3xl">
          <Downloader restrictTo={platform} />
        </FadeIn>
      </div>
    </section>
  );
}
