import { Tick01Icon, SquareIcon, Video01Icon } from "hugeicons-react";
import type { CollectionEntry } from "@vidyoza/shared";
import { cn, formatDuration, formatNumber } from "@/lib/utils";

interface CollectionRowProps {
  index: number;
  entry: CollectionEntry;
  selected: boolean;
  onToggle: () => void;
  status?: string;
  progress?: number;
}

export function CollectionRow({
  index,
  entry,
  selected,
  onToggle,
  status,
  progress,
}: CollectionRowProps) {
  return (
    <div
      onClick={entry.unavailable ? undefined : onToggle}
      className={cn(
        "group flex items-center gap-3 rounded-lg p-2.5 border transition-all duration-150 select-none app-card",
        entry.unavailable
          ? "opacity-40 cursor-not-allowed bg-[var(--surface-sunk)]/50 border-[var(--line)]"
          : selected
            ? "bg-[var(--accent-soft)] border-[var(--accent)]/40 shadow-2xs cursor-pointer"
            : "bg-[var(--surface)] border-[var(--line)] hover:border-[var(--line-strong)] hover:bg-[var(--surface-hover)] cursor-pointer",
      )}
    >
      {/* Index Number */}
      <span className="font-mono text-xs font-bold text-[var(--muted)] w-6 text-center shrink-0">
        {index + 1}
      </span>

      {/* Selection Checkbox */}
      <button
        type="button"
        disabled={entry.unavailable}
        className="flex size-4.5 shrink-0 items-center justify-center rounded-md border border-[var(--line-strong)] transition-colors"
      >
        {selected ? (
          <span className="flex size-full items-center justify-center rounded-md bg-[var(--accent)] text-white">
            <Tick01Icon size={12} />
          </span>
        ) : (
          <SquareIcon size={12} className="text-transparent" />
        )}
      </button>

      {/* Thumbnail */}
      <div className="relative h-12 w-20 rounded-md overflow-hidden bg-black/80 border border-[var(--line)] shrink-0">
        {entry.thumbnail ? (
          <img src={entry.thumbnail} alt={entry.title} className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center text-[var(--muted)]">
            <Video01Icon size={16} />
          </div>
        )}
        {entry.durationSeconds ? (
          <span className="absolute bottom-0.5 right-0.5 rounded bg-black/80 px-1 py-0.2 text-[8px] font-mono font-semibold text-white">
            {formatDuration(entry.durationSeconds)}
          </span>
        ) : null}
      </div>

      {/* Title & Stats */}
      <div className="min-w-0 flex-1 space-y-0.5">
        <h4 className="font-display font-semibold text-xs sm:text-sm text-[var(--fg)] line-clamp-1 group-hover:text-[var(--accent)] transition-colors">
          {entry.title}
        </h4>
        <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--muted)]">
          {entry.viewCount !== null && (
            <span>{formatNumber(entry.viewCount)} views</span>
          )}
          {entry.isLive && (
            <span className="rounded bg-red-500/20 px-1 py-0.2 text-[8px] font-bold text-red-500 uppercase">
              LIVE
            </span>
          )}
          {entry.unavailable && (
            <span className="text-[var(--danger)] font-medium">Unavailable</span>
          )}
        </div>
      </div>

      {/* Status Badge / Progress */}
      {status && (
        <div className="shrink-0 text-right font-mono text-xs">
          {status === "DOWNLOADING" && progress !== undefined ? (
            <div className="flex items-center gap-2">
              <span className="font-bold text-[var(--accent)]">{progress.toFixed(0)}%</span>
              <div className="w-12 h-1.5 rounded bg-[var(--surface-sunk)] overflow-hidden border border-[var(--line)] hidden sm:block">
                <div className="h-full bg-[var(--accent)]" style={{ width: `${progress}%` }} />
              </div>
            </div>
          ) : status === "COMPLETED" ? (
            <span className="font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
              Saved
            </span>
          ) : status === "FAILED" ? (
            <span className="font-bold text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded-md border border-rose-500/20">
              Failed
            </span>
          ) : (
            <span className="text-[var(--muted)] text-[11px]">{status}</span>
          )}
        </div>
      )}
    </div>
  );
}
