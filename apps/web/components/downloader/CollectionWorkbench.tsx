"use client";

import { DownloadSimple, FilmStrip, Users, Waveform } from "@phosphor-icons/react";
import type {
  ChannelTab,
  CollectionEntry,
  CollectionInfo,
  DownloadJob,
  MediaKind,
} from "@vidyoza/shared";
import {
  AUDIO_FORMATS,
  AUDIO_QUALITIES,
  CHANNEL_TABS,
  CHANNEL_TAB_LABELS,
  VIDEO_FORMATS,
  extractVideoUrl,
  isTerminalStatus,
} from "@vidyoza/shared";
import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { CollectionRow, type RowState } from "@/components/downloader/CollectionRow";
import {
  INDICATOR_TRANSITION,
  OptionChips,
  type ChipOption,
} from "@/components/downloader/OptionChips";
import {
  ApiRequestError,
  createBatch,
  createDownload,
  fetchCollection,
  fetchJobs,
  fileUrl,
} from "@/lib/api";
import { downloadHref } from "@/lib/download-url";
import { addToHistory } from "@/lib/history";
import { autoSave } from "@/lib/save-file";
import { cn, formatCount } from "@/lib/utils";

const PAGE_SIZE = 50;
/** Matches the API's per-request cap. */
const MAX_BATCH = 50;

/** A collection has no per-video format list, so offer the standard ladder. */
const VIDEO_QUALITY_CHIPS: ChipOption[] = [
  { value: "highest", label: "Best", hint: "auto max" },
  { value: "1080p", label: "Full HD", hint: "1080p" },
  { value: "720p", label: "HD", hint: "720p" },
  { value: "480p", label: "SD", hint: "480p" },
  { value: "360p", label: "360p", hint: "low data" },
  { value: "lowest", label: "Smallest", hint: "min size" },
];

const AUDIO_QUALITY_CHIPS: ChipOption[] = [
  { value: "best", label: "Best", hint: "320 kbps" },
  { value: "high", label: "High", hint: "256 kbps" },
  { value: "medium", label: "Medium", hint: "192 kbps" },
  { value: "low", label: "Low", hint: "128 kbps" },
];

const formatChips = (formats: readonly string[]): ChipOption[] =>
  formats.map((f) => ({ value: f, label: f.toUpperCase() }));

