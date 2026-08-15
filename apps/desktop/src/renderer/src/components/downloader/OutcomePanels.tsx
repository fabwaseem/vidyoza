import { motion } from "motion/react";
import {
  CheckCircle,
  FolderOpen,
  PlayCircle,
  Copy,
  ArrowCounterClockwise,
  WarningOctagon,
  FileVideo,
  FileAudio,
  Sparkle,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { formatBytes, formatDuration, formatSpeed } from "@/lib/utils";
import { openPath, showItemInFolder } from "@/lib/api";

export interface ProgressState {
  percentage: number;
  speed: number;
  eta: number;
  downloadedBytes: number;
  totalBytes: number;
  status: string;
}

/* -------------------------------------------------------------- Progress Panel */

export function ProgressPanel({
  progress,
  onCancel,
}: {
  progress: ProgressState;
  onCancel: () => void;
}) {
  const pct = Math.max(0, Math.min(100, progress.percentage));
  const isIndeterminate = progress.status === "QUEUED" || progress.status === "FETCHING_INFO";

  const statusLabel =
    progress.status === "QUEUED"
      ? "Queued in Vidyoza Engine"
      : progress.status === "FETCHING_INFO"
        ? "Extracting Stream Feeds"
        : progress.status === "CONVERTING"
          ? "Merging & Remuxing Containers"
          : "Direct Stream Downloading";

  return (
    <div className="p-8 sm:p-10 space-y-8 select-none">
      {/* Top Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--accent)] opacity-80" />
              <span className="relative inline-flex size-2.5 rounded-full bg-[var(--accent)]" />
            </span>
            <span>{statusLabel}</span>
          </div>

          <div className="font-display font-black text-6xl sm:text-7xl text-[var(--fg)] mt-2 tracking-tight flex items-baseline">
            <span>{pct.toFixed(1)}</span>
            <span className="text-3xl text-[var(--muted)] font-bold ml-1.5">%</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="rounded-2xl bg-rose-500/10 px-5 py-2.5 text-xs font-bold text-rose-400 hover:bg-rose-500/20 border border-rose-500/30 transition-colors cursor-pointer mb-2"
        >
          Cancel Download
        </button>
      </div>

      {/* Progress Track */}
      <div
        role="progressbar"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="relative h-4 w-full overflow-hidden rounded-full bg-[var(--surface-sunk)] border border-[var(--line-strong)] shadow-inner"
      >
        {isIndeterminate ? (
          <motion.div
            className="absolute inset-y-0 w-1/3 rounded-full btn-neon"
            animate={{ x: ["-40%", "340%"] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
          />
        ) : (
          <motion.div
            className="absolute inset-y-0 left-0 rounded-full btn-neon shadow-[0_0_20px_var(--accent-glow)]"
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <motion.span
              className="absolute inset-y-0 right-0 w-24 bg-gradient-to-r from-transparent via-white/50 to-transparent"
              animate={{ opacity: [0.2, 0.9, 0.2] }}
              transition={{ duration: 1.2, repeat: Infinity }}
            />
          </motion.div>
        )}
      </div>

      {/* Telemetry Dashboard Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatWidget label="Downloaded" value={formatBytes(progress.downloadedBytes)} highlight />
        <StatWidget
          label="Total Stream Size"
          value={progress.totalBytes > 0 ? formatBytes(progress.totalBytes) : "Calculating..."}
        />
        <StatWidget
          label="Transfer Speed"
          value={progress.speed > 0 ? formatSpeed(progress.speed) : "—"}
          highlight
        />
        <StatWidget
          label="Estimated Time"
          value={progress.eta > 0 ? formatDuration(progress.eta) : "—"}
        />
      </div>
    </div>
  );
}

function StatWidget({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="rounded-2xl bg-[var(--surface-sunk)] p-4 border border-[var(--line)] shadow-sm">
      <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">{label}</div>
      <div
        className={`mt-1 font-mono text-sm sm:text-base font-bold truncate ${
          highlight ? "text-[var(--accent)]" : "text-[var(--fg)]"
        }`}
      >
        {value}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Result Panel */

export function ResultPanel({
  title,
  thumbnail,
  filePath,
  fileSize,
  kind,
  onReset,
  onPlay,
}: {
  title: string;
  thumbnail?: string | null;
  filePath: string;
  fileSize?: number | null;
  kind?: "video" | "audio";
  onReset: () => void;
  onPlay?: () => void;
}) {
  const handleOpenFolder = () => {
    if (filePath) {
      showItemInFolder(filePath);
    }
  };

  const handleOpenFile = () => {
    if (filePath) {
      openPath(filePath);
    }
  };

  const handleCopyPath = () => {
    if (filePath) {
      navigator.clipboard.writeText(filePath);
      toast.success("File path copied to clipboard");
    }
  };

  return (
    <div className="p-8 sm:p-10 space-y-6 select-none">
      {/* Header Banner */}
      <div className="flex items-center gap-4">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 shadow-[0_0_25px_rgba(16,185,129,0.2)]">
          <CheckCircle size={32} weight="fill" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Download Complete
            </span>
            <Sparkle size={15} weight="fill" className="text-amber-400" />
          </div>
          <h3 className="font-display font-black text-2xl text-[var(--fg)] mt-0.5">
            File Ready On Local Machine
          </h3>
        </div>
      </div>

      {/* File Card Preview */}
      <div className="flex flex-col sm:flex-row items-center gap-5 rounded-3xl bg-[var(--surface-sunk)] p-5 border border-[var(--line-strong)] shadow-md">
        {thumbnail ? (
          <img
            src={thumbnail}
            alt={title}
            className="h-24 w-40 object-cover rounded-2xl border border-[var(--line)] shrink-0 shadow-lg"
          />
        ) : (
          <div className="flex h-24 w-40 items-center justify-center rounded-2xl bg-[var(--surface)] text-[var(--muted)] border border-[var(--line)] shrink-0">
            {kind === "audio" ? <FileAudio size={40} /> : <FileVideo size={40} />}
          </div>
        )}

        <div className="min-w-0 flex-1 w-full space-y-1.5">
          <h4 className="font-display font-bold text-base sm:text-lg text-[var(--fg)] line-clamp-2">
            {title}
          </h4>
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-[var(--fg-secondary)]">
            {fileSize ? (
              <span className="rounded-lg bg-[var(--line-strong)] px-2 py-0.5 font-bold text-white">
                {formatBytes(fileSize)}
              </span>
            ) : null}
            {filePath && (
              <span className="truncate max-w-[320px] text-[var(--muted)]" title={filePath}>
                {filePath}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Action Triggers */}
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="button"
          onClick={handleOpenFolder}
          className="flex items-center gap-2 rounded-2xl px-6 py-3 font-display font-bold text-sm btn-neon cursor-pointer"
        >
          <FolderOpen size={18} weight="bold" />
          <span>Show in Folder</span>
        </button>

        {onPlay && (
          <button
            type="button"
            onClick={onPlay}
            className="flex items-center gap-2 rounded-2xl bg-[var(--surface-sunk)] px-5 py-3 font-display font-bold text-sm text-[var(--fg)] hover:border-[var(--accent)] hover:bg-[var(--surface-raised)] border border-[var(--line)] transition-all cursor-pointer shadow-sm"
          >
            <PlayCircle size={18} weight="fill" className="text-[var(--accent)]" />
            <span>Play in App</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleOpenFile}
          className="flex items-center gap-2 rounded-2xl bg-[var(--surface-sunk)] px-5 py-3 font-display font-bold text-sm text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:border-[var(--line-strong)] border border-[var(--line)] transition-all cursor-pointer"
        >
          <PlayCircle size={18} />
          <span>Default Player</span>
        </button>

        <button
          type="button"
          onClick={handleCopyPath}
          title="Copy exact file path"
          className="flex items-center gap-2 rounded-2xl bg-[var(--surface-sunk)] px-4 py-3 font-display font-bold text-sm text-[var(--muted)] hover:text-[var(--fg)] border border-[var(--line)] transition-all cursor-pointer"
        >
          <Copy size={16} />
          <span>Copy Path</span>
        </button>

        <div className="flex-1" />

        <button
          type="button"
          onClick={onReset}
          className="flex items-center gap-2 rounded-2xl bg-[var(--line-strong)] px-5 py-3 font-display font-bold text-xs text-[var(--fg)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] transition-all cursor-pointer"
        >
          <ArrowCounterClockwise size={16} />
          <span>Download Another</span>
        </button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Error Panel */

export function ErrorPanel({
  message,
  onRetry,
  onReset,
}: {
  message: string;
  onRetry: () => void;
  onReset: () => void;
}) {
  return (
    <div className="p-8 sm:p-10 space-y-6 select-none">
      <div className="flex items-start gap-5">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/30 shadow-[0_0_25px_rgba(244,63,94,0.2)]">
          <WarningOctagon size={32} weight="fill" />
        </div>
        <div className="space-y-1 min-w-0 flex-1">
          <span className="text-xs font-bold uppercase tracking-wider text-rose-400">Engine Alert</span>
          <h3 className="font-display font-black text-2xl text-[var(--fg)]">Download Failed</h3>
          <p className="mt-2 text-sm text-[var(--muted)] leading-relaxed font-sans">{message}</p>
        </div>
      </div>

      <div className="flex items-center gap-3 pt-2">
        <button
          type="button"
          onClick={onRetry}
          className="flex items-center gap-2 rounded-2xl px-6 py-3 font-display font-bold text-sm btn-neon cursor-pointer"
        >
          <ArrowCounterClockwise size={18} weight="bold" />
          <span>Retry Download</span>
        </button>
        <button
          type="button"
          onClick={onReset}
          className="flex items-center gap-2 rounded-2xl bg-[var(--surface-sunk)] px-5 py-3 font-display font-bold text-sm text-[var(--muted)] hover:text-[var(--fg)] border border-[var(--line)] cursor-pointer"
        >
          <span>Try Another URL</span>
        </button>
      </div>
    </div>
  );
}
