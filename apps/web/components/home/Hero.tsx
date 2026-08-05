"use client";

import { PLATFORMS, PLATFORM_META } from "@vidyoza/shared";
import { Downloader } from "@/components/downloader/Downloader";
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

      <div className="relative z-10 w-full pt-32 pb-20 sm:pt-36 sm:pb-24">
        <div className="shell flex flex-col items-center text-center">
          <FadeIn y={12} duration={0.6}>
            <p className="inline-flex items-center gap-2.5 rounded-full bg-surface px-4 py-2 text-[13px] font-medium text-fg shadow-[var(--shadow-sm)]">
              <span className="size-1.5 animate-[pulse-dot_2.4s_ease-in-out_infinite] rounded-full bg-accent" />
              Free forever · No account · No watermark
            </p>
          </FadeIn>

          {/* 17ch lands the headline on exactly three lines; ch scales with the
              font, so the break holds as the clamp resizes. */}
          <h1 className="display mt-7 max-w-[17ch] text-[clamp(2.25rem,8.5vw,5rem)] text-fg sm:mt-9 sm:text-[clamp(3rem,6vw,5rem)]">
            <AnimatedText text="Any video, saved in the" />{" "}
            <AnimatedText text="quality you actually want." delay={0.1} />
          </h1>

          <FadeIn delay={0.3} y={16}>
            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-muted sm:text-[17px]">
              Paste a link from YouTube, TikTok, Instagram, X or Facebook. Pick a quality.
              Keep the file — the whole thing takes about ten seconds.
            </p>
          </FadeIn>

          {/* The box is the product. Everything above exists to point at it. */}
          <FadeIn delay={0.42} y={22} className="mt-10 w-full max-w-3xl sm:mt-12">
            <div id="paste" className="scroll-mt-28 text-left">
              <Downloader />
            </div>
          </FadeIn>

          <FadeIn delay={0.56} y={14} className="mt-8 sm:mt-10">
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
