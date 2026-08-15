import { useState, useEffect } from "react";
import {
  Scissor01Icon,
  SubtitleIcon,
  Tag01Icon,
  SquareIcon,
  Tick01Icon,
} from "hugeicons-react";
import type { MediaInfo } from "@vidyoza/shared";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import { cn, formatDuration } from "@/lib/utils";

interface AdvancedOptionsPanelProps {
  media: MediaInfo;
  kind: "video" | "audio";
  // Trimming
  enableClip: boolean;
  onToggleClip: (enabled: boolean) => void;
  clipStart: number;
  onChangeClipStart: (sec: number) => void;
  clipEnd: number;
  onChangeClipEnd: (sec: number) => void;
  // Subtitles
  embedSubtitles: boolean;
  onToggleSubtitles: (enabled: boolean) => void;
  subtitleLang: string;
  onChangeSubtitleLang: (lang: string) => void;
  // Metadata & Chapters
  embedMetadata: boolean;
  onToggleMetadata: (enabled: boolean) => void;
  embedChapters: boolean;
  onToggleChapters: (enabled: boolean) => void;
  embedThumbnail: boolean;
  onToggleThumbnail: (enabled: boolean) => void;
}

// Convert seconds into HH:MM:SS or MM:SS string
function secondsToTimeString(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

// Parse HH:MM:SS or MM:SS or SS string into seconds
function timeStringToSeconds(val: string): number {
  const parts = val.trim().split(":").map(Number);
  if (parts.some(isNaN)) return 0;
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 1) {
    return parts[0];
  }
  return 0;
}

