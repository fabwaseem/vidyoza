import { motion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/utils";

export interface ChipOption {
  value: string;
  label: string;
  hint?: string;
}

interface OptionChipsProps {
  options: ChipOption[];
  value: string;
  onChange: (val: string) => void;
  className?: string;
  size?: "sm" | "md";
}

export function OptionChips({
  options,
  value,
  onChange,
  className,
  size = "md",
}: OptionChipsProps) {
  const layoutId = useId();

  return (
    <div className={cn("flex flex-wrap gap-2 select-none", className)}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "group relative flex items-center justify-between gap-2 rounded-full border transition-all duration-200 cursor-pointer",
              size === "sm" ? "px-3 py-1 text-xs" : "px-4 py-2 text-sm",
              active
                ? "border-accent text-accent-fg font-semibold shadow-sm"
                : "border-line bg-surface text-fg hover:border-line-strong hover:bg-surface-sunk font-medium",
            )}
          >
            {active && (
              <motion.div
                layoutId={`chip-active-${layoutId}`}
                transition={{ type: "spring", stiffness: 450, damping: 35 }}
                className="absolute inset-0 rounded-full bg-accent -z-0"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
            {opt.hint && (
              <span
                className={cn(
                  "relative z-10 font-mono text-[10px] font-normal transition-colors",
                  active ? "text-accent-fg/80" : "text-muted group-hover:text-fg/80",
                )}
              >
                {opt.hint}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
