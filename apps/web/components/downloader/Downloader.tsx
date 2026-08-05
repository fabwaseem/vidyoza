"use client";

import type {
  DownloadJob,
  JobEvent,
  MediaInfo,
  MediaKind,
  Platform,
} from "@vidyoza/shared";
import {
  AUDIO_QUALITY_LABELS,
  VIDEO_QUALITY_LABELS,
} from "@vidyoza/shared";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileAudio,
  FileVideo,
  Music,
  RotateCcw,
  ThumbsUp,
  User,
  Video,
  XCircle,
} from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { UrlForm } from "@/components/downloader/UrlForm";
import { Button } from "@/components/ui/Button";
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
  restrictTo?: Platform;
  className?: string;
};

export function Downloader({ restrictTo, className }: DownloaderProps) {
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

  const handleEvent = useCallback((event: JobEvent) => {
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
      toast.success("Your file is ready!");
    } else if (event.type === "error") {
      if (event.code === "CANCELLED") {
        reset();
        return;
      }
      setError(event.message);
      setPhase("failed");
    }
  }, [reset]);

  const handleStart = useCallback(async () => {
    if (!info) return;
    setPhase("working");
    setError(null);
    setProgress({ percentage: 0, speed: 0, eta: 0, downloadedBytes: 0, totalBytes: 0, status: "QUEUED" });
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
      <UrlForm
        onSubmit={handleFetchInfo}
        loading={phase === "fetching"}
        restrictTo={restrictTo}
      />

      <AnimatePresence mode="wait">
        {info && phase !== "idle" && phase !== "fetching" && (
          <motion.div
            key={info.id}
            initial={{ opacity: 0, y: 32, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.98 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="card-glow glass mt-8 overflow-hidden rounded-3xl"
          >
            {/* Media header */}
            <div className="flex flex-col gap-5 p-5 sm:flex-row sm:p-6">
              {info.thumbnail && (
                <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-2xl sm:w-64">
                  <Image
                    src={info.thumbnail}
                    alt={info.title}
                    fill
                    unoptimized
                    className="object-cover"
                    sizes="(max-width: 640px) 100vw, 256px"
                  />
                  {info.durationSeconds != null && (
                    <span className="absolute bottom-2 right-2 rounded-md bg-black/70 px-2 py-0.5 text-xs font-medium text-white backdrop-blur">
                      {formatDuration(info.durationSeconds)}
                    </span>
                  )}
                </div>
              )}

              <div className="min-w-0 flex-1 space-y-3">
                <h3 className="heading line-clamp-2 text-lg font-bold leading-snug">
                  {info.title}
                </h3>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
                  {info.uploader && (
                    <span className="flex items-center gap-1.5">
                      <User className="size-3.5" />
                      {info.uploader}
                    </span>
                  )}
                  {info.viewCount != null && (
                    <span className="flex items-center gap-1.5">
                      <Eye className="size-3.5" />
                      {formatCount(info.viewCount)} views
                    </span>
                  )}
                  {info.likeCount != null && (
                    <span className="flex items-center gap-1.5">
                      <ThumbsUp className="size-3.5" />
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
                        { value: "video", label: "Video", icon: <Video className="size-4" /> },
                        { value: "audio", label: "Audio", icon: <Music className="size-4" /> },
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
                      <Button size="lg" onClick={handleStart} className="flex-1 sm:flex-none">
                        {kind === "video" ? (
                          <FileVideo className="size-4.5" />
                        ) : (
                          <FileAudio className="size-4.5" />
                        )}
                        Download {kind}
                      </Button>
                      <Button variant="ghost" onClick={reset}>
                        <RotateCcw className="size-4" />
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
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="border-t border-border"
                >
                  <div className="p-5 sm:p-6">
                    {phase === "working" && progress && (
                      <ProgressPanel progress={progress} onCancel={handleCancel} />
                    )}

                    {phase === "done" && job && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="flex flex-col items-center gap-4 py-2 text-center sm:flex-row sm:justify-between sm:text-left"
                      >
                        <div className="flex items-center gap-3">
                          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-success/15 text-success">
                            <CheckCircle2 className="size-5.5" />
                          </span>
                          <div>
                            <p className="font-semibold">Ready to save</p>
                            <p className="text-sm text-muted-foreground">
                              {job.filename} · {formatBytes(job.fileSizeBytes)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          {fileUrl(job) && (
                            <a href={fileUrl(job)!} download={job.filename ?? undefined}>
                              <Button size="lg">
                                <Download className="size-4.5" />
                                Save file
                              </Button>
                            </a>
                          )}
                          <Button variant="secondary" onClick={reset}>
                            New download
                          </Button>
                        </div>
                      </motion.div>
                    )}

                    {phase === "failed" && (
                      <div className="flex flex-col items-center gap-4 py-2 text-center sm:flex-row sm:justify-between sm:text-left">
                        <div className="flex items-center gap-3">
                          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-destructive/15 text-destructive">
                            <XCircle className="size-5.5" />
                          </span>
                          <div>
                            <p className="font-semibold">Download failed</p>
                            <p className="max-w-md text-sm text-muted-foreground">{error}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Button onClick={handleStart}>
                            <RotateCcw className="size-4" />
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
  QUEUED: "Waiting in queue…",
  FETCHING_INFO: "Analyzing media…",
  DOWNLOADING: "Downloading…",
  CONVERTING: "Converting…",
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
        <p className="flex items-center gap-2 text-sm font-medium">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60" />
            <span className="relative inline-flex size-2.5 rounded-full bg-accent" />
          </span>
          {STATUS_LABELS[progress.status] ?? "Working…"}
        </p>
        <p className="text-sm font-semibold tabular-nums">{pct.toFixed(1)}%</p>
      </div>

      <div className="relative h-2.5 overflow-hidden rounded-full bg-[oklch(1_0_0/8%)]">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-primary-strong via-primary to-accent"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        />
        <div
          className="animate-shimmer absolute inset-0 opacity-40"
          style={{
            background:
              "linear-gradient(90deg, transparent, oklch(1 0 0 / 25%), transparent)",
            backgroundSize: "200% 100%",
          }}
        />
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="tabular-nums">
          {formatBytes(progress.downloadedBytes)}
          {progress.totalBytes > 0 && ` / ${formatBytes(progress.totalBytes)}`}
          {progress.speed > 0 && ` · ${formatSpeed(progress.speed)}`}
        </span>
        <span className="flex items-center gap-3">
          {progress.eta > 0 && (
            <span className="flex items-center gap-1 tabular-nums">
              <Clock className="size-3.5" />
              {formatDuration(progress.eta)} left
            </span>
          )}
          <button
            onClick={onCancel}
            className="font-medium text-destructive/90 transition-colors hover:text-destructive"
          >
            Cancel
          </button>
        </span>
      </div>
    </div>
  );
}
