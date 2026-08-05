"use client";

import type { Platform } from "@vidyoza/shared";
import { motion } from "framer-motion";
import { Download, HardDriveDownload, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatedText } from "@/components/motion/AnimatedText";
import { FadeIn } from "@/components/motion/FadeIn";
import { Button } from "@/components/ui/Button";
import { PlatformIcon } from "@/components/ui/PlatformIcon";
import { clearHistory, readHistory, type HistoryItem } from "@/lib/history";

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
    <section className="relative min-h-dvh pt-36 pb-20">
      <div className="shell max-w-4xl">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <FadeIn>
              <p className="text-xs font-semibold tracking-[0.3em] text-accent uppercase">
                Local & private
              </p>
            </FadeIn>
            <h1 className="heading mt-3 text-4xl font-bold uppercase tracking-tight sm:text-5xl">
              <AnimatedText text="Your downloads." />
            </h1>
            <FadeIn delay={0.2}>
              <p className="mt-3 max-w-md text-sm text-muted-foreground">
                History lives only in this browser. Server files expire two hours after each
                download finishes.
              </p>
            </FadeIn>
          </div>
          {items && items.length > 0 && (
            <FadeIn delay={0.25}>
              <Button variant="destructive" size="sm" onClick={handleClear}>
                <Trash2 className="size-4" />
                Clear history
              </Button>
            </FadeIn>
          )}
        </div>

        <div className="mt-12 space-y-3">
          {items === null ? null : items.length === 0 ? (
            <FadeIn>
              <div className="glass flex flex-col items-center gap-4 rounded-3xl py-20 text-center">
                <span className="grid size-14 place-items-center rounded-2xl bg-[oklch(1_0_0/6%)] text-muted-foreground">
                  <HardDriveDownload className="size-6" />
                </span>
                <div>
                  <p className="font-semibold">Nothing here yet</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Files you download will show up here.
                  </p>
                </div>
                <Link href="/">
                  <Button>Download something</Button>
                </Link>
              </div>
            </FadeIn>
          ) : (
            items.map((item, i) => {
              const expired =
                Date.now() - new Date(item.completedAt).getTime() > 2 * 60 * 60 * 1000;
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="glass flex items-center gap-4 rounded-2xl p-4"
                >
                  <div className="relative hidden h-16 w-28 shrink-0 overflow-hidden rounded-xl bg-[oklch(1_0_0/5%)] sm:block">
                    {item.thumbnail && (
                      <Image
                        src={item.thumbnail}
                        alt=""
                        fill
                        unoptimized
                        className="object-cover"
                        sizes="112px"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{item.title}</p>
                    <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <PlatformIcon
                        platform={item.platform as Platform}
                        className="size-3.5"
                      />
                      {item.kind === "audio" ? "Audio" : "Video"}
                      {item.quality ? ` · ${item.quality}` : ""}
                      {item.format ? ` · ${item.format.toUpperCase()}` : ""}
                      {" · "}
                      {new Date(item.completedAt).toLocaleString()}
                    </p>
                  </div>
                  {!expired && item.fileUrl ? (
                    <a href={`/api${item.fileUrl}`} download={item.filename ?? undefined}>
                      <Button size="sm" variant="secondary">
                        <Download className="size-4" />
                        Save
                      </Button>
                    </a>
                  ) : (
                    <span className="shrink-0 rounded-full bg-[oklch(1_0_0/6%)] px-3 py-1 text-xs text-muted-foreground">
                      Expired
                    </span>
                  )}
                </motion.div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
