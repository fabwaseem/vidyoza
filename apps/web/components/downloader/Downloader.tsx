"use client";

import {
  ArrowCounterClockwise,
  CheckCircle,
  Clock,
  DownloadSimple,
  Eye,
  FilmStrip,
  ThumbsUp,
  User,
  Waveform,
  XCircle,
} from "@phosphor-icons/react";
import type { DownloadJob, JobEvent, MediaInfo, MediaKind } from "@vidyoza/shared";
import { AUDIO_QUALITY_LABELS, VIDEO_QUALITY_LABELS } from "@vidyoza/shared";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { UrlForm } from "@/components/downloader/UrlForm";
import { Button } from "@/components/ui/Button";
import { RollAnchor, RollButton } from "@/components/ui/RollButton";
import { Segmented } from "@/components/ui/Segmented";
import { Select } from "@/components/ui/Select";
import {
  ApiRequestError,
  cancelJob,
  createDownload,
  fetchMediaInfo,
  fileUrl,
  subscribeJobEvents,
} from "@/lib/api";
import { addToHistory } from "@/lib/history";
import { cn, formatBytes, formatCount, formatDuration, formatSpeed } from "@/lib/utils";

type Phase = "idle" | "fetching" | "ready" | "working" | "done" | "failed";

interface ProgressState {
  percentage: number;
  speed: number;
  eta: number;
  downloadedBytes: number;
  totalBytes: number;
  status: string;
}

type DownloaderProps = {
  className?: string;
};

