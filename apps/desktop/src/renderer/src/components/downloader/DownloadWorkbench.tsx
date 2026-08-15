import { useState, useMemo } from "react";
import {
  Download01Icon,
  Cancel01Icon,
  Folder01Icon,
  PlayIcon,
  RefreshIcon,
  Settings01Icon,
  CheckmarkCircle02Icon,
  AlertCircleIcon,
  Video01Icon,
  MusicNote01Icon,
  SlidersHorizontalIcon,
} from "hugeicons-react";
import { toast } from "sonner";
import type {
  AudioQuality,
  CreateDownloadRequest,
  DownloadJob,
  MediaInfo,
  MediaKind,
  VideoQuality,
} from "@vidyoza/shared";
import { PlatformIcon } from "@/components/ui/PlatformIcon";
import { CustomDropdown, type DropdownOption } from "@/components/ui/CustomDropdown";
import { AdvancedOptionsPanel } from "./AdvancedOptionsPanel";
import { cancelJob, createDownload, subscribeJobEvents, showItemInFolder } from "@/lib/api";
import { cn, formatBytes, formatDuration, formatNumber, formatSpeed } from "@/lib/utils";

interface DownloadWorkbenchProps {
  media: MediaInfo;
  onReset: () => void;
  onPreview?: (filePath: string) => void;
}

type Phase = "ready" | "working" | "done" | "failed";

