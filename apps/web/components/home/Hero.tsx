"use client";

import { PLATFORMS, PLATFORM_META } from "@vidyoza/shared";
import { UrlLauncher } from "@/components/downloader/UrlLauncher";
import { AnimatedText } from "@/components/motion/AnimatedText";
import { FadeIn } from "@/components/motion/FadeIn";
import { ShaderField } from "@/components/motion/ShaderField";
import { PlatformIcon } from "@/components/ui/PlatformIcon";

export function Hero() {
  return (
    <section
      id="downloader"
      className="relative isolate flex min-h-dvh items-center overflow-hidden"
    >
      <ShaderField />

      <div className="relative z-10 w-full pt-28 pb-16 sm:pt-32 sm:pb-20">
        <div className="shell flex flex-col items-center text-center">
          <FadeIn y={12} duration={0.6}>
            <p className="inline-flex items-center gap-2.5 rounded-full bg-surface px-4 py-2 text-[13px] font-medium text-fg shadow-[var(--shadow-sm)]">
              <span className="size-1.5 animate-[pulse-dot_2.4s_ease-in-out_infinite] rounded-full bg-accent" />
              Free forever · No watermark · Nothing to install
            </p>
          </FadeIn>

          {/* 19ch holds the break at two lines; ch scales with the font, so it
              survives the clamp resizing. */}
          <h1 className="display mt-7 max-w-[19ch] text-[clamp(2.25rem,7.5vw,4.25rem)] text-fg sm:mt-8 sm:text-[clamp(2.75rem,5.5vw,4.25rem)]">
            <AnimatedText text="Save any video in the" />{" "}
            <AnimatedText text="quality you actually want." delay={0.1} />
          </h1>

          <FadeIn delay={0.3} y={16}>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-muted sm:text-[17px]">
              YouTube, TikTok, Instagram, X and Facebook. Pick a resolution or pull the
              audio out on its own. Ten seconds, start to finish.
            </p>
          </FadeIn>

          {/* The box is the product. Everything above exists to point at it. */}
          <FadeIn delay={0.44} y={24} className="mt-9 w-full max-w-3xl sm:mt-11">
            <div id="paste" className="scroll-mt-28 text-left">
              <UrlLauncher />
            </div>
          </FadeIn>

          <FadeIn delay={0.58} y={14} className="mt-8 sm:mt-9">
            <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
              {PLATFORMS.map((platform) => {
                const meta = PLATFORM_META[platform];
                return (
                  <li
                    key={platform}
                    className="flex items-center gap-2 text-[13px] text-muted"
                  >
                    <PlatformIcon platform={platform} className="size-4" />
                    {meta.name === "X / Twitter" ? "X" : meta.name}
                  </li>
                );
              })}
            </ul>
          </FadeIn>
        </div>
      </div>
    </section>
  );
}
