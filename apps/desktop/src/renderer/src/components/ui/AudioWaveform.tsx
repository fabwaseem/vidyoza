import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export function AudioWaveform({
  active = true,
  bars = 18,
  className,
}: {
  active?: boolean;
  bars?: number;
  className?: string;
}) {
  return (
    <div className={cn("flex items-end justify-center gap-1 h-8 select-none", className)}>
      {Array.from({ length: bars }).map((_, i) => {
        const heightFactors = [0.4, 0.7, 1.0, 0.6, 0.9, 0.5, 0.8, 0.3, 0.75, 0.95, 0.45, 0.85, 0.6, 1.0, 0.5, 0.7, 0.35, 0.65];
        const h = heightFactors[i % heightFactors.length] * 100;
        const duration = 0.6 + (i % 5) * 0.15;

        return (
          <motion.span
            key={i}
            className="w-1 rounded-full bg-gradient-to-t from-[var(--accent)] to-[var(--accent-secondary)]"
            animate={
              active
                ? {
                    height: [`${Math.max(15, h * 0.3)}%`, `${h}%`, `${Math.max(15, h * 0.2)}%`],
                  }
                : { height: "20%" }
            }
            transition={
              active
                ? {
                    duration,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: (i * 0.05) % 0.4,
                  }
                : { duration: 0.3 }
            }
          />
        );
      })}
    </div>
  );
}
