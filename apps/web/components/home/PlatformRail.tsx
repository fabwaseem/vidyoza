"use client";

import { ArrowDown } from "@phosphor-icons/react";
import { PLATFORMS, PLATFORM_META, type Platform } from "@vidyoza/shared";
import { motion } from "motion/react";
import { AnimatedText } from "@/components/motion/AnimatedText";
import { ExpandLink } from "@/components/ui/ExpandLink";
import { PlatformIcon } from "@/components/ui/PlatformIcon";
import { SectionBadge } from "@/components/ui/SectionBadge";
import { cn } from "@/lib/utils";

const BLURB: Record<Platform, string> = {
  youtube: "Full videos, Shorts and music. Up to 4K, or pulled straight down to MP3.",
  tiktok: "Clean files, no watermark burned into the corner.",
  instagram: "Reels, posts and IGTV at their original resolution.",
  twitter: "Clips from any thread, before the post disappears.",
  facebook: "Public videos and reels, HD or SD.",
};

/* YouTube leads at double size; the rest fill the remaining 2x2. */
const SPAN: Partial<Record<Platform, string>> = {
  youtube: "sm:col-span-2 lg:row-span-2",
};

export function PlatformRail() {
  return (
    <section id="platforms" className="scroll-mt-24 pt-16 sm:pt-20 lg:pt-28">
      <div className="shell">
        <SectionBadge number={1} label="Where it works" />

        <h2 className="display mt-6 max-w-[15ch] text-[clamp(1.75rem,6vw,3.4rem)] text-fg sm:mt-8 sm:text-[clamp(2.25rem,4.4vw,3.4rem)]">
          <AnimatedText text="Five platforms," />{" "}
          <AnimatedText text="one paste box." delay={0.08} />
        </h2>

        <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:mt-14 lg:grid-cols-4">
          {PLATFORMS.map((platform, i) => {
            const meta = PLATFORM_META[platform];
            const name = meta.name === "X / Twitter" ? "X" : meta.name;
            const lead = platform === "youtube";

            return (
              <motion.article
                key={platform}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ delay: i * 0.06, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className={cn("min-h-52", SPAN[platform])}
              >
                {/* data-platform retints --accent beneath it; see globals.css. */}
                <a
                  href="#paste"
                  data-platform={platform}
                  className={cn(
                    "group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl p-6 transition-colors duration-300",
                    lead
                      ? "bg-fg text-bg"
                      : "bg-surface text-fg shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)]",
                  )}
                >
                  {/* Oversized mark, bled off the corner. */}
                  <PlatformIcon
                    platform={platform}
                    className={cn(
                      "pointer-events-none absolute -bottom-6 -right-6 transition-transform duration-500 ease-[var(--ease-out-quint)] group-hover:scale-110",
                      lead ? "size-44 text-bg/10" : "size-28 text-fg/[0.06]",
                    )}
                  />

                  <PlatformIcon platform={platform} className="size-6 text-accent" />

                  <div className="relative mt-16">
                    <h3
                      className={cn(
                        "display-sm",
                        lead ? "text-3xl sm:text-4xl" : "text-xl",
                      )}
                    >
                      {name}
                    </h3>
                    <p
                      className={cn(
                        "mt-2 max-w-xs text-[13px] leading-relaxed",
                        lead ? "text-bg/65" : "text-muted",
                      )}
                    >
                      {BLURB[platform]}
                    </p>

                    <ExpandLink
                      className="mt-5"
                      tone={lead ? "paper" : "ink"}
                      label={`Paste a ${name} link`}
                      icon={<ArrowDown size={14} weight="bold" />}
                    />
                  </div>
                </a>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
