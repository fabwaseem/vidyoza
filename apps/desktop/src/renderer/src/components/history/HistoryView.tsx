import { useState, useMemo, useEffect } from "react";
import {
  Folder01Icon,
  PlayIcon,
  Delete01Icon,
  Search01Icon,
  Copy01Icon,
  Video01Icon,
  MusicNote01Icon,
  CheckmarkCircle02Icon,
} from "hugeicons-react";
import { toast } from "sonner";
import { PlatformIcon } from "@/components/ui/PlatformIcon";
import {
  getHistory,
  removeHistory,
  clearHistory,
  showItemInFolder,
  openPath,
  getSettings,
} from "@/lib/api";
import { cn, formatBytes } from "@/lib/utils";
import type { HistoryRecord } from "../../../../main/store/storage";

interface HistoryViewProps {
  onPreview?: (filePath: string) => void;
  filterKind?: string;
  isActive?: boolean;
}

export function HistoryView({ onPreview, filterKind = "all", isActive }: HistoryViewProps) {
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [search, setSearch] = useState("");
  const [selectedKind, setSelectedKind] = useState<string>(filterKind);

  useEffect(() => {
    if (filterKind) {
      setSelectedKind(filterKind);
    }
  }, [filterKind]);

  const loadData = async () => {
    try {
      const data = await getHistory();
      setHistory(data);
    } catch (err) {
      console.error("Failed to load history:", err);
    }
  };

  useEffect(() => {
    if (isActive !== false) {
      loadData();
    }
  }, [isActive]);

  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      if (selectedKind !== "all" && item.kind !== selectedKind) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.filename.toLowerCase().includes(q) ||
          item.url.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [history, search, selectedKind]);

  const totalBytes = useMemo(() => {
    return history.reduce((acc, h) => acc + (h.fileSizeBytes || 0), 0);
  }, [history]);

  const handleOpenFolder = async () => {
    try {
      const settings = await getSettings();
      if (settings?.downloadDir) {
        await openPath(settings.downloadDir);
      }
    } catch (err) {
      toast.error("Failed to open downloads folder");
    }
  };

  const handleRemove = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await removeHistory(id);
    setHistory((prev) => prev.filter((h) => h.id !== id));
    toast.success("Removed from library");
  };

  const handleClearAll = async () => {
    if (confirm("Are you sure you want to clear all library history?")) {
      await clearHistory();
      setHistory([]);
      toast.success("Library cleared");
    }
  };

  const handleCopyPath = (path: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(path);
    toast.success("File path copied to clipboard");
  };

  return (
    <div className="space-y-3.5 select-none pb-6">
      {/* 1. Header with Stats & Actions */}
      <div className="app-card rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-lg text-[var(--fg)]">
              Download Library
            </h1>
            <div className="mt-0.5 flex items-center gap-2.5 font-mono text-xs text-[var(--muted)]">
              <span className="font-bold text-[var(--fg)]">{history.length} Media Files</span>
              <span>•</span>
              <span className="font-bold text-[var(--accent)]">{formatBytes(totalBytes)} Saved</span>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {/* Open Folder Button */}
            <button
              type="button"
              onClick={handleOpenFolder}
              title="Open Downloads Folder in File Explorer"
              className="flex items-center gap-1.5 rounded-lg bg-[var(--surface-sunk)] px-3 py-1.5 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] border border-[var(--line)] transition-all cursor-pointer shadow-2xs"
            >
              <Folder01Icon size={14} className="text-[var(--accent)]" />
              <span>Open Folder</span>
            </button>

            {history.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="flex items-center gap-1.5 rounded-lg bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-500 hover:bg-rose-500/20 border border-rose-500/20 transition-colors cursor-pointer"
              >
                <Delete01Icon size={14} />
                <span>Clear All</span>
              </button>
            )}
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-2.5 border-t border-[var(--line)] pt-3">
          {/* Search Input */}
          <div className="relative w-full md:w-64">
            <Search01Icon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search library files..."
              className="w-full rounded-lg bg-[var(--surface-sunk)] pl-8 pr-3 py-1.5 font-sans text-xs text-[var(--fg)] placeholder:text-[var(--muted)] border border-[var(--line)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          {/* Kind Filter */}
          <div className="flex items-center gap-1.5 self-start md:self-auto">
            {["all", "video", "audio"].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setSelectedKind(k)}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-bold transition-all cursor-pointer capitalize border",
                  selectedKind === k
                    ? "bg-[var(--accent)] text-white border-[var(--accent)] shadow-xs"
                    : "bg-[var(--surface-sunk)] text-[var(--muted)] hover:text-[var(--fg)] border-[var(--line)]",
                )}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Library Media Cards (Tubemate Style) */}
      {filteredHistory.length === 0 ? (
        <div className="app-card rounded-xl p-10 text-center border-[var(--line)]">
          <Folder01Icon size={36} className="mx-auto text-[var(--muted)] mb-2" />
          <h3 className="font-display font-bold text-sm text-[var(--fg)]">No Media Found</h3>
          <p className="text-xs text-[var(--muted)] mt-1 max-w-sm mx-auto">
            {history.length === 0
              ? "All your downloaded videos, audio extractions, and playlists will appear here."
              : "No media files matched your current search filters."}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredHistory.map((item) => (
            <div
              key={item.id}
              className="app-card rounded-xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5"
            >
              {/* Thumbnail & Info */}
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <div className="relative h-16 w-28 shrink-0 rounded-lg overflow-hidden bg-black/80 border border-[var(--line)] shadow-xs">
                  {item.thumbnail ? (
                    <img src={item.thumbnail} alt={item.title} className="size-full object-cover" />
                  ) : (
                    <div className="flex size-full items-center justify-center text-[var(--muted)]">
                      {item.kind === "audio" ? <MusicNote01Icon size={20} /> : <Video01Icon size={20} />}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-0.5">
                  <h3 className="font-display font-bold text-sm text-[var(--fg)] line-clamp-1">
                    {item.title}
                  </h3>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted)] font-mono">
                    <span className="flex items-center gap-1 font-bold text-[var(--fg-secondary)] capitalize">
                      <PlatformIcon platform={item.platform} size={12} />
                      <span>{item.platform}</span>
                    </span>
                    <span>•</span>
                    {item.fileSizeBytes ? <span>{formatBytes(item.fileSizeBytes)}</span> : null}
                    {item.quality && (
                      <>
                        <span>•</span>
                        <span className="text-[var(--accent)] font-bold">{item.quality}</span>
                      </>
                    )}
                    <span>•</span>
                    <span>{new Date(item.completedAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              {/* Action Cluster (Matching Tubemate style) */}
              <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                <span className="flex items-center gap-1 rounded-md bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-500 border border-emerald-500/20">
                  <CheckmarkCircle02Icon size={13} />
                  <span>Completed</span>
                </span>

                {item.filePath && (
                  <>
                    <button
                      type="button"
                      onClick={() => showItemInFolder(item.filePath)}
                      title="Show in Folder"
                      className="flex size-7 items-center justify-center rounded-lg bg-[var(--surface-sunk)] text-[var(--muted)] hover:text-[var(--fg)] border border-[var(--line)] cursor-pointer"
                    >
                      <Folder01Icon size={14} />
                    </button>

                    {onPreview && (
                      <button
                        type="button"
                        onClick={() => onPreview(item.filePath)}
                        title="Play in App"
                        className="flex size-7 items-center justify-center rounded-lg bg-[var(--surface-sunk)] text-[var(--muted)] hover:text-[var(--accent)] border border-[var(--line)] cursor-pointer"
                      >
                        <PlayIcon size={14} />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={(e) => handleCopyPath(item.filePath, e)}
                      title="Copy file path"
                      className="flex size-7 items-center justify-center rounded-lg bg-[var(--surface-sunk)] text-[var(--muted)] hover:text-[var(--fg)] border border-[var(--line)] cursor-pointer"
                    >
                      <Copy01Icon size={14} />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={(e) => handleRemove(item.id, e)}
                  title="Remove from history"
                  className="flex size-7 items-center justify-center rounded-lg bg-[var(--surface-sunk)] text-[var(--muted)] hover:text-rose-500 border border-[var(--line)] cursor-pointer"
                >
                  <Delete01Icon size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
