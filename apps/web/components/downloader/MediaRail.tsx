"use client";

import { Eye, FilmStrip, ThumbsUp, User } from "@phosphor-icons/react";
import type { MediaInfo } from "@vidyoza/shared";
import { motion } from "motion/react";
import Image from "next/image";
import { TiltCard } from "@/components/downloader/TiltCard";
import { PlatformIcon } from "@/components/ui/PlatformIcon";
import { formatCount, formatDuration } from "@/lib/utils";

const reveal = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] as const } },
};

/**
 * What you are downloading — held still while you decide how.
 *
 * On the hero this identity block had to shrink out of the way to make room
 * for progress. Here it is the fixed reference point: it sticks as the controls
 * scroll past, so the answer to "which video is this?" is never off screen.
 */
export function MediaRail({ info }: { info: MediaInfo }) {
  return (
    <motion.aside
      initial="hidden"
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}
      className="lg:sticky lg:top-28"
    >
      <motion.div variants={reveal}>
        <TiltCard max={8} glareRadius="rounded-[20px]">
          <div
            className="relative aspect-video overflow-hidden rounded-[20px] bg-fg/[0.06] shadow-[var(--shadow-lg)]"
            style={{ transform: "translateZ(0)" }}
          >
            {info.thumbnail ? (
              <Image
                src={info.thumbnail}
                alt=""
                fill
                unoptimized
                priority
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 420px"
              />
            ) : (
              <span className="grid h-full place-items-center text-muted">
                <FilmStrip size={30} />
              </span>
            )}

            <span
              aria-hidden
              className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent"
            />

            <span
              className="absolute left-3 top-3 grid size-8 place-items-center rounded-full bg-ink/70 text-ink-fg backdrop-blur-sm"
              style={{ transform: "translateZ(45px)" }}
            >
              <PlatformIcon platform={info.platform} className="size-4" />
            </span>

            {info.durationSeconds != null && (
              <span
                className="tabular absolute bottom-3 right-3 rounded-lg bg-ink/80 px-2 py-1 font-mono text-xs text-ink-fg backdrop-blur-sm"
                style={{ transform: "translateZ(45px)" }}
              >
                {formatDuration(info.durationSeconds)}
              </span>
            )}
          </div>
        </TiltCard>
      </motion.div>

      <motion.h1
        variants={reveal}
        className="display mt-6 line-clamp-3 text-[22px] leading-[1.15] text-fg sm:text-[26px]"
      >
        {info.title}
      </motion.h1>

      <motion.div
        variants={reveal}
        className="mt-4 flex flex-wrap items-center gap-2 text-[13px] text-muted"
      >
        {info.uploader && (
          <span className="flex min-w-0 items-center gap-1.5 rounded-full bg-fg/[0.05] px-2.5 py-1">
            <User size={13} weight="bold" className="shrink-0" />
            <span className="truncate">{info.uploader}</span>
          </span>
        )}
        {info.viewCount != null && (
          <span className="flex items-center gap-1.5 rounded-full bg-fg/[0.05] px-2.5 py-1">
            <Eye size={13} weight="bold" />
            {formatCount(info.viewCount)}
          </span>
        )}
        {info.likeCount != null && (
          <span className="flex items-center gap-1.5 rounded-full bg-fg/[0.05] px-2.5 py-1">
            <ThumbsUp size={13} weight="bold" />
            {formatCount(info.likeCount)}
          </span>
        )}
      </motion.div>
    </motion.aside>
  );
}
