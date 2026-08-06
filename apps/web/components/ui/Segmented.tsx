"use client";

import { motion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

type SegmentedProps<T extends string> = {
  value: T;
  options: SegmentedOption<T>[];
  onChange: (value: T) => void;
  /** Stretch to the container, splitting the width evenly between options. */
  fullWidth?: boolean;
  className?: string;
};

/*
  The travelling indicator is a spring with zero bounce on purpose. Any bounce
  overshoots past the option it is landing on, which at the ends of the track
  visibly pushes the pill outside the bar before it settles. overflow-hidden
  is the belt to that braces.
*/
const INDICATOR_TRANSITION = { type: "spring", bounce: 0, duration: 0.45 } as const;

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  fullWidth = false,
  className,
}: SegmentedProps<T>) {
  const layoutId = useId();
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 overflow-hidden rounded-full bg-surface-sunk p-1",
        fullWidth && "flex w-full",
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={cn(
              "relative flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-medium",
              "transition-colors duration-300 ease-[var(--ease-out-quint)]",
              fullWidth && "flex-1",
              active ? "text-bg" : "text-muted hover:text-fg",
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={INDICATOR_TRANSITION}
                className="absolute inset-0 rounded-full bg-fg shadow-[var(--shadow-sm)]"
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              {option.icon}
              {option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
