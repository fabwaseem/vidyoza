"use client";

import { PLATFORMS, PLATFORM_META } from "@vidyoza/shared";
import { motion, useScroll, useTransform } from "framer-motion";
import { Sparkles } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { Downloader } from "@/components/downloader/Downloader";
import { AnimatedText } from "@/components/motion/AnimatedText";
import { FadeIn } from "@/components/motion/FadeIn";
import { Magnet } from "@/components/motion/Magnet";
import { PlatformIcon } from "@/components/ui/PlatformIcon";

export function Hero() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const opacity = useTransform(scrollYProgress, [0, 0.7], [1, 0.25]);

  return (
    <section ref={ref} className="relative flex min-h-dvh flex-col justify-center pt-32 pb-20">
      <motion.div style={{ y, opacity }} className="shell relative z-10">
        {/* Badge */}
        <FadeIn delay={0.05} y={16} className="mb-8 flex justify-center">
          <div className="glass flex items-center gap-2 rounded-full px-4 py-2">
            <Sparkles className="size-3.5 text-accent" />
            <p className="text-xs font-medium tracking-wide text-muted-foreground">
              v2 — faster engine, live progress, more formats
            </p>
          </div>
        </FadeIn>

        {/* Headline */}
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="heading text-balance text-5xl font-extrabold uppercase leading-[1.02] tracking-tight sm:text-6xl md:text-7xl">
            <AnimatedText text="Save any video." delay={0.1} />
            <br />
            <span className="text-gradient">
              <AnimatedText text="Any platform." delay={0.35} />
            </span>
          </h1>
          <FadeIn delay={0.6} y={20}>
            <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg text-muted-foreground sm:text-xl">
              Paste a link from YouTube, Instagram, TikTok, X or Facebook and get pristine
              video or audio in seconds — free, private, no watermarks.
            </p>
          </FadeIn>
        </div>

        {/* Downloader */}
        <FadeIn delay={0.75} y={28} className="mx-auto mt-12 w-full max-w-3xl">
          <Downloader />
        </FadeIn>

        {/* Platform quick links */}
        <FadeIn delay={0.95} y={20} className="mt-10">
          <div className="flex flex-wrap items-center justify-center gap-3">
            {PLATFORMS.map((platform) => (
              <Magnet key={platform} padding={28} strength={5} maxPull={8}>
                <Link
                  href={`/${PLATFORM_META[platform].slug}`}
                  className="glass group flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-all duration-300 hover:text-foreground"
                >
                  <span
                    className="transition-transform duration-300 group-hover:scale-110"
                    style={{ color: PLATFORM_META[platform].color }}
                  >
                    <PlatformIcon platform={platform} className="size-4" />
                  </span>
                  {PLATFORM_META[platform].name}
                </Link>
              </Magnet>
            ))}
          </div>
        </FadeIn>
      </motion.div>
    </section>
  );
}
