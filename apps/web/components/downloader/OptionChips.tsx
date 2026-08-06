"use client";

import { motion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/utils";

export interface ChipOption {
  value: string;
  /** Big line: the thing being chosen. */
  label: string;
  /** Small line underneath, for context (bitrate, resolution, note). */
  hint?: string;
}

/*
  Zero bounce on the travelling pill. Any overshoot carries it past the chip
  it is landing on, which at the ends of a row reads as the pill leaving the
  group and sliding back in.
*/
export const INDICATOR_TRANSITION = { type: "spring", bounce: 0, duration: 0.45 } as const;

type OptionChipsProps = {
  legend: string;
  value: string;
  options: ChipOption[];
  onChange: (value: string) => void;
  className?: string;
};

/**
 * Large tactile selector for quality and container choice. Chips beat a
 * <select> here: every option is visible and comparable at a glance, and the
 * targets are big enough for thumbs. All chips share one width so the row
 * reads as a scale rather than a ragged list.
 */
export function OptionChips({
  legend,
  value,
  options,
  onChange,
  className,
}: OptionChipsProps) {
  const layoutId = useId();

  return (
    <fieldset className={cn("min-w-0", className)}>
      <legend className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
        {legend}
      </legend>

      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              aria-pressed={active}
              className={cn(
                // One height across every group, with or without a hint line,
                // so quality and format read as one system side by side.
                "group/chip relative isolate flex min-h-12 min-w-[5.75rem] flex-col items-center justify-center gap-1 rounded-2xl px-4 py-2",
                "transition-[transform,color,box-shadow] duration-300 ease-[var(--ease-out-quint)]",
                "hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]",
                active ? "text-accent-fg" : "text-fg",
              )}
            >
              {/* Resting surface. The selected pill slides over it. */}
              <span
                aria-hidden
                className={cn(
                  "absolute inset-0 -z-10 rounded-2xl border transition-colors duration-300 ease-[var(--ease-out-quint)]",
                  active
                    ? "border-transparent"
                    : "border-line-strong bg-surface/50 group-hover/chip:border-fg/35 group-hover/chip:bg-surface",
                )}
              />
              {active && (
                <motion.span
                  aria-hidden
                  layoutId={layoutId}
                  transition={INDICATOR_TRANSITION}
                  className="absolute inset-0 -z-10 rounded-2xl bg-accent shadow-[var(--shadow-md)]"
                />
              )}

              <span className="display-sm text-[15px] leading-none">{option.label}</span>
              {option.hint && (
                <span
                  className={cn(
                    "font-mono text-[10px] uppercase leading-none tracking-wide transition-colors duration-300",
                    active ? "text-accent-fg/75" : "text-muted",
                  )}
                >
                  {option.hint}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
