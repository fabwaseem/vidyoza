"use client";

import {
  ArrowCounterClockwise,
  ArrowRight,
  CheckCircle,
  DownloadSimple,
  LockKey,
  WarningOctagon,
} from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/Button";
import { cn, formatBytes, formatDuration, formatSpeed } from "@/lib/utils";

export interface ProgressState {
  percentage: number;
  speed: number;
  eta: number;
  downloadedBytes: number;
  totalBytes: number;
  status: string;
}

const panel = {
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const },
};

const STATUS_LABELS: Record<string, string> = {
  QUEUED: "Waiting in queue",
  FETCHING_INFO: "Analyzing media",
  DOWNLOADING: "Downloading",
  CONVERTING: "Converting",
};

/* -------------------------------------------------------------- progress -- */

export function ProgressPanel({
  progress,
  onCancel,
}: {
  progress: ProgressState;
  onCancel: () => void;
}) {
  const reduce = useReducedMotion();
  const pct = Math.max(0, Math.min(100, progress.percentage));
  const indeterminate = progress.status === "QUEUED" || progress.status === "FETCHING_INFO";

  return (
    <motion.div {...panel} className="p-5 sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[13px] font-medium uppercase tracking-[0.12em] text-muted">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-accent" />
            </span>
            {STATUS_LABELS[progress.status] ?? "Working"}
          </p>
          {/* The number does the talking. */}
          <p className="tabular display mt-2 text-[clamp(3rem,13vw,5.5rem)] leading-[0.9] text-fg">
            {pct.toFixed(1)}
            <span className="text-[0.4em] text-muted">%</span>
          </p>
        </div>

        <Button variant="danger" size="sm" onClick={onCancel} className="mb-2">
          Cancel
        </Button>
      </div>

      {/* Track */}
      <div
        role="progressbar"
        aria-valuenow={indeterminate ? undefined : Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="relative mt-5 h-3 overflow-hidden rounded-full bg-fg/[0.08]"
      >
        {indeterminate ? (
          <motion.div
            className="absolute inset-y-0 w-1/3 rounded-full bg-accent/70"
            animate={reduce ? undefined : { x: ["-35%", "300%"] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
          />
        ) : (
          <motion.div
            className="absolute inset-y-0 left-0 rounded-full bg-accent"
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
            {!reduce && (
              <motion.span
                aria-hidden
                className="absolute inset-y-0 right-0 w-16 bg-gradient-to-r from-transparent to-white/40"
                animate={{ opacity: [0.35, 0.9, 0.35] }}
                transition={{ duration: 1.4, repeat: Infinity }}
              />
            )}
          </motion.div>
        )}
      </div>

      {/* Telemetry */}
      <div className="mt-5 grid grid-cols-3 gap-2.5">
        <Stat label="Downloaded" value={formatBytes(progress.downloadedBytes)} />
        <Stat
          label="Total"
          value={progress.totalBytes > 0 ? formatBytes(progress.totalBytes) : "—"}
        />
        <Stat
          label={progress.eta > 0 ? "Time left" : "Speed"}
          value={
            progress.eta > 0
              ? formatDuration(progress.eta)
              : progress.speed > 0
                ? formatSpeed(progress.speed)
                : "—"
          }
          accent
        />
      </div>
    </motion.div>
  );
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-2xl bg-fg/[0.04] px-3 py-3 sm:px-4">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
        {label}
      </p>
      <p
        className={cn(
          "tabular mt-1 font-mono text-[15px] sm:text-lg",
          accent ? "text-accent" : "text-fg",
        )}
      >
        {value}
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------- result -- */

export function ResultPanel({
  fileUrl,
  filename,
  fileSizeBytes,
  onReset,
}: {
  fileUrl: string | null;
  filename: string | null;
  fileSizeBytes: number | null;
  onReset: () => void;
}) {
  return (
    <motion.div {...panel} className="p-5 sm:p-7">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        {/* min-w-0 lets this shrink so a long filename truncates instead of
            shoving the save button past the card's clipped edge. */}
        <div className="flex min-w-0 items-center gap-4">
          <motion.span
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", bounce: 0.4, duration: 0.7 }}
            className="grid size-14 shrink-0 place-items-center rounded-full bg-success/12 text-success"
          >
            <CheckCircle size={30} weight="fill" />
          </motion.span>
          <div className="min-w-0">
            <p className="display text-2xl text-fg sm:text-3xl">Your file is ready.</p>
            <p className="tabular mt-1.5 truncate font-mono text-[13px] text-muted">
              {formatBytes(fileSizeBytes)}
              {filename ? ` · ${filename}` : ""}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-3 sm:flex-row sm:items-center">
          <Button variant="ghost" onClick={onReset} className="whitespace-nowrap sm:h-14">
            New download
          </Button>
          {fileUrl && (
            <a
              href={fileUrl}
              download={filename ?? undefined}
              className={cn(
                "group relative flex h-14 shrink-0 items-center justify-center gap-3 whitespace-nowrap rounded-full bg-accent px-8",
                "text-[16px] font-semibold text-accent-fg shadow-[var(--shadow-md)]",
                "transition-[transform,box-shadow] duration-300 ease-[var(--ease-out-quint)]",
                "hover:-translate-y-0.5 hover:shadow-[var(--shadow-lg)] active:translate-y-0",
              )}
            >
              Save file
              <span className="grid size-9 place-items-center rounded-full bg-accent-fg text-accent transition-transform duration-500 ease-[var(--ease-out-quint)] group-hover:translate-y-0.5">
                <DownloadSimple size={17} weight="bold" />
              </span>
            </a>
          )}
        </div>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ gate -- */

/**
 * The length limit, stated once and plainly. No meters, no allowance maths:
 * the visitor does not need to audit two numbers to understand one action.
 */
export function GatePanel({
  onSignIn,
  onBack,
}: {
  onSignIn: () => void;
  onBack: () => void;
}) {
  return (
    <motion.div {...panel} className="relative overflow-hidden p-5 sm:p-7">
      {/* Warm wash so the gate reads as a different moment, same theme. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-accent-soft via-transparent to-transparent"
      />

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
        <div className="flex items-start gap-4">
          <motion.span
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", bounce: 0.35, duration: 0.6 }}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-accent-fg shadow-[var(--shadow-sm)]"
          >
            <LockKey size={20} weight="bold" />
          </motion.span>
          <div className="min-w-0">
            <p className="display text-[22px] leading-tight text-fg sm:text-[26px]">
              Sign in to download longer videos.
            </p>
            <p className="mt-2 max-w-md text-[14px] leading-relaxed text-muted sm:text-[15px]">
              It&apos;s free and takes a few seconds. This download starts again the moment
              you&apos;re back.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            onClick={onBack}
            className="rounded-full px-4 py-3 text-sm font-medium text-muted transition-colors duration-300 hover:bg-fg/[0.05] hover:text-fg"
          >
            Change options
          </button>
          <button
            onClick={onSignIn}
            className={cn(
              "group relative flex h-14 items-center gap-3 rounded-full bg-fg pl-7 pr-2",
              "whitespace-nowrap text-[16px] font-semibold text-bg shadow-[var(--shadow-md)]",
              "transition-[transform,box-shadow] duration-300 ease-[var(--ease-out-quint)]",
              "hover:-translate-y-0.5 hover:shadow-[var(--shadow-lg)] active:translate-y-0",
            )}
          >
            Sign in
            <span className="grid size-10 place-items-center rounded-full bg-bg text-fg transition-transform duration-500 ease-[var(--ease-out-quint)] group-hover:translate-x-0.5">
              <ArrowRight size={16} weight="bold" />
            </span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/* ----------------------------------------------------------------- error -- */

export function ErrorPanel({
  message,
  onRetry,
  onEdit,
}: {
  message: string | null;
  onRetry: () => void;
  /** Back to the picker with the media still loaded. */
  onEdit: () => void;
}) {
  return (
    <motion.div {...panel} className="p-5 sm:p-7">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-danger/12 text-danger">
            <WarningOctagon size={24} weight="fill" />
          </span>
          <div className="min-w-0">
            <p className="display text-xl text-fg sm:text-2xl">That didn&apos;t work.</p>
            <p className="mt-1.5 max-w-lg text-[14px] leading-relaxed text-muted">
              {message ?? "The download failed."}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <Button onClick={onRetry}>
            <ArrowCounterClockwise size={16} weight="bold" />
            Try again
          </Button>
          <Button variant="secondary" onClick={onEdit}>
            Change options
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
