/** yt-dlp --progress-template producing easily parseable lines. */
export const PROGRESS_TEMPLATE =
  "VZPROG|%(progress.downloaded_bytes)s|%(progress.total_bytes)s|%(progress.total_bytes_estimate)s|%(progress.speed)s|%(progress.eta)s";

export interface EngineProgress {
  downloadedBytes: number;
  totalBytes: number;
  speed: number;
  eta: number;
  percentage: number;
}

function num(value: string): number {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

/** Parses a VZPROG line; returns null for unrelated output. */
export function parseProgressLine(line: string): EngineProgress | null {
  const idx = line.indexOf("VZPROG|");
  if (idx === -1) return null;
  const parts = line.slice(idx).trim().split("|");
  if (parts.length < 6) return null;

  const downloadedBytes = num(parts[1]);
  const totalBytes = num(parts[2]) || num(parts[3]);
  const speed = num(parts[4]);
  const eta = num(parts[5]);
  const percentage =
    totalBytes > 0 ? Math.min(100, Math.round((downloadedBytes / totalBytes) * 1000) / 10) : 0;

  return { downloadedBytes, totalBytes, speed, eta, percentage };
}