export function AdvancedOptionsPanel({
  media,
  kind,
  enableClip,
  onToggleClip,
  clipStart,
  onChangeClipStart,
  clipEnd,
  onChangeClipEnd,
  embedSubtitles,
  onToggleSubtitles,
  subtitleLang,
  onChangeSubtitleLang,
  embedMetadata,
  onToggleMetadata,
  embedChapters,
  onToggleChapters,
  embedThumbnail,
  onToggleThumbnail,
}: AdvancedOptionsPanelProps) {
  const totalDuration = media.durationSeconds || 300;

  const [startStr, setStartStr] = useState(() => secondsToTimeString(clipStart));
  const [endStr, setEndStr] = useState(() => secondsToTimeString(clipEnd));

  useEffect(() => {
    setStartStr(secondsToTimeString(clipStart));
  }, [clipStart]);

  useEffect(() => {
    setEndStr(secondsToTimeString(clipEnd));
  }, [clipEnd]);

  const handleStartBlur = () => {
    const parsed = timeStringToSeconds(startStr);
    const valid = Math.max(0, Math.min(parsed, clipEnd - 1));
    onChangeClipStart(valid);
    setStartStr(secondsToTimeString(valid));
  };

  const handleEndBlur = () => {
    const parsed = timeStringToSeconds(endStr);
    const valid = Math.min(totalDuration, Math.max(parsed, clipStart + 1));
    onChangeClipEnd(valid);
    setEndStr(secondsToTimeString(valid));
  };

  const selectedClipDuration = Math.max(0, clipEnd - clipStart);

  // Subtitle options
  const subtitleOptions = media.subtitles.map((s) => ({
    value: s.lang,
    label: s.name,
    badge: s.auto ? "Auto" : "Official",
  }));

  return (
    <div className="space-y-4 pt-3.5 border-t border-[var(--line)] select-none">
      {/* 1. Precision Time Range & Clip Trimmer */}
      <div className="rounded-xl bg-[var(--surface-sunk)] p-3.5 border border-[var(--line)] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex size-7 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/30">
              <Scissor01Icon size={14} />
            </div>
            <div>
              <h4 className="font-display font-bold text-xs text-[var(--fg)]">
                Video Section Trimmer
              </h4>
              <p className="text-[10px] text-[var(--muted)]">
                Download a specific segment instead of the full video
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onToggleClip(!enableClip)}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition-all cursor-pointer border",
              enableClip
                ? "bg-[var(--accent)] text-white border-[var(--accent)] shadow-2xs"
                : "bg-[var(--surface)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--fg)]",
            )}
          >
            {enableClip ? <Tick01Icon size={12} /> : <SquareIcon size={12} />}
            <span>{enableClip ? "Enabled" : "Enable Trimmer"}</span>
          </button>
        </div>

        {enableClip && (
          <div className="space-y-3 pt-2 border-t border-[var(--line)]">
            {/* Quick Presets Strip */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-mono text-[var(--muted)] mr-1">Presets:</span>
              <button
                type="button"
                onClick={() => {
                  onChangeClipStart(0);
                  onChangeClipEnd(totalDuration);
                }}
                className="rounded-md bg-[var(--surface)] px-2 py-0.5 text-[10px] font-mono font-bold text-[var(--fg)] hover:text-[var(--accent)] border border-[var(--line)] cursor-pointer"
              >
                Full Video
              </button>
              {totalDuration >= 30 && (
                <button
                  type="button"
                  onClick={() => {
                    onChangeClipStart(0);
                    onChangeClipEnd(30);
                  }}
                  className="rounded-md bg-[var(--surface)] px-2 py-0.5 text-[10px] font-mono font-bold text-[var(--fg)] hover:text-[var(--accent)] border border-[var(--line)] cursor-pointer"
                >
                  0-30s Clip
                </button>
              )}
              {totalDuration >= 60 && (
                <button
                  type="button"
                  onClick={() => {
                    onChangeClipStart(0);
                    onChangeClipEnd(60);
                  }}
                  className="rounded-md bg-[var(--surface)] px-2 py-0.5 text-[10px] font-mono font-bold text-[var(--fg)] hover:text-[var(--accent)] border border-[var(--line)] cursor-pointer"
                >
                  0-60s Short
                </button>
              )}
              {totalDuration >= 300 && (
                <button
                  type="button"
                  onClick={() => {
                    onChangeClipStart(0);
                    onChangeClipEnd(300);
                  }}
                  className="rounded-md bg-[var(--surface)] px-2 py-0.5 text-[10px] font-mono font-bold text-[var(--fg)] hover:text-[var(--accent)] border border-[var(--line)] cursor-pointer"
                >
                  First 5 Mins
                </button>
              )}
            </div>

            {/* Inputs & Visual Range Scrubber */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              {/* Start Time Input */}
              <div className="space-y-1">
                <label className="text-[10px] font-mono text-[var(--muted)] flex justify-between">
                  <span>Start Time (MM:SS)</span>
                  <span className="text-[var(--accent)]">{secondsToTimeString(clipStart)}</span>
                </label>
                <input
                  type="text"
                  value={startStr}
                  onChange={(e) => setStartStr(e.target.value)}
                  onBlur={handleStartBlur}
                  className="w-full rounded-lg bg-[var(--surface)] px-3 py-1.5 text-xs font-mono font-bold text-[var(--fg)] border border-[var(--line)] focus:border-[var(--accent)] focus:outline-none"
                  placeholder="00:00"
                />
              </div>

              {/* End Time Input */}
              <div className="space-y-1">
                <label className="text-[10px] font-mono text-[var(--muted)] flex justify-between">
                  <span>End Time (MM:SS)</span>
                  <span className="text-[var(--accent)]">{secondsToTimeString(clipEnd)}</span>
                </label>
                <input
                  type="text"
                  value={endStr}
                  onChange={(e) => setEndStr(e.target.value)}
                  onBlur={handleEndBlur}
                  className="w-full rounded-lg bg-[var(--surface)] px-3 py-1.5 text-xs font-mono font-bold text-[var(--fg)] border border-[var(--line)] focus:border-[var(--accent)] focus:outline-none"
                  placeholder="00:00"
                />
              </div>
            </div>

            {/* Timeline Duration Chip */}
            <div className="flex items-center justify-between rounded-lg bg-[var(--surface)] p-2 px-3 border border-[var(--line)] font-mono text-xs">
              <span className="text-[var(--muted)]">Selected Clip Length:</span>
              <span className="font-bold text-[var(--accent)]">
                {formatDuration(selectedClipDuration)}
                <span className="text-[var(--muted)] font-normal ml-1">
                  / Total {formatDuration(totalDuration)}
                </span>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 2. Subtitles & Captions (When Video Mode) */}
      {kind === "video" && media.subtitles.length > 0 && (
        <div className="rounded-xl bg-[var(--surface-sunk)] p-3.5 border border-[var(--line)] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex size-7 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/30">
                <SubtitleIcon size={14} />
              </div>
              <div>
                <h4 className="font-display font-bold text-xs text-[var(--fg)]">
                  Subtitles & Closed Captions
                </h4>
                <p className="text-[10px] text-[var(--muted)]">
                  {media.subtitles.length} subtitle tracks detected for this media
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onToggleSubtitles(!embedSubtitles)}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition-all cursor-pointer border",
                embedSubtitles
                  ? "bg-[var(--accent)] text-white border-[var(--accent)] shadow-2xs"
                  : "bg-[var(--surface)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--fg)]",
              )}
            >
              {embedSubtitles ? <Tick01Icon size={12} /> : <SquareIcon size={12} />}
              <span>{embedSubtitles ? "Enabled" : "Embed Subtitles"}</span>
            </button>
          </div>

          {embedSubtitles && (
            <div className="pt-2 border-t border-[var(--line)] flex items-center justify-between gap-3">
              <span className="text-xs text-[var(--muted)] font-mono">Select Language:</span>
              <CustomDropdown
                label="Language"
                value={subtitleLang}
                options={subtitleOptions}
                onChange={(val) => onChangeSubtitleLang(val)}
              />
            </div>
          )}
        </div>
      )}

      {/* 3. Media Metadata, Chapters & Artwork Suite */}
      <div className="rounded-xl bg-[var(--surface-sunk)] p-3.5 border border-[var(--line)] space-y-3">
        <h4 className="font-display font-bold text-xs text-[var(--fg)] flex items-center gap-1.5">
          <Tag01Icon size={14} className="text-[var(--accent)]" />
          <span>Metadata & Container Enhancements</span>
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {/* Metadata Toggle */}
          <button
            type="button"
            onClick={() => onToggleMetadata(!embedMetadata)}
            className={cn(
              "flex items-center gap-2 rounded-lg p-2 px-3 text-xs font-semibold transition-all cursor-pointer border text-left",
              embedMetadata
                ? "bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/30 font-bold"
                : "bg-[var(--surface)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--fg)]",
            )}
          >
            {embedMetadata ? <Tick01Icon size={14} /> : <SquareIcon size={14} />}
            <div>
              <div className="text-xs">ID3 / MP4 Tags</div>
              <div className="text-[9px] text-[var(--muted)] font-normal">Artist, title, year</div>
            </div>
          </button>

          {/* Chapters Toggle */}
          <button
            type="button"
            onClick={() => onToggleChapters(!embedChapters)}
            className={cn(
              "flex items-center gap-2 rounded-lg p-2 px-3 text-xs font-semibold transition-all cursor-pointer border text-left",
              embedChapters
                ? "bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/30 font-bold"
                : "bg-[var(--surface)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--fg)]",
            )}
          >
            {embedChapters ? <Tick01Icon size={14} /> : <SquareIcon size={14} />}
            <div>
              <div className="text-xs">Video Chapters</div>
              <div className="text-[9px] text-[var(--muted)] font-normal">Keyframe markers</div>
            </div>
          </button>

          {/* Artwork Toggle */}
          <button
            type="button"
            onClick={() => onToggleThumbnail(!embedThumbnail)}
            className={cn(
              "flex items-center gap-2 rounded-lg p-2 px-3 text-xs font-semibold transition-all cursor-pointer border text-left",
              embedThumbnail
                ? "bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/30 font-bold"
                : "bg-[var(--surface)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--fg)]",
            )}
          >
            {embedThumbnail ? <Tick01Icon size={14} /> : <SquareIcon size={14} />}
            <div>
              <div className="text-xs">Cover Artwork</div>
              <div className="text-[9px] text-[var(--muted)] font-normal">Embed HD thumbnail</div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