export function DownloadWorkbench({ media, onReset, onPreview }: DownloadWorkbenchProps) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [kind, setKind] = useState<MediaKind>("video");

  // Selection states
  const [videoQuality, setVideoQuality] = useState<string>(() => {
    return media.qualities.video.find((q) => q === "1080p") || media.qualities.video[0] || "highest";
  });
  const [videoFormat, setVideoFormat] = useState<string>(media.formats.video[0] || "mp4");
  const [audioQuality, setAudioQuality] = useState<string>(media.qualities.audio[0] || "best");
  const [audioFormat, setAudioFormat] = useState<string>(media.formats.audio[0] || "mp3");

  const [showAdvanced, setShowAdvanced] = useState(false);

  // Clip trimming states
  const [enableClip, setEnableClip] = useState(false);
  const [clipStart, setClipStart] = useState(0);
  const [clipEnd, setClipEnd] = useState(media.durationSeconds || 60);

  // Subtitle states
  const [embedSubtitles, setEmbedSubtitles] = useState(false);
  const [selectedSubLang, setSelectedSubLang] = useState(media.subtitles[0]?.lang || "en");

  // Metadata, Chapters & Artwork
  const [embedMetadata, setEmbedMetadata] = useState(true);
  const [embedChapters, setEmbedChapters] = useState(true);
  const [embedThumbnail, setEmbedThumbnail] = useState(true);

  // Progress & Job
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [completedJob, setCompletedJob] = useState<DownloadJob | null>(null);
  const [progress, setProgress] = useState({
    percentage: 0,
    speed: 0,
    eta: 0,
    downloadedBytes: 0,
    totalBytes: 0,
    status: "QUEUED",
  });

  // Custom Dropdown Options
  const videoQualityOptions: DropdownOption<string>[] = useMemo(() => {
    return media.qualities.video.map((q) => {
      const badge =
        q === "2160p" ? "4K" : q === "1440p" ? "2K" : q === "1080p" ? "FHD" : q === "720p" ? "HD" : undefined;
      const label = q === "highest" ? "Highest Available" : `${q.toUpperCase()}`;
      return {
        value: q,
        label,
        badge,
      };
    });
  }, [media.qualities.video]);

  const audioQualityOptions: DropdownOption<string>[] = [
    { value: "best", label: "320 kbps", badge: "Lossless", description: "Studio master quality" },
    { value: "high", label: "256 kbps", badge: "High", description: "Standard high quality" },
    { value: "medium", label: "192 kbps", badge: "Standard", description: "Balanced compression" },
    { value: "low", label: "128 kbps", badge: "Light", description: "Minimal file size" },
  ];

  const videoFormatOptions: DropdownOption<string>[] = [
    { value: "mp4", label: "MP4 Video", badge: "Universal" },
    { value: "mkv", label: "MKV Container", badge: "Lossless" },
    { value: "webm", label: "WebM Video", badge: "VP9/AV1" },
  ];

  const audioFormatOptions: DropdownOption<string>[] = [
    { value: "mp3", label: "MP3 Audio", badge: "Standard" },
    { value: "m4a", label: "M4A (AAC)", badge: "Apple" },
    { value: "flac", label: "FLAC Audio", badge: "Lossless" },
    { value: "wav", label: "WAV Audio", badge: "PCM" },
    { value: "opus", label: "OPUS Audio", badge: "Efficient" },
  ];

  const handleStartDownload = async () => {
    setPhase("working");
    setProgress({
      percentage: 0,
      speed: 0,
      eta: 0,
      downloadedBytes: 0,
      totalBytes: 0,
      status: "QUEUED",
    });

    const request: CreateDownloadRequest = {
      url: media.url,
      kind,
      quality: kind === "video" ? (videoQuality as VideoQuality) : (audioQuality as AudioQuality),
      format: kind === "video" ? (videoFormat as any) : (audioFormat as any),
      embedThumbnail,
      embedMetadata,
      embedChapters,
      embedSubtitles: kind === "video" && embedSubtitles,
      subtitleLang: kind === "video" && embedSubtitles ? selectedSubLang : undefined,
      clipStart: enableClip ? clipStart : undefined,
      clipEnd: enableClip ? clipEnd : undefined,
    };

    try {
      const job = await createDownload(request);
      setActiveJobId(job.id);

      const unsubscribe = subscribeJobEvents(job.id, (event) => {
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
          setProgress((prev) => ({ ...prev, status: event.status }));
        } else if (event.type === "complete") {
          setCompletedJob(event.job);
          setPhase("done");
          toast.success("Download completed successfully!");
          unsubscribe();
        } else if (event.type === "error") {
          setPhase("failed");
          toast.error(event.message || "Download failed");
          unsubscribe();
        }
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setPhase("failed");
      toast.error(msg);
    }
  };

  const handleCancel = async () => {
    if (activeJobId) {
      await cancelJob(activeJobId);
      toast.info("Download cancelled");
      setPhase("ready");
      setActiveJobId(null);
    }
  };

  const pct = Math.max(0, Math.min(100, progress.percentage));

  return (
    <div className="space-y-4 select-none">
      {/* 1. Main Hero Media Card */}
      <div className="app-card rounded-xl p-5 space-y-4">
        {/* Top bar: Category Badge & Action Icons */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 rounded-md bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--accent)] border border-[var(--accent)]/30">
              <PlatformIcon platform={media.platform} size={12} />
              <span>{media.platform} Media</span>
            </span>
            {media.durationSeconds ? (
              <span className="text-xs font-mono text-[var(--muted)]">
                • {formatDuration(media.durationSeconds)}
              </span>
            ) : null}
          </div>

          {/* Top-Right Action Cluster */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onReset}
              title="Search Another URL"
              className="flex items-center gap-1.5 rounded-lg bg-[var(--surface-sunk)] px-3 py-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--fg)] border border-[var(--line)] transition-colors cursor-pointer"
            >
              <RefreshIcon size={14} />
              <span>Search Another</span>
            </button>

            <button
              type="button"
              onClick={onReset}
              title="Close and Clear"
              className="flex size-8 items-center justify-center rounded-lg bg-[var(--surface-sunk)] text-[var(--muted)] hover:text-[var(--fg)] border border-[var(--line)] transition-colors cursor-pointer"
            >
              <Cancel01Icon size={15} />
            </button>
          </div>
        </div>

        {/* Hero Media Preview & Details */}
        <div className="flex flex-col sm:flex-row items-start gap-4 pt-1">
          {/* Thumbnail */}
          <div className="relative h-24 w-44 shrink-0 rounded-lg overflow-hidden bg-black border border-[var(--line)] shadow-xs">
            {media.thumbnail ? (
              <img src={media.thumbnail} alt={media.title} className="size-full object-cover" />
            ) : (
              <div className="flex size-full items-center justify-center text-[var(--muted)]">
                <PlayIcon size={24} />
              </div>
            )}
            {media.durationSeconds ? (
              <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1.5 py-0.5 text-[9px] font-mono font-bold text-white">
                {formatDuration(media.durationSeconds)}
              </span>
            ) : null}
          </div>

          {/* Title & Metadata */}
          <div className="min-w-0 flex-1 space-y-1.5">
            <h2 className="font-display font-black text-base sm:text-lg text-[var(--fg)] tracking-tight line-clamp-2">
              {media.title}
            </h2>

            <div className="flex flex-wrap items-center gap-2.5 text-xs text-[var(--muted)] font-mono">
              {media.uploader && (
                <span className="font-bold text-[var(--fg-secondary)]">{media.uploader}</span>
              )}
              {media.viewCount !== null && (
                <>
                  <span>•</span>
                  <span>{formatNumber(media.viewCount)} views</span>
                </>
              )}
              {media.uploadedAt && (
                <>
                  <span>•</span>
                  <span>{new Date(media.uploadedAt).toLocaleDateString()}</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Custom Dropdown Options Bar */}
      <div className="app-card rounded-xl p-4 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Left: Custom Dropdown Group */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Mode Switcher */}
            <div className="flex rounded-lg bg-[var(--surface-sunk)] p-0.5 border border-[var(--line)]">
              <button
                type="button"
                onClick={() => setKind("video")}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-all cursor-pointer",
                  kind === "video"
                    ? "bg-[var(--accent)] text-white shadow-2xs"
                    : "text-[var(--muted)] hover:text-[var(--fg)]",
                )}
              >
                <Video01Icon size={13} />
                <span>Video</span>
              </button>
              <button
                type="button"
                onClick={() => setKind("audio")}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-all cursor-pointer",
                  kind === "audio"
                    ? "bg-[var(--accent)] text-white shadow-2xs"
                    : "text-[var(--muted)] hover:text-[var(--fg)]",
                )}
              >
                <MusicNote01Icon size={13} />
                <span>Audio</span>
              </button>
            </div>

            {/* Custom Quality / Bitrate Dropdown */}
            {kind === "video" ? (
              <CustomDropdown
                label="Quality"
                value={videoQuality}
                options={videoQualityOptions}
                onChange={(val) => setVideoQuality(val)}
                icon={<SlidersHorizontalIcon size={13} />}
              />
            ) : (
              <CustomDropdown
                label="Bitrate"
                value={audioQuality}
                options={audioQualityOptions}
                onChange={(val) => setAudioQuality(val)}
                icon={<SlidersHorizontalIcon size={13} />}
              />
            )}

            {/* Custom Container Format Dropdown */}
            {kind === "video" ? (
              <CustomDropdown
                label="Format"
                value={videoFormat}
                options={videoFormatOptions}
                onChange={(val) => setVideoFormat(val)}
              />
            ) : (
              <CustomDropdown
                label="Format"
                value={audioFormat}
                options={audioFormatOptions}
                onChange={(val) => setAudioFormat(val)}
              />
            )}
          </div>

          {/* Right: Advanced Options Toggle */}
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer border self-start sm:self-auto",
              showAdvanced || enableClip || embedSubtitles
                ? "bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/30"
                : "bg-[var(--surface-sunk)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--fg)]",
            )}
          >
            <Settings01Icon size={14} />
            <span>Advanced</span>
            {(enableClip || embedSubtitles) && (
              <span className="size-2 rounded-full bg-[var(--accent)]" />
            )}
          </button>
        </div>

        {/* Expandable Advanced Options Studio Panel */}
        {showAdvanced && (
          <AdvancedOptionsPanel
            media={media}
            kind={kind}
            enableClip={enableClip}
            onToggleClip={setEnableClip}
            clipStart={clipStart}
            onChangeClipStart={setClipStart}
            clipEnd={clipEnd}
            onChangeClipEnd={setClipEnd}
            embedSubtitles={embedSubtitles}
            onToggleSubtitles={setEmbedSubtitles}
            subtitleLang={selectedSubLang}
            onChangeSubtitleLang={setSelectedSubLang}
            embedMetadata={embedMetadata}
            onToggleMetadata={setEmbedMetadata}
            embedChapters={embedChapters}
            onToggleChapters={setEmbedChapters}
            embedThumbnail={embedThumbnail}
            onToggleThumbnail={setEmbedThumbnail}
          />
        )}

        {/* 3. Primary Action & Progress State Bar */}
        <div className="pt-1">
          {phase === "ready" && (
            <button
              type="button"
              onClick={handleStartDownload}
              className="w-full flex items-center justify-center gap-2 rounded-lg py-2.5 font-sans font-bold text-xs btn-primary cursor-pointer shadow-xs"
            >
              <Download01Icon size={15} />
              <span>Download</span>
            </button>
          )}

          {phase === "working" && (
            <div className="space-y-2 rounded-lg bg-[var(--surface-sunk)] p-3 border border-[var(--line)]">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="font-bold text-[var(--fg)]">
                  Downloading.. {pct.toFixed(0)}%
                </span>
                <div className="flex items-center gap-3 text-[var(--muted)]">
                  {progress.speed > 0 && <span>{formatSpeed(progress.speed)}</span>}
                  {progress.eta > 0 && <span>ETA {formatDuration(progress.eta)}</span>}
                  <button
                    type="button"
                    onClick={handleCancel}
                    title="Cancel download"
                    className="flex size-6 items-center justify-center rounded-md bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 border border-rose-500/20 cursor-pointer"
                  >
                    <Cancel01Icon size={13} />
                  </button>
                </div>
              </div>

              <div className="h-1.5 w-full rounded bg-[var(--surface)] overflow-hidden border border-[var(--line)]">
                <div
                  className="h-full bg-[var(--accent)] transition-all duration-200"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          )}

          {phase === "done" && (
            <div className="flex items-center justify-between rounded-lg bg-emerald-500/10 p-3 border border-emerald-500/20">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-500">
                <CheckmarkCircle02Icon size={16} />
                <span>Download Completed! {completedJob?.fileSizeBytes ? `(${formatBytes(completedJob.fileSizeBytes)})` : ""}</span>
              </div>

              <div className="flex items-center gap-2">
                {completedJob?.fileUrl && (
                  <>
                    <button
                      type="button"
                      onClick={() => showItemInFolder(completedJob.fileUrl!)}
                      className="flex items-center gap-1.5 rounded-lg bg-[var(--surface)] px-3 py-1.5 text-xs font-bold text-[var(--fg)] border border-[var(--line)] hover:border-[var(--line-strong)] cursor-pointer"
                    >
                      <Folder01Icon size={14} />
                      <span>Open Folder</span>
                    </button>

                    {onPreview && (
                      <button
                        type="button"
                        onClick={() => onPreview(completedJob.fileUrl!)}
                        className="flex items-center gap-1.5 rounded-lg bg-[var(--surface)] px-3 py-1.5 text-xs font-bold text-[var(--accent)] border border-[var(--line)] hover:border-[var(--accent)] cursor-pointer"
                      >
                        <PlayIcon size={14} />
                        <span>Play</span>
                      </button>
                    )}
                  </>
                )}

                <button
                  type="button"
                  onClick={onReset}
                  className="flex items-center gap-1 rounded-lg bg-[var(--surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--muted)] hover:text-[var(--fg)] border border-[var(--line)] cursor-pointer"
                >
                  <RefreshIcon size={13} />
                  <span>Another</span>
                </button>
              </div>
            </div>
          )}

          {phase === "failed" && (
            <div className="flex items-center justify-between rounded-lg bg-rose-500/10 p-3 border border-rose-500/20">
              <div className="flex items-center gap-2 text-xs font-bold text-rose-500">
                <AlertCircleIcon size={16} />
                <span>Download Encountered An Error</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleStartDownload}
                  className="rounded-lg px-3 py-1.5 text-xs font-bold btn-primary cursor-pointer"
                >
                  Retry
                </button>
                <button
                  type="button"
                  onClick={onReset}
                  className="rounded-lg bg-[var(--surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--muted)] hover:text-[var(--fg)] border border-[var(--line)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
