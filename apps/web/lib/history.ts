import type { DownloadJob } from "@vidyoza/shared";

const KEY = "vidyoza:history:v2";
const MAX_ITEMS = 50;

export interface HistoryItem {
  id: string;
  title: string;
  platform: string;
  kind: string;
  quality: string | null;
  format: string | null;
  thumbnail: string | null;
  fileUrl: string | null;
  filename: string | null;
  completedAt: string;
}

export function readHistory(): HistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as HistoryItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addToHistory(job: DownloadJob): void {
  if (typeof window === "undefined") return;
  const item: HistoryItem = {
    id: job.id,
    title: job.title ?? "Untitled",
    platform: job.platform,
    kind: job.kind,
    quality: job.quality,
    format: job.format,
    thumbnail: job.thumbnail,
    fileUrl: job.fileUrl,
    filename: job.filename,
    completedAt: job.completedAt ?? new Date().toISOString(),
  };
  const items = [item, ...readHistory().filter((h) => h.id !== job.id)].slice(0, MAX_ITEMS);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    // storage full/blocked — history is best-effort
  }
}

export function clearHistory(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEY);
}
