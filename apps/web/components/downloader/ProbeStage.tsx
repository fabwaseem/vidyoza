"use client";

import { LinkSimple } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

const STEPS = ["Reaching the platform", "Reading the media", "Listing every quality"];

/**
 * The wait between paste and details. It shows the skeleton of the card that
 * is about to arrive with a scanner sweeping over it, so the layout is already
 * familiar by the time real content lands.
 */
export function ProbeStage() {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setStep((s) => (s + 1) % STEPS.length), 1400);
    return () => clearInterval(id);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 22, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="glass relative mt-4 overflow-hidden rounded-[28px] p-5 sm:rounded-[32px] sm:p-7"
    >
      {/* Scanner beam sweeping the whole panel. */}
      {!reduce && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 w-40 bg-gradient-to-r from-transparent via-accent/20 to-transparent"
          animate={{ x: ["-10rem", "calc(100% + 10rem)"] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
        />
      )}

      <div className="relative grid gap-5 sm:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] sm:gap-7">
        {/* Thumbnail slot with a reticle. */}
        <div className="relative aspect-video overflow-hidden rounded-2xl bg-fg/[0.06]">
          {["left-3 top-3 border-l-2 border-t-2", "right-3 top-3 border-r-2 border-t-2", "left-3 bottom-3 border-b-2 border-l-2", "right-3 bottom-3 border-b-2 border-r-2"].map(
            (corner) => (
              <motion.span
                key={corner}
                aria-hidden
                className={`absolute size-5 rounded-[3px] border-accent/70 ${corner}`}
                animate={reduce ? undefined : { opacity: [0.35, 1, 0.35] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
              />
            ),
          )}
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

        {/* Text slots. */}
        <div className="flex flex-col justify-center gap-3">
          {[
            "h-6 w-[85%]",
            "h-6 w-[60%]",
            "h-4 w-[45%]",
          ].map((size, i) => (
            <motion.div
              key={size}
              className={`rounded-lg bg-fg/[0.07] ${size}`}
              animate={reduce ? undefined : { opacity: [0.45, 0.9, 0.45] }}
              transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.15 }}
            />
          ))}

          <div className="mt-3 flex gap-2">
            {[0, 1, 2, 3].map((i) => (
              <motion.span
                key={i}
                className="h-10 w-16 rounded-2xl bg-fg/[0.05]"
                animate={reduce ? undefined : { opacity: [0.4, 0.85, 0.4] }}
                transition={{ duration: 1.5, repeat: Infinity, delay: 0.5 + i * 0.12 }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Live status line. */}
      <div className="relative mt-6 flex items-center justify-between gap-4 border-t border-line pt-5">
        <div className="flex min-w-0 items-center gap-2.5">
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
        </div>
        <p className="tabular shrink-0 font-mono text-xs text-muted">usually ~3s</p>
      </div>
    </motion.div>
  );
}
