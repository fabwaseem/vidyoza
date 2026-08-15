import { motion } from "motion/react";

export function WorkbenchSkeleton() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="app-card rounded-xl p-3.5 space-y-3 animate-pulse select-none"
    >
      <div className="flex flex-col sm:flex-row gap-3.5 items-center">
        <div className="h-16 w-28 rounded-lg bg-[var(--surface-sunk)] shrink-0" />
        <div className="flex-1 space-y-1.5 w-full">
          <div className="h-3.5 w-3/4 rounded-md bg-[var(--surface-sunk)]" />
          <div className="h-2.5 w-1/3 rounded-md bg-[var(--surface-sunk)]" />
        </div>
        <div className="h-8 w-24 rounded-lg bg-[var(--surface-sunk)] shrink-0" />
      </div>
    </motion.div>
  );
}
