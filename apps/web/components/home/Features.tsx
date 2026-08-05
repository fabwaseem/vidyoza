"use client";

import { Diamond, Timer } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { AnimatedText } from "@/components/motion/AnimatedText";
import { SectionBadge } from "@/components/ui/SectionBadge";

function cell(delay: number) {
  return {
    initial: { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.3 },
    transition: { delay, duration: 0.55, ease: [0.16, 1, 0.3, 1] as const },
  };
}

/** Looping demo of the real progress readout, for the live-progress cell. */
function ProgressDemo() {
  const reduce = useReducedMotion();
  const [pct, setPct] = useState(reduce ? 78 : 0);

  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => {
      setPct((p) => (p >= 100 ? 0 : Math.min(100, p + Math.random() * 7)));
    }, 320);
    return () => clearInterval(id);
  }, [reduce]);

  const shown = Math.min(100, pct);
  return (
    <div className="mt-8 space-y-2.5">
      <div className="tabular flex items-center justify-between font-mono text-[13px] text-bg/75">
        <span>Downloading</span>
        <span>{shown.toFixed(1)}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-bg/15">
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-300 ease-out"
          style={{ width: `${shown}%` }}
        />
      </div>
      <div className="tabular flex items-center justify-between font-mono text-xs text-bg/50">
        <span>{((shown / 100) * 42.7).toFixed(1)} MB / 42.7 MB</span>
        <span>8.4 MB/s</span>
      </div>
    </div>
  );
}

export function Features() {
  return (
    <section id="features" className="scroll-mt-24 pt-20 sm:pt-28 lg:pt-36">
      <div className="shell">
        <SectionBadge number={2} label="What you get" />

        <div className="mt-6 flex flex-col gap-6 sm:mt-8 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
          <h2 className="display max-w-[14ch] text-[clamp(1.75rem,6vw,3.4rem)] text-fg sm:text-[clamp(2.25rem,4.4vw,3.4rem)]">
            <AnimatedText text="Built for files" />{" "}
            <AnimatedText text="worth keeping." delay={0.08} />
          </h2>
          <p className="max-w-sm text-[15px] leading-relaxed text-muted lg:pb-2">
            A rebuilt engine underneath, and the small details that decide whether a file is
            worth keeping once it lands.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-3 lg:mt-16 lg:grid-cols-12">
          {/* Live progress: the one dark cell, carrying the ember bar. */}
          <motion.article
            {...cell(0)}
            className="rounded-3xl bg-fg p-7 text-bg lg:col-span-7"
          >
            <h3 className="display-sm text-2xl">Live progress</h3>
            <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-bg/65">
              Speed, size and time remaining stream in while the engine works. No spinner,
              no guessing how long is left.
            </p>
            <ProgressDemo />
          </motion.article>

          {/* Quality range, told in numerals. */}
          <motion.article
            {...cell(0.08)}
            className="flex flex-col justify-between rounded-3xl bg-surface p-7 shadow-[var(--shadow-sm)] lg:col-span-5"
          >
            <p className="display text-[clamp(4rem,14vw,7rem)] text-fg">4K</p>
            <div className="mt-8">
              <h3 className="display-sm text-2xl text-fg">Every quality</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">
                From Ultra HD down to data-saver 144p, in MP4, MKV or WebM.
              </p>
            </div>
          </motion.article>

          <motion.article
            {...cell(0.05)}
            className="rounded-3xl bg-surface p-7 shadow-[var(--shadow-sm)] lg:col-span-4"
          >
            <h3 className="display-sm text-2xl text-fg">Audio only</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">
              Pull just the sound, with the cover art baked into the tags.
            </p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {["MP3", "M4A", "OPUS", "WAV", "FLAC"].map((f) => (
                <li
                  key={f}
                  className="rounded-md border border-line-strong px-2.5 py-1 font-mono text-xs text-fg"
                >
                  {f}
                </li>
              ))}
            </ul>
          </motion.article>

          <motion.article
            {...cell(0.1)}
            className="rounded-3xl bg-surface p-7 shadow-[var(--shadow-sm)] lg:col-span-4"
          >
            <Timer size={26} weight="light" className="text-accent" />
            <h3 className="display-sm mt-5 text-2xl text-fg">Gone in two hours</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">
              No accounts, no tracking. Finished files delete themselves off the server.
            </p>
          </motion.article>

          <motion.article {...cell(0.15)} className="rounded-3xl bg-accent-soft p-7 lg:col-span-4">
            <Diamond size={26} weight="light" className="text-accent" />
            <h3 className="display-sm mt-5 text-2xl text-fg">Clean output</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">
              No watermarks, readable filenames, containers that play everywhere.
            </p>
          </motion.article>
        </div>
      </div>
    </section>
  );
}
