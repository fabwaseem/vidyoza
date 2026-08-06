"use client";

import { ArrowLeft, FilmStrip, Waveform, WarningOctagon } from "@phosphor-icons/react";
import type {
  AudioQuality,
  DownloadJob,
  JobEvent,
  MediaInfo,
  MediaKind,
  VideoQuality,
} from "@vidyoza/shared";
import { detectChannelTab, detectPlatform, detectUrlKind, isValidHttpUrl } from "@vidyoza/shared";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { CollectionWorkbench } from "@/components/downloader/CollectionWorkbench";
import { MediaRail } from "@/components/downloader/MediaRail";
import {
  INDICATOR_TRANSITION,
  OptionChips,
  type ChipOption,
} from "@/components/downloader/OptionChips";
import { OutputSpec } from "@/components/downloader/OutputSpec";
import { UrlForm } from "@/components/downloader/UrlForm";
import {
  ErrorPanel,
  GatePanel,
  ProgressPanel,
  ResultPanel,
  type ProgressState,
} from "@/components/downloader/OutcomePanels";
import { WorkbenchSkeleton } from "@/components/downloader/WorkbenchSkeleton";
import { PrimaryAction } from "@/components/ui/PrimaryAction";
import {
  ApiRequestError,
  cancelJob,
  createDownload,
  fetchMediaInfo,
  fileUrl,
  subscribeJobEvents,
} from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { downloadHref } from "@/lib/download-url";
import { addToHistory } from "@/lib/history";
import { autoSave } from "@/lib/save-file";
import {
  savePendingDownload,
  takePendingDownload,
  type PendingDownload,
} from "@/lib/pending-download";
import { cn } from "@/lib/utils";

type Phase = "loading" | "ready" | "working" | "done" | "failed" | "gated" | "rejected";

interface Selections {
  kind: MediaKind;
  videoQuality: string;
  videoFormat: string;
  audioQuality: string;
  audioFormat: string;
}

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

