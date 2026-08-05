import { cn } from "@/lib/utils";

/*
  Section opener: a numbered disc next to a hairline pill. Gives every band a
  fixed anchor point so the page reads as a sequence rather than a stack.
*/
export function SectionBadge({
  number,
  label,
  tone = "paper",
  className,
}: {
  number: number;
  label: string;
  tone?: "paper" | "ink";
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span
        className={cn(
          "grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold sm:size-7 sm:text-xs",
          tone === "ink" ? "bg-ink-fg text-ink" : "bg-fg text-bg",
        )}
      >
        {number}
      </span>
      <span
        className={cn(
          "rounded-full border px-3 py-1 text-xs font-medium sm:px-4 sm:py-1.5 sm:text-[13px]",
          tone === "ink"
            ? "border-ink-fg/25 text-ink-fg"
            : "border-line-strong text-fg",
        )}
      >
        {label}
      </span>
    </div>
  );
}
