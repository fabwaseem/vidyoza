import { useState } from "react";
import {
  Download01Icon,
  Tick01Icon,
  SquareIcon,
  RefreshIcon,
  Video01Icon,
  MusicNote01Icon,
  Cancel01Icon,
  SlidersHorizontalIcon,
} from "hugeicons-react";
import { toast } from "sonner";
import type {
  ChannelTab,
  CollectionInfo,
  CreateBatchRequest,
  MediaKind,
} from "@vidyoza/shared";
import { CHANNEL_TABS, CHANNEL_TAB_LABELS } from "@vidyoza/shared";
import { CollectionRow } from "./CollectionRow";
import { CustomDropdown, type DropdownOption } from "@/components/ui/CustomDropdown";
import { createBatch, subscribeJobEvents } from "@/lib/api";
import { cn, formatNumber } from "@/lib/utils";

interface CollectionWorkbenchProps {
  collection: CollectionInfo;
  onTabChange?: (tab: ChannelTab) => void;
  onReset: () => void;
}

export function CollectionWorkbench({
  collection,
  onTabChange,
  onReset,
}: CollectionWorkbenchProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => {
    return new Set(collection.entries.filter((e) => !e.unavailable).map((e) => e.id));
  });

  const [kind, setKind] = useState<MediaKind>("video");
  const [videoQuality, setVideoQuality] = useState("1080p");
  const [videoFormat, setVideoFormat] = useState("mp4");
  const [audioQuality, setAudioQuality] = useState("best");
  const [audioFormat, setAudioFormat] = useState("mp3");

  const [downloading, setDownloading] = useState(false);
  const [jobMap, setJobMap] = useState<Map<string, { status: string; progress: number }>>(
    new Map(),
  );

  const videoQualityOptions: DropdownOption<string>[] = [
    { value: "2160p", label: "2160P (4K)", badge: "4K" },
    { value: "1440p", label: "1440P (2K)", badge: "2K" },
    { value: "1080p", label: "1080P (FHD)", badge: "FHD" },
    { value: "720p", label: "720P (HD)", badge: "HD" },
    { value: "480p", label: "480P (SD)", badge: "SD" },
  ];

  const audioQualityOptions: DropdownOption<string>[] = [
    { value: "best", label: "320 kbps", badge: "Lossless", description: "Best audio quality" },
    { value: "high", label: "256 kbps", badge: "High", description: "Standard high quality" },
    { value: "medium", label: "192 kbps", badge: "Standard", description: "Compact size" },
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
  ];

  const availableEntries = collection.entries.filter((e) => !e.unavailable);
  const allSelected = selectedIds.size === availableEntries.length && availableEntries.length > 0;

  const handleToggleAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(availableEntries.map((e) => e.id)));
    }
  };

  const handleToggleEntry = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleStartBatchDownload = async () => {
    const selectedEntries = collection.entries.filter((e) => selectedIds.has(e.id));
    if (selectedEntries.length === 0) return;

    setDownloading(true);
    toast.info(`Queueing ${selectedEntries.length} items to Vidyoza Engine...`);

    const batchReq: CreateBatchRequest = {
      urls: selectedEntries.map((e) => e.url),
      kind,
      quality: kind === "video" ? (videoQuality as any) : (audioQuality as any),
      format: kind === "video" ? (videoFormat as any) : (audioFormat as any),
      embedThumbnail: true,
    };

    try {
      const jobs = await createBatch(batchReq);
      const newMap = new Map(jobMap);

      jobs.forEach((job, idx) => {
        const entry = selectedEntries[idx];
        if (entry) {
          newMap.set(entry.id, { status: "QUEUED", progress: 0 });

          subscribeJobEvents(job.id, (event) => {
            if (event.type === "progress") {
              setJobMap((prev) => {
                const m = new Map(prev);
                m.set(entry.id, { status: "DOWNLOADING", progress: event.percentage });
                return m;
              });
            } else if (event.type === "complete") {
              setJobMap((prev) => {
                const m = new Map(prev);
                m.set(entry.id, { status: "COMPLETED", progress: 100 });
                return m;
              });
            } else if (event.type === "error") {
              setJobMap((prev) => {
                const m = new Map(prev);
                m.set(entry.id, { status: "FAILED", progress: 0 });
                return m;
              });
            }
          });
        }
      });

      setJobMap(newMap);
      toast.success("Batch download queued successfully!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Batch failed: ${msg}`);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-4 select-none">
      {/* 1. Header Information Hero Card */}
      <div className="app-card rounded-xl p-5 space-y-4">
        {/* Top bar: Category Badge & Action Icons */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--accent)] border border-[var(--accent)]/30">
              {collection.kind === "channel" ? "YouTube Channel" : "Playlist Collection"}
            </span>
            <span className="text-xs font-mono text-[var(--muted)]">
              • {collection.entries.length} items ready
            </span>
          </div>

          {/* Clean Action Cluster */}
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

        {/* Hero Title & Artwork */}
        <div className="flex items-start gap-4 pt-1">
          {collection.thumbnail ? (
            <div className="relative size-18 rounded-lg overflow-hidden border border-[var(--line)] shrink-0 shadow-xs bg-black">
              <img
                src={collection.thumbnail}
                alt={collection.title}
                className="size-full object-cover"
              />
            </div>
          ) : null}

          <div className="min-w-0 flex-1 space-y-1">
            <h2 className="font-display font-black text-lg sm:text-xl text-[var(--fg)] tracking-tight line-clamp-2">
              {collection.title}
            </h2>

            <div className="flex flex-wrap items-center gap-2.5 text-xs text-[var(--muted)] font-mono">
              {collection.uploader && (
                <span className="font-bold text-[var(--fg-secondary)]">by {collection.uploader}</span>
              )}
              {collection.followerCount && (
                <>
                  <span>•</span>
                  <span>{formatNumber(collection.followerCount)} Subscribers</span>
                </>
              )}
              <span>•</span>
              <span className="text-[var(--accent)] font-bold">{collection.entries.length} Media Files</span>
            </div>
          </div>
        </div>

        {/* Channel Tabs (If YouTube Channel) */}
        {collection.kind === "channel" && (
          <div className="flex items-center gap-1.5 pt-2 border-t border-[var(--line)]">
            {CHANNEL_TABS.map((tab) => {
              const active = (collection.tab || "videos") === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => onTabChange?.(tab)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer",
                    active
                      ? "bg-[var(--accent)] text-white shadow-xs"
                      : "bg-[var(--surface-sunk)] text-[var(--muted)] hover:text-[var(--fg)] border border-[var(--line)]",
                  )}
                >
                  {CHANNEL_TAB_LABELS[tab]}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Custom Dropdowns Batch Action Control Bar */}
      <div className="app-card rounded-xl p-4 space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Custom Dropdown Group */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Video vs Audio Mode Switcher */}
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

            {/* Custom Quality Dropdown */}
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

          {/* Selection Counter & Toggle */}
          <div className="flex items-center gap-2.5 self-start md:self-auto">
            <button
              type="button"
              onClick={handleToggleAll}
              className="flex items-center gap-1.5 rounded-lg bg-[var(--surface-sunk)] px-3 py-1.5 text-xs font-bold text-[var(--muted)] hover:text-[var(--fg)] border border-[var(--line)] transition-colors cursor-pointer"
            >
              {allSelected ? (
                <Tick01Icon size={13} className="text-[var(--accent)]" />
              ) : (
                <SquareIcon size={13} />
              )}
              <span>{allSelected ? "Deselect All" : "Select All"}</span>
            </button>

            <span className="font-mono text-xs font-bold text-[var(--fg)] px-2">
              {selectedIds.size} / {availableEntries.length}
            </span>
          </div>
        </div>

        {/* Primary Emerald Batch Download Action CTA */}
        <div className="pt-0.5">
          <button
            type="button"
            onClick={handleStartBatchDownload}
            disabled={selectedIds.size === 0 || downloading}
            className="w-full flex items-center justify-center gap-2 rounded-lg py-2.5 font-sans font-bold text-xs btn-primary cursor-pointer disabled:opacity-40 shadow-xs"
          >
            <Download01Icon size={15} />
            <span>
              {downloading
                ? "Queueing Stream Downloads..."
                : `Download (${selectedIds.size} ${selectedIds.size === 1 ? "Item" : "Items"})`}
            </span>
          </button>
        </div>
      </div>

      {/* 3. Items List */}
      <div className="space-y-1.5">
        {collection.entries.map((entry, index) => {
          const itemState = jobMap.get(entry.id);
          return (
            <CollectionRow
              key={entry.id}
              index={index}
              entry={entry}
              selected={selectedIds.has(entry.id)}
              onToggle={() => handleToggleEntry(entry.id)}
              status={itemState?.status}
              progress={itemState?.progress}
            />
          );
        })}
      </div>
    </div>
  );
}
