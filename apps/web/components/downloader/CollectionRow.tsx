"use client";

import {
  ArrowCounterClockwise,
  CheckCircle,
  DownloadSimple,
  Eye,
  Prohibit,
  WarningCircle,
} from "@phosphor-icons/react";
import type { CollectionEntry, DownloadJob } from "@vidyoza/shared";
import Image from "next/image";
import { fileUrl } from "@/lib/api";
import { cn, formatBytes, formatCount, formatDuration } from "@/lib/utils";

/** What the row's trailing control is doing right now. */
export type RowState =
  | { phase: "idle" }
  | { phase: "queued" }
  | { phase: "running"; percentage: number }
  | { phase: "done"; job: DownloadJob }
  | { phase: "failed"; message: string };

export function CollectionRow({
  entry,
  index,
  state,
  onDownload,
}: {
  entry: CollectionEntry;
  index: number;
  state: RowState;
  onDownload: () => void;
}) {
  const blocked = entry.unavailable || entry.isLive;

  return (
    <li
      className={cn(
        "group relative flex items-center gap-3 px-3 py-3 sm:gap-4 sm:px-4",
        "transition-colors duration-300",
        blocked ? "opacity-55" : "hover:bg-fg/[0.03]",
      )}
    >
      <span className="tabular hidden w-7 shrink-0 text-right font-mono text-[12px] text-muted sm:block">
        {index}
      </span>

      <div className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-xl bg-fg/[0.06] sm:w-32">
        {entry.thumbnail && (
          <Image
            src={entry.thumbnail}
            alt=""
            fill
            unoptimized
            className="object-cover"
            sizes="128px"
          />
        )}
        {entry.durationSeconds != null && (
          <span className="tabular absolute bottom-1 right-1 rounded bg-ink/85 px-1 py-0.5 font-mono text-[10px] text-ink-fg">
            {formatDuration(entry.durationSeconds)}
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-[14px] font-medium leading-snug text-fg sm:text-[15px]">
          {entry.title}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
          {entry.viewCount != null && (
            <span className="flex items-center gap-1">
              <Eye size={12} weight="bold" />
              {formatCount(entry.viewCount)}
            </span>
          )}
          {entry.isLive && <Tag tone="warn">Live</Tag>}
          {entry.unavailable && <Tag tone="warn">Unavailable</Tag>}
          {state.phase === "done" && state.job.fileSizeBytes != null && (
            <span className="tabular font-mono text-[11px] text-muted">
              {formatBytes(state.job.fileSizeBytes)}
            </span>
          )}
          {state.phase === "failed" && (
            <span className="flex min-w-0 items-center gap-1 text-danger">
              <WarningCircle size={12} weight="fill" className="shrink-0" />
              <span className="truncate">{state.message}</span>
            </span>
          )}
        </div>
      </div>

      <div className="shrink-0">
        <RowAction entry={entry} state={state} blocked={blocked} onDownload={onDownload} />
      </div>
    </li>
  );
}

function RowAction({
  entry,
  state,
  blocked,
  onDownload,
}: {
  entry: CollectionEntry;
  state: RowState;
  blocked: boolean;
  onDownload: () => void;
}) {
  if (blocked) {
    return (
      <span
        className="grid size-10 place-items-center rounded-full text-muted"
        title={entry.isLive ? "Live streams can't be downloaded yet" : "This video is unavailable"}
      >
        <Prohibit size={17} weight="bold" />
      </span>
    );
  }

  if (state.phase === "done") {
    const href = fileUrl(state.job);
    return href ? (
      <a
        href={href}
        download={state.job.filename ?? undefined}
        className={cn(
          "flex h-10 items-center gap-2 rounded-full bg-success/15 px-4 text-[13px] font-semibold text-success",
          "transition-colors duration-300 hover:bg-success/25",
        )}
      >
        <CheckCircle size={15} weight="fill" />
        Save
      </a>
    ) : null;
  }

  if (state.phase === "queued" || state.phase === "running") {
    const pct = state.phase === "running" ? state.percentage : 0;
    return (
      <div className="flex h-10 w-[104px] items-center gap-2 rounded-full bg-fg/[0.06] px-3">
        <ProgressRing percentage={pct} indeterminate={state.phase === "queued"} />
        <span className="tabular font-mono text-[12px] text-muted">
          {state.phase === "queued" ? "queued" : `${Math.round(pct)}%`}
        </span>
      </div>
    );
  }

  const retry = state.phase === "failed";
  return (
    <button
      type="button"
      onClick={onDownload}
      aria-label={`${retry ? "Retry" : "Download"} ${entry.title}`}
      className={cn(
        "flex h-10 items-center gap-2 rounded-full px-4 text-[13px] font-semibold",
        "transition-[background-color,color,transform] duration-300 ease-[var(--ease-out-quint)]",
        "active:scale-[0.97]",
        retry
          ? "bg-danger/12 text-danger hover:bg-danger/20"
          : "bg-fg/[0.07] text-fg hover:bg-accent hover:text-accent-fg",
      )}
    >
      {retry ? (
        <ArrowCounterClockwise size={15} weight="bold" />
      ) : (
        <DownloadSimple size={15} weight="bold" />
      )}
      <span className="hidden sm:inline">{retry ? "Retry" : "Download"}</span>
    </button>
  );
}

/** Compact circular progress — a bar would not read at row scale. */
function ProgressRing({
  percentage,
  indeterminate,
}: {
  percentage: number;
  indeterminate: boolean;
}) {
  const r = 7;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - Math.min(100, Math.max(0, percentage)) / 100);

  return (
    <svg viewBox="0 0 18 18" className={cn("size-[18px] shrink-0", indeterminate && "animate-spin")}>
      <circle cx="9" cy="9" r={r} fill="none" stroke="currentColor" strokeWidth="2" className="text-fg/15" />
      <circle
        cx="9"
        cy="9"
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        className="text-accent"
        strokeDasharray={circumference}
        strokeDashoffset={indeterminate ? circumference * 0.75 : offset}
        transform="rotate(-90 9 9)"
        style={{ transition: indeterminate ? undefined : "stroke-dashoffset 0.4s ease-out" }}
      />
    </svg>
  );
}

function Tag({ children, tone }: { children: string; tone: "warn" }) {
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
        tone === "warn" && "bg-danger/12 text-danger",
      )}
    >
      {children}
    </span>
  );
}