export function CollectionWorkbench({
  sourceUrl,
  initialTab,
}: {
  sourceUrl: string;
  initialTab: ChannelTab | null;
}) {
  const [collection, setCollection] = useState<CollectionInfo | null>(null);
  const [entries, setEntries] = useState<CollectionEntry[]>([]);
  const [tab, setTab] = useState<ChannelTab | null>(initialTab);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [kind, setKind] = useState<MediaKind>("video");
  const [videoQuality, setVideoQuality] = useState("720p");
  const [videoFormat, setVideoFormat] = useState("mp4");
  const [audioQuality, setAudioQuality] = useState("best");
  const [audioFormat, setAudioFormat] = useState("mp3");

  /** Row state keyed by entry URL, plus the job id we poll it by. */
  const [rows, setRows] = useState<Record<string, RowState>>({});
  const jobToUrl = useRef(new Map<string, string>());
  const [activeIds, setActiveIds] = useState<string[]>([]);

  const isVideo = kind === "video";
  const quality = isVideo ? videoQuality : audioQuality;
  const format = isVideo ? videoFormat : audioFormat;
  const singleVideoUrl = useMemo(() => extractVideoUrl(sourceUrl), [sourceUrl]);

  /* ------------------------------------------------------------ listing -- */

  const load = useCallback(
    async (nextTab: ChannelTab | null, append: boolean) => {
      if (append) setLoadingMore(true);
      else {
        setLoading(true);
        setError(null);
      }
      try {
        const offset = append ? entries.length + 1 : 1;
        const page = await fetchCollection({
          url: sourceUrl,
          tab: nextTab,
          offset,
          limit: PAGE_SIZE,
        });
        setCollection(page);
        setEntries((prev) => (append ? [...prev, ...page.entries] : page.entries));
        if (!append) setRows({});
      } catch (err) {
        const message =
          err instanceof ApiRequestError ? err.message : "That link could not be listed.";
        if (append) toast.error(message);
        else setError(message);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [sourceUrl, entries.length],
  );

  // Initial listing, and a fresh one whenever the tab changes — a channel tab
  // is a different playlist upstream, not a filter over the same rows.
  const loadedFor = useRef<string | null>(null);
  useEffect(() => {
    const key = `${sourceUrl}::${tab ?? ""}`;
    if (loadedFor.current === key) return;
    loadedFor.current = key;
    setEntries([]);
    void load(tab, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceUrl, tab]);

  /* ------------------------------------------------------------ polling -- */

  useEffect(() => {
    if (activeIds.length === 0) return;
    let cancelled = false;

    const tick = async () => {
      try {
        const jobs = await fetchJobs(activeIds);
        if (cancelled) return;

        const settled: string[] = [];
        setRows((prev) => {
          const next = { ...prev };
          for (const job of jobs) {
            const url = jobToUrl.current.get(job.id);
            if (!url) continue;
            next[url] = toRowState(job);
            if (isTerminalStatus(job.status)) {
              settled.push(job.id);
              if (job.status === "COMPLETED") {
                addToHistory(job);
                const href = fileUrl(job);
                if (href) autoSave(job.id, href, job.filename);
              }
            }
          }
          return next;
        });

        if (settled.length) {
          setActiveIds((prev) => prev.filter((id) => !settled.includes(id)));
        }
      } catch {
        // transient — the next tick retries
      }
    };

    void tick();
    const timer = setInterval(tick, 1500);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [activeIds]);

  /* ---------------------------------------------------------- downloads -- */

  const options = useCallback(
    () => ({
      kind,
      quality: (isVideo ? videoQuality : audioQuality) as never,
      format: (isVideo ? videoFormat : audioFormat) as never,
      embedThumbnail: isVideo ? undefined : true,
    }),
    [kind, isVideo, videoQuality, videoFormat, audioQuality, audioFormat],
  );

  const track = useCallback((url: string, job: DownloadJob) => {
    jobToUrl.current.set(job.id, url);
    setRows((prev) => ({ ...prev, [url]: toRowState(job) }));
    setActiveIds((prev) => (prev.includes(job.id) ? prev : [...prev, job.id]));
  }, []);

  const downloadOne = useCallback(
    async (entry: CollectionEntry) => {
      setRows((prev) => ({ ...prev, [entry.url]: { phase: "queued" } }));
      try {
        const job = await createDownload({ url: entry.url, ...options() });
        track(entry.url, job);
      } catch (err) {
        const message =
          err instanceof ApiRequestError ? err.message : "The download could not start.";
        setRows((prev) => ({ ...prev, [entry.url]: { phase: "failed", message } }));
        toast.error(message);
      }
    },
    [options, track],
  );

  /** Everything listed that is downloadable and not already handled. */
  const pending = useMemo(
    () =>
      entries.filter((e) => {
        if (e.unavailable || e.isLive || !e.url) return false;
        const phase = rows[e.url]?.phase;
        return phase === undefined || phase === "idle" || phase === "failed";
      }),
    [entries, rows],
  );

  const downloadAll = useCallback(async () => {
    const batch = pending.slice(0, MAX_BATCH);
    if (batch.length === 0) return;

    const urls = batch.map((e) => e.url);
    setRows((prev) => {
      const next = { ...prev };
      for (const url of urls) next[url] = { phase: "queued" };
      return next;
    });

    try {
      const jobs = await createBatch({ urls, ...options() });
      jobs.forEach((job, i) => track(urls[i] ?? job.url, job));
      const skipped = pending.length - batch.length;
      toast.success(
        `Queued ${jobs.length} download${jobs.length === 1 ? "" : "s"}` +
          (skipped > 0 ? ` · ${skipped} left for the next run` : ""),
      );
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "The downloads could not start.";
      setRows((prev) => {
        const next = { ...prev };
        for (const url of urls) delete next[url];
        return next;
      });
      toast.error(message);
    }
  }, [pending, options, track]);

  /* --------------------------------------------------------------- view -- */

  if (loading && entries.length === 0) return <CollectionSkeleton />;

  if (error && entries.length === 0) {
    return (
      <div className="glass mx-auto max-w-lg rounded-[28px] p-8 text-center">
        <p className="display text-2xl text-fg">That link didn&apos;t work.</p>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">{error}</p>
        <Link
          href="/#downloader"
          className="mt-7 inline-flex h-14 items-center rounded-full bg-accent px-7 text-[15px] font-semibold text-accent-fg shadow-[var(--shadow-md)]"
        >
          Try another link
        </Link>
      </div>
    );
  }

  const isChannel = collection?.kind === "channel";
  const activeCount = Object.values(rows).filter(
    (r) => r.phase === "queued" || r.phase === "running",
  ).length;
  const doneCount = Object.values(rows).filter((r) => r.phase === "done").length;

  return (
    <div className="space-y-5">
      <Header collection={collection} entriesShown={entries.length} />

      {/* Pasted a video that sits in a playlist? The playlist is the bigger
          intent, but the one video they were looking at stays one click away. */}
      {singleVideoUrl && (
        <Link
          href={downloadHref(singleVideoUrl)}
          className={cn(
            "flex items-center gap-2 rounded-2xl border border-line bg-surface-sunk/50 px-4 py-3",
            "text-[13px] text-muted transition-colors duration-300 hover:border-fg/25 hover:text-fg",
          )}
        >
          <FilmStrip size={15} weight="bold" className="shrink-0 text-accent" />
          This link opened the whole playlist.
          <span className="font-semibold underline underline-offset-2">
            Download just that one video
          </span>
        </Link>
      )}

      {isChannel && (
        <nav className="flex flex-wrap gap-2">
          {CHANNEL_TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              aria-current={tab === t ? "page" : undefined}
              className={cn(
                "h-10 rounded-full px-5 text-[14px] font-medium",
                "transition-colors duration-300 ease-[var(--ease-out-quint)]",
                tab === t
                  ? "bg-fg text-bg"
                  : "bg-fg/[0.05] text-muted hover:bg-fg/[0.09] hover:text-fg",
              )}
            >
              {CHANNEL_TAB_LABELS[t]}
            </button>
          ))}
        </nav>
      )}

      {/* Choices apply to every row; stated once, above the list. */}
      <div className="glass rounded-[24px] p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-4">
          <KindToggle value={kind} onChange={setKind} />
          <p className="tabular font-mono text-[11px] uppercase tracking-wide text-muted">
            every file: {format.toUpperCase()} ·{" "}
            {(isVideo ? VIDEO_QUALITY_CHIPS : AUDIO_QUALITY_CHIPS).find((c) => c.value === quality)
              ?.label ?? quality}
          </p>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-8">
          <OptionChips
            legend="Quality"
            value={quality}
            onChange={isVideo ? setVideoQuality : setAudioQuality}
            options={isVideo ? VIDEO_QUALITY_CHIPS : AUDIO_QUALITY_CHIPS}
          />
          <OptionChips
            legend="Format"
            value={format}
            onChange={isVideo ? setVideoFormat : setAudioFormat}
            options={formatChips(isVideo ? VIDEO_FORMATS : AUDIO_FORMATS)}
          />
        </div>

        <div className="mt-7 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-muted">
            {activeCount > 0
              ? `${activeCount} downloading · ${doneCount} ready`
              : doneCount > 0
                ? `${doneCount} ready to save`
                : `${pending.length} video${pending.length === 1 ? "" : "s"} ready to queue`}
          </p>
          <button
            type="button"
            onClick={() => void downloadAll()}
            disabled={pending.length === 0}
            className={cn(
              "group flex h-14 shrink-0 items-center justify-center gap-3 rounded-full px-7",
              "text-[15px] font-semibold shadow-[var(--shadow-md)]",
              "transition-[transform,box-shadow,opacity] duration-300 ease-[var(--ease-out-quint)]",
              pending.length === 0
                ? "cursor-not-allowed bg-fg/[0.07] text-muted shadow-none"
                : "bg-accent text-accent-fg hover:-translate-y-0.5 hover:shadow-[var(--shadow-lg)]",
            )}
          >
            <DownloadSimple size={17} weight="bold" />
            {pending.length > MAX_BATCH
              ? `Download first ${MAX_BATCH}`
              : `Download all${pending.length ? ` (${pending.length})` : ""}`}
          </button>
        </div>
      </div>

      <div className="glass overflow-hidden rounded-[24px]">
        <ul className="divide-y divide-line">
          {entries.map((entry, i) => (
            <CollectionRow
              key={`${entry.id}-${i}`}
              entry={entry}
              index={i + 1}
              state={rows[entry.url] ?? { phase: "idle" }}
              onDownload={() => void downloadOne(entry)}
            />
          ))}
        </ul>
      </div>

      {collection?.hasMore && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => void load(tab, true)}
            disabled={loadingMore}
            className={cn(
              "h-12 rounded-full border border-line-strong px-7 text-[14px] font-medium text-muted",
              "transition-[color,border-color,transform] duration-300 ease-[var(--ease-out-quint)]",
              "hover:-translate-y-0.5 hover:border-fg/30 hover:text-fg disabled:opacity-60",
            )}
          >
            {loadingMore ? "Loading…" : `Load ${PAGE_SIZE} more`}
          </button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ bits -- */

function toRowState(job: DownloadJob): RowState {
  switch (job.status) {
    case "COMPLETED":
      return { phase: "done", job };
    case "FAILED":
      return { phase: "failed", message: job.error ?? "Download failed." };
    case "CANCELLED":
      return { phase: "failed", message: "Cancelled." };
    case "QUEUED":
      return { phase: "queued" };
    default:
      return { phase: "running", percentage: job.progress ?? 0 };
  }
}

function Header({
  collection,
  entriesShown,
}: {
  collection: CollectionInfo | null;
  entriesShown: number;
}) {
  if (!collection) return null;
  const total = collection.totalCount;

  return (
    <motion.header
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="glass flex items-center gap-4 rounded-[24px] p-5 sm:gap-5 sm:p-6"
    >
      {collection.thumbnail && (
        <div
          className={cn(
            "relative shrink-0 overflow-hidden bg-fg/[0.06]",
            collection.kind === "channel"
              ? "size-16 rounded-full sm:size-20"
              : "aspect-video w-28 rounded-xl sm:w-36",
          )}
        >
          <Image
            src={collection.thumbnail}
            alt=""
            fill
            unoptimized
            priority
            className="object-cover"
            sizes="144px"
          />
        </div>
      )}

      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
          {collection.kind === "channel" ? "Channel" : "Playlist"}
        </p>
        <h1 className="display mt-1.5 line-clamp-2 text-[22px] leading-tight text-fg sm:text-[28px]">
          {collection.title}
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
          {collection.uploader && collection.kind !== "channel" && (
            <span className="truncate">{collection.uploader}</span>
          )}
          {collection.followerCount != null && (
            <span className="flex items-center gap-1.5">
              <Users size={13} weight="bold" />
              {formatCount(collection.followerCount)} subscribers
            </span>
          )}
          <span className="tabular font-mono text-[12px]">
            {total != null ? `${entriesShown} of ${total}` : `${entriesShown} loaded`}
          </span>
        </div>
      </div>
    </motion.header>
  );
}

function KindToggle({
  value,
  onChange,
}: {
  value: MediaKind;
  onChange: (kind: MediaKind) => void;
}) {
  const layoutId = useId();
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
              "relative flex h-10 items-center gap-2 rounded-full px-5 text-[14px] font-medium",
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

function CollectionSkeleton() {
  return (
    <div className="space-y-5">
      <div className="glass flex items-center gap-5 rounded-[24px] p-6">
        <div className="size-20 shrink-0 animate-pulse rounded-full bg-fg/[0.07]" />
        <div className="flex-1 space-y-3">
          <div className="h-6 w-2/3 animate-pulse rounded-lg bg-fg/[0.07]" />
          <div className="h-4 w-1/3 animate-pulse rounded-lg bg-fg/[0.05]" />
        </div>
      </div>
      <div className="glass rounded-[24px] p-6">
        <div className="h-10 w-40 animate-pulse rounded-full bg-fg/[0.06]" />
        <div className="mt-6 flex flex-wrap gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-14 w-24 animate-pulse rounded-2xl bg-fg/[0.05]" />
          ))}
        </div>
      </div>
      <div className="glass divide-y divide-line overflow-hidden rounded-[24px]">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 p-4">
            <div className="aspect-video w-32 shrink-0 animate-pulse rounded-xl bg-fg/[0.06]" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-3/4 animate-pulse rounded bg-fg/[0.06]" />
              <div className="h-3 w-1/4 animate-pulse rounded bg-fg/[0.04]" />
            </div>
            <div className="h-10 w-20 shrink-0 animate-pulse rounded-full bg-fg/[0.05]" />
          </div>
        ))}
      </div>
    </div>
  );
}
