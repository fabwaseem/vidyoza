"use client";

import { DownloadSimple, Eye, FilmStrip, ThumbsUp, User, Waveform } from "@phosphor-icons/react";
import type {
  AudioQuality,
  MediaInfo,
  MediaKind,
  VideoQuality,
} from "@vidyoza/shared";
import { motion } from "motion/react";
import Image from "next/image";
import { useId } from "react";
import {
  INDICATOR_TRANSITION,
  OptionChips,
  type ChipOption,
} from "@/components/downloader/OptionChips";
import { TiltCard } from "@/components/downloader/TiltCard";
import { PlatformIcon } from "@/components/ui/PlatformIcon";
import { cn, formatCount, formatDuration } from "@/lib/utils";

/* Chip copy: a short headline plus the technical detail underneath. */
const VIDEO_CHIP: Record<string, { label: string; hint: string }> = {
  highest: { label: "Best", hint: "auto max" },
  "2160p": { label: "4K", hint: "2160p" },
  "1440p": { label: "2K", hint: "1440p" },
  "1080p": { label: "Full HD", hint: "1080p" },
  "720p": { label: "HD", hint: "720p" },
  "480p": { label: "SD", hint: "480p" },
  "360p": { label: "360p", hint: "low data" },
  "240p": { label: "240p", hint: "low data" },
  "144p": { label: "144p", hint: "tiny" },
  lowest: { label: "Smallest", hint: "min size" },
};

const AUDIO_CHIP: Record<AudioQuality, { label: string; hint: string }> = {
  best: { label: "Best", hint: "320 kbps" },
  high: { label: "High", hint: "256 kbps" },
  medium: { label: "Medium", hint: "192 kbps" },
  low: { label: "Low", hint: "128 kbps" },
};

function videoChips(qualities: VideoQuality[]): ChipOption[] {
  return qualities.map((q) => ({ value: q, ...(VIDEO_CHIP[q] ?? { label: q, hint: "" }) }));
}

function audioChips(qualities: AudioQuality[]): ChipOption[] {
  return qualities.map((q) => ({ value: q, ...AUDIO_CHIP[q] }));
}

function formatChips(formats: readonly string[]): ChipOption[] {
  return formats.map((f) => ({ value: f, label: f.toUpperCase() }));
}

export interface MediaStageProps {
  info: MediaInfo;
  kind: MediaKind;
  onKindChange: (kind: MediaKind) => void;
  videoQuality: string;
  onVideoQuality: (value: string) => void;
  videoFormat: string;
  onVideoFormat: (value: string) => void;
  audioQuality: string;
  onAudioQuality: (value: string) => void;
  audioFormat: string;
  onAudioFormat: (value: string) => void;
  onStart: () => void;
  onReset: () => void;
  /** Options collapse once a job is running — the card becomes a header. */
  compact: boolean;
}

const reveal = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] as const } },
};

