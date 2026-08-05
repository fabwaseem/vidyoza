"use client";

import { ClockCounterClockwise, DownloadSimple, Trash } from "@phosphor-icons/react";
import type { Platform } from "@vidyoza/shared";
import { motion } from "motion/react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { AnimatedText } from "@/components/motion/AnimatedText";
import { FadeIn } from "@/components/motion/FadeIn";
import { Button } from "@/components/ui/Button";
import { PlatformIcon } from "@/components/ui/PlatformIcon";
import { RollAnchor, RollLink } from "@/components/ui/RollButton";
import { SectionBadge } from "@/components/ui/SectionBadge";
import { clearHistory, readHistory, type HistoryItem } from "@/lib/history";

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

export function HistoryList() {
  const [items, setItems] = useState<HistoryItem[] | null>(null);

  useEffect(() => {
    setItems(readHistory());
  }, []);

  const handleClear = () => {
    clearHistory();
    setItems([]);
  };

  return (
    <section className="min-h-dvh pt-28 pb-24 sm:pt-32">
      <div className="shell max-w-4xl">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <SectionBadge number={1} label="This browser only" />
            <h1 className="display mt-6 max-w-[12ch] text-[clamp(2rem,7vw,3.6rem)] text-fg sm:mt-8">
              <AnimatedText text="Your downloads." />
            </h1>
            <FadeIn delay={0.15}>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">
                History is kept in this browser and nowhere else. The files themselves
                expire two hours after each download finishes.
              </p>
            </FadeIn>
          </div>
          {items && items.length > 0 && (
            <FadeIn delay={0.2}>
              <Button variant="danger" size="sm" onClick={handleClear}>
                <Trash size={15} weight="bold" />
                Clear history
              </Button>
            </FadeIn>
          )}
        </div>

        <div className="mt-12">
          {items === null ? (
            <div className="space-y-3" aria-busy>
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="flex animate-pulse items-center gap-4 rounded-3xl bg-surface p-4 shadow-[var(--shadow-sm)]"
                >
                  <div className="hidden h-14 w-24 shrink-0 rounded-xl bg-fg/[0.06] sm:block" />
                  <div className="flex-1 space-y-2.5">
                    <div className="h-4 w-2/3 rounded bg-fg/[0.06]" />
                    <div className="h-3 w-1/3 rounded bg-fg/[0.05]" />
                  </div>
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <FadeIn>
              <div className="flex flex-col items-center gap-5 rounded-3xl bg-surface py-20 text-center shadow-[var(--shadow-sm)]">
                <ClockCounterClockwise size={30} weight="light" className="text-muted" />
                <div>
                  <p className="font-medium text-fg">Nothing here yet</p>
                  <p className="mt-1 max-w-xs text-sm text-muted">
                    Files you download will be listed here, newest first.
                  </p>
                </div>
                <RollLink href="/#paste" variant="ember" size="sm">
                  Download something
                </RollLink>
              </div>
            </FadeIn>
          ) : (
            <ul className="border-t border-line">
              {items.map((item, i) => {
                const expired =
                  Date.now() - new Date(item.completedAt).getTime() > TWO_HOURS_MS;
                return (
                  <motion.li
                    key={item.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className="flex items-center gap-4 border-b border-line py-4"
                  >
                    <div className="relative hidden h-14 w-24 shrink-0 overflow-hidden rounded-xl bg-fg/[0.05] sm:block">
                      {item.thumbnail && (
                        <Image
                          src={item.thumbnail}
                          alt=""
                          fill
                          unoptimized
                          className="object-cover"
                          sizes="96px"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-medium text-fg">{item.title}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-muted">
                        <PlatformIcon
                          platform={item.platform as Platform}
                          className="size-3.5"
                        />
                        <span>
                          {item.kind === "audio" ? "Audio" : "Video"}
                          {item.quality ? `, ${item.quality}` : ""}
                          {item.format ? `, ${item.format.toUpperCase()}` : ""}
                        </span>
                        <span className="tabular font-mono">
                          {new Date(item.completedAt).toLocaleDateString()}
                        </span>
                      </p>
                    </div>
                    {!expired && item.fileUrl ? (
                      <RollAnchor
                        href={`/api${item.fileUrl}`}
                        download={item.filename ?? undefined}
                        variant="paper"
                        size="sm"
                        icon={<DownloadSimple size={13} weight="bold" className="text-bg" />}
                      >
                        Save
                      </RollAnchor>
                    ) : (
                      <span className="shrink-0 rounded-full border border-line px-3 py-1 text-xs text-muted">
                        Expired
                      </span>
                    )}
                  </motion.li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
