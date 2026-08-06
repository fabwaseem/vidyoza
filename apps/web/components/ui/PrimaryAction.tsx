"use client";

import { DownloadSimple } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

/** The one loud control on the page. */
export function PrimaryAction({
  children,
  onClick,
}: {
  children: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "group relative flex h-14 flex-1 items-center justify-center gap-3 overflow-hidden rounded-full bg-accent px-8 sm:h-16",
        "text-[16px] font-semibold text-accent-fg shadow-[var(--shadow-md)] sm:text-[17px]",
        "transition-[transform,box-shadow] duration-300 ease-[var(--ease-out-quint)]",
        "hover:-translate-y-0.5 hover:shadow-[var(--shadow-lg)] active:translate-y-0 active:scale-[0.99]",
      )}
    >
      {/* Sheen that wipes across on hover. */}
      <span
        aria-hidden
        className="absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-white/25 opacity-0 transition-[transform,opacity] duration-700 ease-[var(--ease-out-quint)] group-hover:translate-x-[400%] group-hover:opacity-100"
      />
      <span className="relative flex items-center gap-3">
        {children}
        <span className="grid size-9 place-items-center rounded-full bg-accent-fg text-accent transition-transform duration-500 ease-[var(--ease-out-quint)] group-hover:translate-y-0.5">
          <DownloadSimple size={17} weight="bold" />
        </span>
      </span>
    </button>
  );
}