export function MediaStage({
  info,
  kind,
  onKindChange,
  videoQuality,
  onVideoQuality,
  videoFormat,
  onVideoFormat,
  audioQuality,
  onAudioQuality,
  audioFormat,
  onAudioFormat,
  onStart,
  onReset,
  compact,
}: MediaStageProps) {
  const isVideo = kind === "video";
  const quality = isVideo ? videoQuality : audioQuality;
  const format = isVideo ? videoFormat : audioFormat;
  const qualityLabel = isVideo
    ? (VIDEO_CHIP[quality]?.label ?? quality)
    : AUDIO_CHIP[quality as AudioQuality]?.label;

  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } } }}
      className={cn("p-5 sm:p-7", compact && "sm:p-6")}
    >
      <div
        className={cn(
          "grid gap-5 sm:gap-7",
          compact
            ? "grid-cols-[minmax(0,7rem)_minmax(0,1fr)] items-center sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)]"
            : "sm:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]",
        )}
      >
        {/* Poster — the piece that carries the depth. */}
        <motion.div variants={reveal}>
          <TiltCard max={compact ? 5 : 10} glareRadius="rounded-2xl">
            <div
              className="relative aspect-video overflow-hidden rounded-2xl bg-fg/[0.06] shadow-[var(--shadow-lg)]"
              style={{ transform: "translateZ(0)" }}
            >
              {info.thumbnail ? (
                <Image
                  src={info.thumbnail}
                  alt={info.title}
                  fill
                  unoptimized
                  priority
                  className="object-cover"
                  sizes="(max-width: 640px) 100vw, 320px"
                />
              ) : (
                <span className="grid h-full place-items-center text-muted">
                  <FilmStrip size={28} />
                </span>
              )}

              {/* Legibility floor for the floating chips. */}
              <span className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />

              <span
                className="absolute left-3 top-3 grid size-8 place-items-center rounded-full bg-ink/70 text-ink-fg backdrop-blur-sm"
                style={{ transform: "translateZ(45px)" }}
              >
                <PlatformIcon platform={info.platform} className="size-4" />
              </span>

              {info.durationSeconds != null && (
                <span
                  className="tabular absolute bottom-3 right-3 rounded-lg bg-ink/80 px-2 py-1 font-mono text-xs text-ink-fg backdrop-blur-sm"
                  style={{ transform: "translateZ(45px)" }}
                >
                  {formatDuration(info.durationSeconds)}
                </span>
              )}
            </div>
          </TiltCard>
        </motion.div>

        {/* Identity */}
        <div className="flex min-w-0 flex-col justify-center">
          <motion.h3
            variants={reveal}
            className={cn(
              "display text-fg",
              compact
                ? "line-clamp-2 text-[17px] sm:text-xl"
                : "line-clamp-3 text-[22px] leading-[1.15] sm:text-[28px]",
            )}
          >
            {info.title}
          </motion.h3>

          <motion.div
            variants={reveal}
            className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-2 text-[13px] text-muted"
          >
            {info.uploader && (
              <span className="flex items-center gap-1.5 rounded-full bg-fg/[0.05] px-2.5 py-1">
                <User size={13} weight="bold" />
                <span className="max-w-[14rem] truncate">{info.uploader}</span>
              </span>
            )}
            {info.viewCount != null && (
              <span className="flex items-center gap-1.5 rounded-full bg-fg/[0.05] px-2.5 py-1">
                <Eye size={13} weight="bold" />
                {formatCount(info.viewCount)}
              </span>
            )}
            {info.likeCount != null && (
              <span className="flex items-center gap-1.5 rounded-full bg-fg/[0.05] px-2.5 py-1">
                <ThumbsUp size={13} weight="bold" />
                {formatCount(info.likeCount)}
              </span>
            )}
          </motion.div>

          {/* Live summary of the file this will produce. */}
          {compact && (
            <motion.p
              variants={reveal}
              className="tabular mt-3 font-mono text-[11px] uppercase tracking-wide text-muted"
            >
              {format.toUpperCase()} · {qualityLabel}
            </motion.p>
          )}
        </div>
      </div>

      {/* Choices — hidden once the job starts. */}
      {!compact && (
        <motion.div variants={reveal} className="mt-7 border-t border-line pt-6">
          <div className="flex flex-wrap items-center gap-4">
            <KindToggle value={kind} onChange={onKindChange} />
            <p className="tabular font-mono text-[11px] uppercase tracking-wide text-muted">
              you get: {format.toUpperCase()} · {qualityLabel}
            </p>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-8">
            <OptionChips
              legend="Quality"
              value={quality}
              onChange={isVideo ? onVideoQuality : onAudioQuality}
              options={
                isVideo
                  ? videoChips(info.qualities.video)
                  : audioChips(info.qualities.audio)
              }
            />
            <OptionChips
              legend="Format"
              value={format}
              onChange={isVideo ? onVideoFormat : onAudioFormat}
              options={formatChips(isVideo ? info.formats.video : info.formats.audio)}
            />
          </div>

          <div className="mt-8 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center">
            <button
              onClick={onReset}
              className={cn(
                "flex h-14 shrink-0 items-center justify-center rounded-full border border-line-strong px-8 sm:h-16",
                "text-[15px] font-medium text-muted",
                "transition-[transform,border-color,color,box-shadow] duration-300 ease-[var(--ease-out-quint)]",
                "hover:-translate-y-0.5 hover:border-fg/40 hover:text-fg hover:shadow-[var(--shadow-sm)]",
                "active:translate-y-0 active:scale-[0.99]",
              )}
            >
              Start over
            </button>
            <PrimaryAction onClick={onStart}>
              {isVideo ? "Download video" : "Download audio"}
            </PrimaryAction>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}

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

/** Video vs audio, sized to be the first thing the eye lands on. */
function KindToggle({
  value,
  onChange,
}: {
  value: MediaKind;
  onChange: (kind: MediaKind) => void;
}) {
  /*
    useId, not a fixed string: this toggle unmounts whenever the card goes
    compact and remounts when it comes back. With a constant layoutId, Motion
    matches the new indicator to the stale one and flies it across the page.
  */
  const layoutId = useId();
  const options: Array<{ value: MediaKind; label: string; icon: React.ReactNode }> = [
    { value: "video", label: "Video", icon: <FilmStrip size={16} weight="bold" /> },
    { value: "audio", label: "Audio", icon: <Waveform size={16} weight="bold" /> },
  ];

  return (
    <div className="inline-flex overflow-hidden rounded-full bg-surface-sunk p-1">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={cn(
              "relative flex h-11 items-center gap-2 rounded-full px-5 text-[15px] font-medium",
              "transition-colors duration-300 ease-[var(--ease-out-quint)]",
              active ? "text-bg" : "text-muted hover:text-fg",
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={INDICATOR_TRANSITION}
                className="absolute inset-0 rounded-full bg-fg shadow-[var(--shadow-sm)]"
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              {option.icon}
              {option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
