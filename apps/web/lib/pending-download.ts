import type { MediaKind } from "@vidyoza/shared";

export interface PendingDownload {
  url: string;
  kind: MediaKind;
  videoQuality: string;
  videoFormat: string;
  audioQuality: string;
  audioFormat: string;
  savedAt: number;
}

const KEY = "vidyoza:pending-download";
/** Anything older than this is a stale tab, not an interrupted download. */
const TTL_MS = 30 * 60 * 1000;

/*
  A download interrupted by the sign-in gate. localStorage rather than
  sessionStorage: OAuth bounces the browser through an external origin and
  some providers return in a fresh tab, which would lose session state.
*/
export function savePendingDownload(pending: Omit<PendingDownload, "savedAt">): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...pending, savedAt: Date.now() }));
  } catch {
    // Storage disabled — the gate still works, it just won't auto-resume.
  }
}

/** Reads and clears the pending download, ignoring stale entries. */
export function takePendingDownload(): PendingDownload | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    localStorage.removeItem(KEY);
    const parsed = JSON.parse(raw) as PendingDownload;
    if (!parsed?.url || Date.now() - parsed.savedAt > TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearPendingDownload(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
