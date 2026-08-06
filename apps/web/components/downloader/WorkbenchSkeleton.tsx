"use client";

import { LinkSimple } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

const STEPS = ["Reaching the platform", "Reading the media", "Listing every quality"];

/**
 * The wait, laid out as the page that is about to replace it.
 *
 * Same two columns, same block sizes, so nothing jumps when the real media
 * lands. The status line names what is happening rather than spinning.
 */
export function WorkbenchSkeleton() {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setStep((s) => (s + 1) % STEPS.length), 1400);
    return () => clearInterval(id);
  }, []);

  const pulse = (delay = 0) =>
    reduce
      ? undefined
      : {
          animate: { opacity: [0.4, 0.85, 0.4] },
          transition: { duration: 1.5, repeat: Infinity, delay },
        };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-12">
      {/* Media rail slot */}
      <div>
        <div className="relative aspect-video overflow-hidden rounded-[20px] bg-fg/[0.06]">
          {!reduce && (
            <motion.span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 w-32 bg-gradient-to-r from-transparent via-accent/20 to-transparent"
              animate={{ x: ["-8rem", "calc(100% + 8rem)"] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
            />
          )}
          {[
            "left-3 top-3 border-l-2 border-t-2",
            "right-3 top-3 border-r-2 border-t-2",
            "left-3 bottom-3 border-b-2 border-l-2",
            "right-3 bottom-3 border-b-2 border-r-2",
          ].map((corner) => (
            <motion.span
              key={corner}
              aria-hidden
              className={`absolute size-5 rounded-[3px] border-accent/70 ${corner}`}
              animate={reduce ? undefined : { opacity: [0.35, 1, 0.35] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            />
          ))}
          <span className="absolute inset-0 grid place-items-center">
            <motion.span
              className="grid size-12 place-items-center rounded-full bg-fg text-bg"
              animate={reduce ? undefined : { scale: [1, 0.92, 1] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
            >
              <LinkSimple size={20} weight="bold" />
            </motion.span>
          </span>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <motion.div className="h-6 w-[88%] rounded-lg bg-fg/[0.07]" {...pulse(0)} />
          <motion.div className="h-6 w-[55%] rounded-lg bg-fg/[0.07]" {...pulse(0.12)} />
          <motion.div className="mt-1 h-4 w-[40%] rounded-lg bg-fg/[0.05]" {...pulse(0.24)} />
        </div>
      </div>

      {/* Control column slot */}
      <div className="glass rounded-[28px] p-6 sm:p-8">
        <div className="flex items-center gap-2.5">
          <span className="relative flex size-2 shrink-0">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-accent" />
          </span>
          <motion.p
            key={step}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="truncate text-[15px] font-medium text-fg"
          >
            {STEPS[step]}
          </motion.p>
          <p className="tabular ml-auto shrink-0 font-mono text-xs text-muted">~3s</p>
        </div>

        <div className="mt-8 space-y-7">
          {[4, 3].map((count, row) => (
            <div key={row}>
              <motion.div
                className="h-3 w-20 rounded bg-fg/[0.06]"
                {...pulse(row * 0.1)}
              />
              <div className="mt-3 flex flex-wrap gap-2">
                {Array.from({ length: count }).map((_, i) => (
                  <motion.span
                    key={i}
                    className="h-14 w-24 rounded-2xl bg-fg/[0.05]"
                    {...pulse(0.3 + i * 0.09)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>

        <motion.div
          className="mt-9 h-16 w-full rounded-full bg-fg/[0.06]"
          {...pulse(0.5)}
        />
      </div>
    </div>
  );
}
