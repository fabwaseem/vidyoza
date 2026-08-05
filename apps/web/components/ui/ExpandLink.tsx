import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/*
  A disc that grows into a labelled pill when its parent `.group` is hovered.
  The label is measured by a 0fr -> 1fr grid column, so the pill sizes itself
  to whatever text it is given — no hardcoded widths to drift out of sync.
*/
export function ExpandLink({
  label,
  icon,
  tone = "paper",
  className,
}: {
  label: string;
  icon: ReactNode;
  tone?: "paper" | "ink";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full shadow-[var(--shadow-sm)]",
        tone === "ink" ? "bg-fg text-bg" : "bg-surface text-fg",
        className,
      )}
    >
      <span className="grid size-9 shrink-0 place-items-center transition-transform duration-300 ease-out group-hover:rotate-0 -rotate-45">
        {icon}
      </span>
      <span className="grid grid-cols-[0fr] transition-[grid-template-columns] duration-300 ease-out group-hover:grid-cols-[1fr]">
        <span className="overflow-hidden">
          <span className="block whitespace-nowrap pr-4 text-[13px] font-medium opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-hover:delay-100">
            {label}
          </span>
        </span>
      </span>
    </span>
  );
}
