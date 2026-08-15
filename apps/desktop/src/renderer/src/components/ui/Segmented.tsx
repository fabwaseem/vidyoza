import { motion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

interface SegmentedProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (val: T) => void;
  size?: "sm" | "md";
  className?: string;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  size = "md",
  className,
}: SegmentedProps<T>) {
  const layoutId = useId();

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full bg-surface-sunk p-1 border border-line select-none",
        size === "sm" ? "h-8 text-xs" : "h-10 text-sm",
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "relative flex items-center justify-center gap-1.5 rounded-full font-medium transition-colors cursor-pointer",
              size === "sm" ? "px-3 py-1" : "px-4 py-1.5",
              active ? "text-accent-fg" : "text-muted hover:text-fg",
            )}
          >
            {active && (
              <motion.div
                layoutId={`segmented-${layoutId}`}
                transition={{ type: "spring", stiffness: 450, damping: 35 }}
                className="absolute inset-0 rounded-full bg-accent shadow-sm"
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              {opt.icon}
              {opt.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