export function DownloadWorkbench() {
  const router = useRouter();
  const params = useSearchParams();
  const { data: session } = useSession();
  const sourceUrl = params.get("url") ?? "";
  const urlKind = useMemo(() => (sourceUrl ? detectUrlKind(sourceUrl) : "video"), [sourceUrl]);

  const [phase, setPhase] = useState<Phase>("loading");
  const [info, setInfo] = useState<MediaInfo | null>(null);
  const [job, setJob] = useState<DownloadJob | null>(null);
  const [progress, setProgress] = useState<ProgressState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [kind, setKind] = useState<MediaKind>("video");
  const [videoQuality, setVideoQuality] = useState("highest");
  const [videoFormat, setVideoFormat] = useState("mp4");
  const [audioQuality, setAudioQuality] = useState<string>("best");
  const [audioFormat, setAudioFormat] = useState("mp3");

  const unsubscribe = useRef<(() => void) | null>(null);
  const resumedOnce = useRef(false);
  const loadedUrl = useRef<string | null>(null);

  useEffect(() => () => unsubscribe.current?.(), []);

  const currentSelections = useCallback(
    (): Selections => ({ kind, videoQuality, videoFormat, audioQuality, audioFormat }),
    [kind, videoQuality, videoFormat, audioQuality, audioFormat],
  );

  /* ------------------------------------------------------------ loading -- */

  const loadInfo = useCallback(async (url: string): Promise<MediaInfo | null> => {
    setPhase("loading");
    setError(null);
    try {
      const media = await fetchMediaInfo(url);
      setInfo(media);
      setVideoQuality(media.qualities.video[0] ?? "highest");
      setPhase("ready");
      return media;
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "That link could not be read.");
      setPhase("failed");
      return null;
    }
  }, []);

  useEffect(() => {
    if (!sourceUrl) {
      setPhase("rejected");
      setError("No link was given.");
      return;
    }
    if (!isValidHttpUrl(sourceUrl) || !detectPlatform(sourceUrl)) {
      setPhase("rejected");
      setError("That site isn't supported. Try YouTube, TikTok, Instagram, X or Facebook.");
      return;
    }
    // Collections render their own workbench; nothing to extract here.
    if (urlKind !== "video") return;
    // A resumed download loads the media itself; don't race it.
    if (loadedUrl.current === sourceUrl) return;
    loadedUrl.current = sourceUrl;
    void loadInfo(sourceUrl);
  }, [sourceUrl, loadInfo, urlKind]);

  /* ------------------------------------------------------------- events -- */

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
      const href = fileUrl(event.job);
      if (href) autoSave(event.job.id, href, event.job.filename);
      toast.success("Saving your file");
    } else if (event.type === "error") {
      if (event.code === "CANCELLED") {
        setProgress(null);
        setPhase("ready");
        return;
      }
      setError(event.message);
      setPhase("failed");
    }
  }, []);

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
        if (err instanceof ApiRequestError && err.requiresAuth) {
          savePendingDownload({ url: media.url, ...sel });
          setPhase("gated");
          return;
        }
        const message =
          err instanceof ApiRequestError ? err.message : "The download could not start.";
        toast.error(message);
        setError(message);
        setPhase("failed");
      }
    },
    [handleEvent],
  );

  const handleStart = useCallback(() => {
    if (!info) return;
    void startDownload(info, currentSelections());
  }, [info, startDownload, currentSelections]);

  const handleCancel = useCallback(async () => {
    if (!job) return;
    try {
      await cancelJob(job.id);
    } catch {
      // it may have finished in the meantime
    }
    unsubscribe.current?.();
    unsubscribe.current = null;
    setProgress(null);
    setPhase("ready");
  }, [job]);

  /* Signed in with a parked download? Pick it up where it stopped. */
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
    toast.success("Signed in. Picking up your download.");

    void (async () => {
      loadedUrl.current = pending.url;
      const media = await loadInfo(pending.url);
      if (media) {
        await startDownload(media, {
          kind: pending.kind,
          videoQuality: pending.videoQuality,
          videoFormat: pending.videoFormat,
          audioQuality: pending.audioQuality,
          audioFormat: pending.audioFormat,
        });
      }
    })();
  }, [session, loadInfo, startDownload]);

  const goSignIn = useCallback(() => {
    if (info) savePendingDownload({ url: info.url, ...currentSelections() });
    const back = downloadHref(info?.url ?? sourceUrl);
    router.push(`/login?next=${encodeURIComponent(back)}&reason=duration`);
  }, [info, currentSelections, router, sourceUrl]);

  /* --------------------------------------------------------------- view -- */

  const isVideo = kind === "video";
  const quality = isVideo ? videoQuality : audioQuality;
  const format = isVideo ? videoFormat : audioFormat;
  const qualityLabel = useMemo(
    () =>
      isVideo
        ? (VIDEO_CHIP[quality]?.label ?? quality)
        : (AUDIO_CHIP[quality as AudioQuality]?.label ?? quality),
    [isVideo, quality],
  );

  if (phase === "rejected") {
    return <DeadEnd message={error} />;
  }

  // A playlist or channel is a different job entirely — many videos, one set
  // of options — so it gets its own workbench rather than a mode flag here.
  if (urlKind !== "video") {
    return (
      <div className="shell">
        <TopBar sourceUrl={sourceUrl} />
        <CollectionWorkbench sourceUrl={sourceUrl} initialTab={detectChannelTab(sourceUrl)} />
      </div>
    );
  }

  return (
    <div className="shell">
      <TopBar sourceUrl={sourceUrl} />

      {phase === "loading" && !info ? (
        <WorkbenchSkeleton />
      ) : info ? (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-12">
          <MediaRail info={info} />

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
            className="glass min-w-0 overflow-hidden rounded-[28px]"
          >
            {/* Panels are keyed by phase so a swap is instant — an exit
                animation could wedge the UI in a backgrounded tab. */}
            {phase === "ready" && (
              <div className="p-6 sm:p-8">
                <KindToggle value={kind} onChange={setKind} />

                <div className="mt-8 space-y-7">
                  <OptionChips
                    legend="Quality"
                    value={quality}
                    onChange={isVideo ? setVideoQuality : setAudioQuality}
                    options={
                      isVideo ? videoChips(info.qualities.video) : audioChips(info.qualities.audio)
                    }
                  />
                  <OptionChips
                    legend="Format"
                    value={format}
                    onChange={isVideo ? setVideoFormat : setAudioFormat}
                    options={formatChips(isVideo ? info.formats.video : info.formats.audio)}
                  />
                </div>

                <div className="mt-8">
                  <OutputSpec
                    container={format}
                    quality={qualityLabel}
                    durationSeconds={info.durationSeconds ?? null}
                  />
                </div>

                <div className="mt-6 flex">
                  <PrimaryAction onClick={handleStart}>
                    {isVideo ? "Download video" : "Download audio"}
                  </PrimaryAction>
                </div>
              </div>
            )}

            {phase === "working" && progress && (
              <ProgressPanel progress={progress} onCancel={handleCancel} />
            )}

            {phase === "done" && job && (
              <ResultPanel
                fileUrl={fileUrl(job)}
                filename={job.filename}
                fileSizeBytes={job.fileSizeBytes}
                onReset={() => {
                  setJob(null);
                  setProgress(null);
                  setPhase("ready");
                }}
              />
            )}

            {phase === "gated" && (
              <GatePanel onSignIn={goSignIn} onBack={() => setPhase("ready")} />
            )}

            {phase === "failed" && (
              <ErrorPanel message={error} onRetry={handleStart} onEdit={() => setPhase("ready")} />
            )}

            {phase === "loading" && (
              <div className="p-8 text-[15px] text-muted">Re-reading the media…</div>
            )}
          </motion.div>
        </div>
      ) : (
        <DeadEnd message={error} inline />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ bits -- */

/**
 * Go back, or start a different link without going back at all.
 *
 * The URL was read-only text here, which made changing it a two-step trip
 * through the home page. It is the same paste control as the hero, just sized
 * for a header — so the address bar of this page is also its input.
 */
function TopBar({ sourceUrl }: { sourceUrl: string }) {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);

  const goBack = () => {
    // A pasted or shared link has no history to return to; home is the
    // sensible floor rather than leaving the button dead.
    if (typeof window !== "undefined" && window.history.length > 1) router.back();
    else router.push("/#downloader");
  };

  return (
    <div className="mb-8 flex items-center gap-3 sm:mb-10">
      <button
        type="button"
        onClick={goBack}
        aria-label="Go back"
        className={cn(
          "grid size-11 shrink-0 place-items-center rounded-full border border-line text-muted",
          "transition-[color,border-color,transform] duration-300 ease-[var(--ease-out-quint)]",
          "hover:-translate-x-0.5 hover:border-fg/30 hover:text-fg",
        )}
      >
        <ArrowLeft size={16} weight="bold" />
      </button>

      <UrlForm
        compact
        className="min-w-0 flex-1"
        initialUrl={sourceUrl}
        presetUrl={sourceUrl}
        loading={leaving}
        loadingLabel="Opening"
        onSubmit={(url) => {
          if (url === sourceUrl) return;
          setLeaving(true);
          router.push(downloadHref(url));
        }}
      />
    </div>
  );
}

/** Nothing to work on — say what went wrong and offer the one way forward. */
function DeadEnd({ message, inline }: { message: string | null; inline?: boolean }) {
  return (
    <div className={cn(!inline && "shell")}>
      <div className="glass mx-auto max-w-lg rounded-[28px] p-8 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-danger/12 text-danger">
          <WarningOctagon size={24} weight="fill" />
        </span>
        <p className="display mt-5 text-2xl text-fg">That link didn&apos;t work.</p>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">
          {message ?? "The media could not be read."}
        </p>
        <Link
          href="/#downloader"
          className={cn(
            "mt-7 inline-flex h-14 items-center gap-2.5 rounded-full bg-accent px-7",
            "text-[15px] font-semibold text-accent-fg shadow-[var(--shadow-md)]",
            "transition-[transform,box-shadow] duration-300 ease-[var(--ease-out-quint)]",
            "hover:-translate-y-0.5 hover:shadow-[var(--shadow-lg)]",
          )}
        >
          Try another link
        </Link>
      </div>
    </div>
  );
}

/** Video vs audio — the choice that reshapes every control below it. */
function KindToggle({
  value,
  onChange,
}: {
  value: MediaKind;
  onChange: (kind: MediaKind) => void;
}) {
  const layoutId = useId();
  const reduce = useReducedMotion();
  const options: Array<{ value: MediaKind; label: string; icon: React.ReactNode }> = [
    { value: "video", label: "Video", icon: <FilmStrip size={16} weight="bold" /> },
    { value: "audio", label: "Audio", icon: <Waveform size={16} weight="bold" /> },
  ];

  return (
    <div className="inline-flex rounded-full bg-surface-sunk p-1">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={cn(
              "relative flex h-11 items-center gap-2 rounded-full px-6 text-[15px] font-medium",
              "transition-colors duration-300 ease-[var(--ease-out-quint)]",
              active ? "text-bg" : "text-muted hover:text-fg",
            )}
          >
            {active && (
              <motion.span
                layoutId={reduce ? undefined : layoutId}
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