export function Downloader({ className }: DownloaderProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [info, setInfo] = useState<MediaInfo | null>(null);
  const [job, setJob] = useState<DownloadJob | null>(null);
  const [progress, setProgress] = useState<ProgressState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [kind, setKind] = useState<MediaKind>("video");
  const [videoQuality, setVideoQuality] = useState("highest");
  const [videoFormat, setVideoFormat] = useState("mp4");
  const [audioQuality, setAudioQuality] = useState("best");
  const [audioFormat, setAudioFormat] = useState("mp3");

  const unsubscribe = useRef<(() => void) | null>(null);

  useEffect(() => () => unsubscribe.current?.(), []);

  const reset = useCallback(() => {
    unsubscribe.current?.();
    unsubscribe.current = null;
    setPhase("idle");
    setInfo(null);
    setJob(null);
    setProgress(null);
    setError(null);
  }, []);

  const handleFetchInfo = useCallback(async (url: string) => {
    setPhase("fetching");
    setError(null);
    try {
      const media = await fetchMediaInfo(url);
      setInfo(media);
      setVideoQuality(media.qualities.video[0] ?? "highest");
      setPhase("ready");
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Failed to fetch media info.";
      toast.error(message);
      setPhase("idle");
    }
  }, []);

  const handleEvent = useCallback(
    (event: JobEvent) => {
      if (event.type === "progress") {
        setProgress({
          percentage: event.percentage,
          speed: event.speed,
          eta: event.eta,
          downloadedBytes: event.downloadedBytes,
          totalBytes: event.totalBytes,
          status: event.status,
        });
      } else if (event.type === "status") {
        setProgress((p) => ({
          percentage: p?.percentage ?? 0,
          speed: 0,
          eta: 0,
          downloadedBytes: p?.downloadedBytes ?? 0,
          totalBytes: p?.totalBytes ?? 0,
          status: event.status,
        }));
      } else if (event.type === "complete") {
        setJob(event.job);
        setPhase("done");
        addToHistory(event.job);
        toast.success("Your file is ready");
      } else if (event.type === "error") {
        if (event.code === "CANCELLED") {
          reset();
          return;
        }
        setError(event.message);
        setPhase("failed");
      }
    },
    [reset],
  );

  const handleStart = useCallback(async () => {
    if (!info) return;
    setPhase("working");
    setError(null);
    setProgress({
      percentage: 0,
      speed: 0,
      eta: 0,
      downloadedBytes: 0,
      totalBytes: 0,
      status: "QUEUED",
    });
    try {
      const created = await createDownload({
        url: info.url,
        kind,
        quality: (kind === "video" ? videoQuality : audioQuality) as never,
        format: (kind === "video" ? videoFormat : audioFormat) as never,
        embedThumbnail: kind === "audio" ? true : undefined,
      });
      setJob(created);
      unsubscribe.current = subscribeJobEvents(created.id, handleEvent, (message) => {
        setError(message);
        setPhase("failed");
      });
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Failed to start the download.";
      setError(message);
      setPhase("failed");
      toast.error(message);
    }
  }, [info, kind, videoQuality, videoFormat, audioQuality, audioFormat, handleEvent]);

  const handleCancel = useCallback(async () => {
    if (!job) return;
    try {
      await cancelJob(job.id);
    } catch {
      // job may have finished in the meantime
    }
    reset();
  }, [job, reset]);

  return (
    <div className={cn("w-full", className)}>
      <UrlForm onSubmit={handleFetchInfo} loading={phase === "fetching"} />

      {/* Skeleton while fetching */}
      <AnimatePresence>
        {phase === "fetching" && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="glass mt-4 overflow-hidden rounded-3xl p-5"
          >
            <div className="flex gap-5">
              <div className="hidden aspect-video w-56 shrink-0 animate-pulse rounded-2xl bg-fg/[0.06] sm:block" />
              <div className="flex-1 space-y-3 py-1">
                <div className="h-5 w-3/4 animate-pulse rounded bg-fg/[0.06]" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-fg/[0.05]" />
                <div className="h-9 w-2/3 animate-pulse rounded-full bg-fg/[0.05]" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {info && phase !== "idle" && phase !== "fetching" && (
          <motion.div
            key={info.id}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="glass mt-4 overflow-hidden rounded-3xl"
          >
            {/* Media header */}
            <div className="flex flex-col gap-5 p-5 sm:flex-row">
              {info.thumbnail && (
                <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-2xl sm:w-56">
                  <Image
                    src={info.thumbnail}
                    alt={info.title}
                    fill
                    unoptimized
                    className="object-cover"
                    sizes="(max-width: 640px) 100vw, 224px"
                  />
                  {info.durationSeconds != null && (
                    <span className="tabular absolute bottom-2 right-2 rounded-md bg-ink/80 px-1.5 py-0.5 font-mono text-xs text-ink-fg">
                      {formatDuration(info.durationSeconds)}
                    </span>
                  )}
                </div>
              )}

              <div className="min-w-0 flex-1 space-y-3">
                <h3 className="display line-clamp-2 text-lg leading-snug text-fg">
                  {info.title}
                </h3>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted">
                  {info.uploader && (
                    <span className="flex items-center gap-1.5">
                      <User size={14} />
                      {info.uploader}
                    </span>
                  )}
                  {info.viewCount != null && (
                    <span className="flex items-center gap-1.5">
                      <Eye size={14} />
                      {formatCount(info.viewCount)} views
                    </span>
                  )}
                  {info.likeCount != null && (
                    <span className="flex items-center gap-1.5">
                      <ThumbsUp size={14} />
                      {formatCount(info.likeCount)}
                    </span>
                  )}
                </div>

                {phase === "ready" && (
                  <div className="space-y-4 pt-1">
                    <Segmented<MediaKind>
                      value={kind}
                      onChange={setKind}
                      options={[
                        {
                          value: "video",
                          label: "Video",
                          icon: <FilmStrip size={15} weight="bold" />,
                        },
                        {
                          value: "audio",
                          label: "Audio",
                          icon: <Waveform size={15} weight="bold" />,
                        },
                      ]}
                    />
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {kind === "video" ? (
                        <>
                          <Select
                            label="Quality"
                            value={videoQuality}
                            onChange={setVideoQuality}
                            options={info.qualities.video.map((q) => ({
                              value: q,
                              label: VIDEO_QUALITY_LABELS[q] ?? q,
                            }))}
                          />
                          <Select
                            label="Format"
                            value={videoFormat}
                            onChange={setVideoFormat}
                            options={info.formats.video.map((f) => ({
                              value: f,
                              label: f.toUpperCase(),
                            }))}
                          />
                        </>
                      ) : (
                        <>
                          <Select
                            label="Quality"
                            value={audioQuality}
                            onChange={setAudioQuality}
                            options={info.qualities.audio.map((q) => ({
                              value: q,
                              label: AUDIO_QUALITY_LABELS[q] ?? q,
                            }))}
                          />
                          <Select
                            label="Format"
                            value={audioFormat}
                            onChange={setAudioFormat}
                            options={info.formats.audio.map((f) => ({
                              value: f,
                              label: f.toUpperCase(),
                            }))}
                          />
                        </>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <RollButton
                        onClick={handleStart}
                        icon={
                          <DownloadSimple size={15} weight="bold" className="text-accent" />
                        }
                      >
                        {kind === "video" ? "Download video" : "Download audio"}
                      </RollButton>
                      <Button variant="ghost" onClick={reset}>
                        Start over
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Progress / result */}
            <AnimatePresence>
              {(phase === "working" || phase === "done" || phase === "failed") && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="border-t border-line"
                >
                  <div className="p-5">
                    {phase === "working" && progress && (
                      <ProgressPanel progress={progress} onCancel={handleCancel} />
                    )}

                    {phase === "done" && job && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="flex flex-col items-center gap-4 py-1 text-center sm:flex-row sm:justify-between sm:text-left"
                      >
                        <div className="flex items-center gap-3">
                          <CheckCircle size={30} weight="fill" className="shrink-0 text-success" />
                          <div>
                            <p className="font-medium text-fg">Ready to save</p>
                            <p className="mt-0.5 font-mono text-[13px] text-muted">
                              {formatBytes(job.fileSizeBytes)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          {fileUrl(job) && (
                            <RollAnchor
                              href={fileUrl(job)!}
                              download={job.filename ?? undefined}
                              icon={
                                <DownloadSimple
                                  size={15}
                                  weight="bold"
                                  className="text-accent"
                                />
                              }
                            >
                              Save file
                            </RollAnchor>
                          )}
                          <Button variant="secondary" onClick={reset}>
                            New download
                          </Button>
                        </div>
                      </motion.div>
                    )}

                    {phase === "failed" && (
                      <div className="flex flex-col items-center gap-4 py-1 text-center sm:flex-row sm:justify-between sm:text-left">
                        <div className="flex items-center gap-3">
                          <XCircle size={30} weight="fill" className="shrink-0 text-danger" />
                          <div>
                            <p className="font-medium text-fg">Download failed</p>
                            <p className="mt-0.5 max-w-md text-sm text-muted">{error}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Button onClick={handleStart}>
                            <ArrowCounterClockwise size={16} weight="bold" />
                            Retry
                          </Button>
                          <Button variant="secondary" onClick={reset}>
                            Start over
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const STATUS_LABELS: Record<string, string> = {
  QUEUED: "Waiting in queue",
  FETCHING_INFO: "Analyzing media",
  DOWNLOADING: "Downloading",
  CONVERTING: "Converting",
};

function ProgressPanel({
  progress,
  onCancel,
}: {
  progress: ProgressState;
  onCancel: () => void;
}) {
  const pct = Math.max(0, Math.min(100, progress.percentage));
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-fg">
          {STATUS_LABELS[progress.status] ?? "Working"}
        </p>
        <p className="tabular font-mono text-sm text-fg">{pct.toFixed(1)}%</p>
      </div>

      <div
        role="progressbar"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="relative h-2 overflow-hidden rounded-full bg-fg/[0.08]"
      >
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-accent"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        />
      </div>

      <div className="tabular flex items-center justify-between font-mono text-xs text-muted">
        <span>
          {formatBytes(progress.downloadedBytes)}
          {progress.totalBytes > 0 && ` / ${formatBytes(progress.totalBytes)}`}
          {progress.speed > 0 && ` at ${formatSpeed(progress.speed)}`}
        </span>
        <span className="flex items-center gap-4">
          {progress.eta > 0 && (
            <span className="flex items-center gap-1">
              <Clock size={13} />
              {formatDuration(progress.eta)} left
            </span>
          )}
          <button
            onClick={onCancel}
            className="font-sans font-medium text-danger transition-opacity hover:opacity-80"
          >
            Cancel
          </button>
        </span>
      </div>
    </div>
  );
}
