import { useState, useEffect } from "react";
import {
  HelpCircleIcon,
  CheckmarkCircle02Icon,
  Shield01Icon,
  Link01Icon,
} from "hugeicons-react";
import { getBinaryStatus } from "@/lib/api";
import type { BinaryStatus } from "../../../../main/engine/binaries";

export function HelpView() {
  const [binaryStatus, setBinaryStatus] = useState<BinaryStatus | null>(null);

  useEffect(() => {
    getBinaryStatus().then(setBinaryStatus).catch(console.error);
  }, []);

  return (
    <div className="space-y-3.5 max-w-4xl pb-6 select-none">
      {/* 1. Header */}
      <div className="app-card rounded-xl p-4">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
            <HelpCircleIcon size={20} />
          </div>
          <div>
            <h1 className="font-display font-bold text-lg text-[var(--fg)]">
              Help & System Diagnostics
            </h1>
            <p className="text-xs text-[var(--muted)]">
              Vidyoza Desktop Studio runtime info and supported features
            </p>
          </div>
        </div>
      </div>

      {/* 2. Runtime Status */}
      <div className="app-card rounded-xl p-4 space-y-3">
        <h3 className="font-display font-bold text-sm text-[var(--fg)] flex items-center gap-2">
          <Shield01Icon size={15} className="text-emerald-500" />
          <span>Vidyoza Processing Engine Runtimes</span>
        </h3>

        {/* Unified Vidyoza Processing Engine Card */}
        <div className="rounded-lg bg-[var(--surface-sunk)] p-3 border border-[var(--line)] space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-display font-bold text-xs text-[var(--fg)]">Vidyoza Processing Engine</span>
            <span
              className={`flex items-center gap-1 text-xs font-mono font-bold ${
                binaryStatus?.ready ? "text-emerald-500" : "text-amber-500"
              }`}
            >
              <CheckmarkCircle02Icon size={13} />
              <span>{binaryStatus?.ready ? "Ready & Operational" : "Initializing"}</span>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-[var(--fg-secondary)]">
            <span>
              Build: <span className="font-bold text-[var(--fg)]">{binaryStatus?.ytdlp.version ? `v${binaryStatus.ytdlp.version}` : "v2.0"}</span>
            </span>
            <span>•</span>
            <span className="text-[var(--muted)]">High-Speed Stream Extraction & Media Multiplexing</span>
          </div>
        </div>
      </div>

      {/* 3. Supported Formats & Capabilities */}
      <div className="app-card rounded-xl p-4 space-y-2.5">
        <h3 className="font-display font-bold text-sm text-[var(--fg)] flex items-center gap-2">
          <Link01Icon size={15} className="text-[var(--accent)]" />
          <span>Supported Formats & Sites</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="rounded-lg bg-[var(--surface-sunk)] p-2.5 border border-[var(--line)] space-y-0.5">
            <div className="font-bold text-[var(--fg)]">Video Streams</div>
            <div className="text-[var(--muted)] font-mono text-[11px]">4K, 2K, 1080p, 720p, 480p (MP4, MKV, WebM)</div>
          </div>

          <div className="rounded-lg bg-[var(--surface-sunk)] p-2.5 border border-[var(--line)] space-y-0.5">
            <div className="font-bold text-[var(--fg)]">Audio Extraction</div>
            <div className="text-[var(--muted)] font-mono text-[11px]">320kbps MP3, M4A, Lossless FLAC, WAV, OPUS</div>
          </div>

          <div className="rounded-lg bg-[var(--surface-sunk)] p-2.5 border border-[var(--line)] space-y-0.5">
            <div className="font-bold text-[var(--fg)]">Playlists & Channels</div>
            <div className="text-[var(--muted)] font-mono text-[11px]">Batch downloads, tab filtering, auto-tagging</div>
          </div>
        </div>
      </div>
    </div>
  );
}
