"use client";

import type { DownloadJob, JobEvent, MediaInfo, MediaKind } from "@vidyoza/shared";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { MediaStage } from "@/components/downloader/MediaStage";
import {
  ErrorPanel,
  GatePanel,
  ProgressPanel,
  ResultPanel,
  type ProgressState,
} from "@/components/downloader/OutcomePanels";
import { ProbeStage } from "@/components/downloader/ProbeStage";
import { UrlForm } from "@/components/downloader/UrlForm";
import {
  ApiRequestError,
  cancelJob,
  createDownload,
  fetchMediaInfo,
  fileUrl,
  subscribeJobEvents,
} from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { addToHistory } from "@/lib/history";
import {
  savePendingDownload,
  takePendingDownload,
  type PendingDownload,
} from "@/lib/pending-download";
import { cn } from "@/lib/utils";

type Phase = "idle" | "fetching" | "ready" | "working" | "done" | "failed" | "gated";

interface Selections {
  kind: MediaKind;
  videoQuality: string;
  videoFormat: string;
  audioQuality: string;
  audioFormat: string;
}

/** Where sign-in should return to, with the paste box in view. */
const RETURN_TO = "/#paste";

type DownloaderProps = {
  className?: string;
};

export function Downloader({ className }: DownloaderProps) {
  const router = useRouter();
  const { data: session } = useSession();

  const [phase, setPhase] = useState<Phase>("idle");
  const [info, setInfo] = useState<MediaInfo | null>(null);
  const [job, setJob] = useState<DownloadJob | null>(null);
  const [progress, setProgress] = useState<ProgressState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [presetUrl, setPresetUrl] = useState<string | undefined>();

  const [kind, setKind] = useState<MediaKind>("video");
  const [videoQuality, setVideoQuality] = useState("highest");
  const [videoFormat, setVideoFormat] = useState("mp4");
  const [audioQuality, setAudioQuality] = useState("best");
  const [audioFormat, setAudioFormat] = useState("mp3");

  const unsubscribe = useRef<(() => void) | null>(null);
  const resumedOnce = useRef(false);

  useEffect(() => () => unsubscribe.current?.(), []);

  const reset = useCallback(() => {
    unsubscribe.current?.();
    unsubscribe.current = null;
    setPhase("idle");
    setInfo(null);
    setJob(null);
    setProgress(null);
    setError(null);
    setPresetUrl(undefined);
  }, []);

  const loadInfo = useCallback(async (url: string): Promise<MediaInfo | null> => {
    setPhase("fetching");
    setError(null);
    try {
      const media = await fetchMediaInfo(url);
      setInfo(media);
      setVideoQuality(media.qualities.video[0] ?? "highest");
      setPhase("ready");
      return media;
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Failed to read that link.";
      toast.error(message);
      setPhase("idle");
      return null;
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

  /** Starts a job for `media` with explicit selections — no state races. */
  const startDownload = useCallback(
    async (media: MediaInfo, sel: Selections) => {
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
          url: media.url,
          kind: sel.kind,
          quality: (sel.kind === "video" ? sel.videoQuality : sel.audioQuality) as never,
          format: (sel.kind === "video" ? sel.videoFormat : sel.audioFormat) as never,
          embedThumbnail: sel.kind === "audio" ? true : undefined,
        });
        setJob(created);
        unsubscribe.current = subscribeJobEvents(created.id, handleEvent, (message) => {
          setError(message);
          setPhase("failed");
        });
      } catch (err) {
        const message =
          err instanceof ApiRequestError ? err.message : "Failed to start the download.";

        if (err instanceof ApiRequestError && err.requiresAuth) {
          // Park the exact request so it resumes itself after sign-in.
          savePendingDownload({ url: media.url, ...sel });
          setPhase("gated");
          return;
        }

        toast.error(message);
        setError(message);
        setPhase("failed");
      }
    },
    [handleEvent],
  );

  const currentSelections = useCallback(
    (): Selections => ({ kind, videoQuality, videoFormat, audioQuality, audioFormat }),
    [kind, videoQuality, videoFormat, audioQuality, audioFormat],
  );

  const handleStart = useCallback(() => {
    if (!info) return;
    void startDownload(info, currentSelections());
  }, [info, startDownload, currentSelections]);

  /* Signed in with a parked download? Pick it up exactly where it stopped. */
  useEffect(() => {
    if (!session || resumedOnce.current) return;
    const pending: PendingDownload | null = takePendingDownload();
    if (!pending) return;
    resumedOnce.current = true;

    setKind(pending.kind);
    setVideoQuality(pending.videoQuality);
    setVideoFormat(pending.videoFormat);
    setAudioQuality(pending.audioQuality);
    setAudioFormat(pending.audioFormat);
    setPresetUrl(pending.url);
    toast.success("Signed in. Picking up your download.");

    const sel: Selections = {
      kind: pending.kind,
      videoQuality: pending.videoQuality,
      videoFormat: pending.videoFormat,
      audioQuality: pending.audioQuality,
      audioFormat: pending.audioFormat,
    };
    void (async () => {
      const media = await loadInfo(pending.url);
      if (media) await startDownload(media, sel);
    })();
  }, [session, loadInfo, startDownload]);

  const handleCancel = useCallback(async () => {
    if (!job) return;
    try {
      await cancelJob(job.id);
    } catch {
      // the job may have finished in the meantime
    }
    reset();
  }, [job, reset]);

  /** Hands off to the login page; the parked download resumes on return. */
  const goSignIn = useCallback(() => {
    if (info) savePendingDownload({ url: info.url, ...currentSelections() });
    router.push(`/login?next=${encodeURIComponent(RETURN_TO)}&reason=duration`);
  }, [info, currentSelections, router]);

  const showCard = info !== null && phase !== "idle" && phase !== "fetching";
  const running = phase === "working" || phase === "done" || phase === "gated";

  return (
    <div className={cn("w-full", className)}>
      <UrlForm
        onSubmit={(url) => void loadInfo(url)}
        loading={phase === "fetching"}
        presetUrl={presetUrl}
      />

      {phase === "fetching" && <ProbeStage />}

      <AnimatePresence>
        {showCard && info && (
          <motion.div
            key={info.id}
            initial={{ opacity: 0, y: 28, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.99 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="glass mt-4 overflow-hidden rounded-[28px] sm:rounded-[32px]"
          >
            <MediaStage
              info={info}
              kind={kind}
              onKindChange={setKind}
              videoQuality={videoQuality}
              onVideoQuality={setVideoQuality}
              videoFormat={videoFormat}
              onVideoFormat={setVideoFormat}
              audioQuality={audioQuality}
              onAudioQuality={setAudioQuality}
              audioFormat={audioFormat}
              onAudioFormat={setAudioFormat}
              onStart={handleStart}
              onReset={reset}
              compact={running || phase === "failed"}
            />

            {/*
              Deliberately no AnimatePresence here: an exit animation would
              have to finish before the next panel could mount, so a throttled
              or backgrounded tab could wedge the UI mid-transition. Keying by
              phase swaps panels instantly and animates the new one in.
            */}
            {phase !== "ready" && (
              <motion.div
                key={phase}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="border-t border-line"
              >
                {phase === "working" && progress && (
                  <ProgressPanel progress={progress} onCancel={handleCancel} />
                )}
                {phase === "done" && job && (
                  <ResultPanel
                    fileUrl={fileUrl(job)}
                    filename={job.filename}
                    fileSizeBytes={job.fileSizeBytes}
                    onReset={reset}
                  />
                )}
                {phase === "gated" && (
                  <GatePanel onSignIn={goSignIn} onBack={() => setPhase("ready")} />
                )}
                {phase === "failed" && (
                  <ErrorPanel
                    message={error}
                    onRetry={handleStart}
                    onEdit={() => setPhase("ready")}
                  />
                )}
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
