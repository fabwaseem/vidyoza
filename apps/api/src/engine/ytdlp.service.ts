import { Injectable, Logger } from "@nestjs/common";
import type {
  AudioFormat,
  AudioQuality,
  CreateDownloadRequest,
  MediaInfo,
  PlaylistInfo,
  Platform,
  SubtitleTrack,
  VideoFormat,
  VideoQuality,
} from "@vidyoza/shared";
import {
  AUDIO_FORMATS,
  AUDIO_QUALITIES,
  VIDEO_FORMATS,
  detectPlatform,
} from "@vidyoza/shared";
import { ChildProcess, execFile, spawn } from "child_process";
import * as fsSync from "fs";
import { promisify } from "util";
import { AppConfigService } from "../config/app-config.service";
import { BinariesService } from "./binaries.service";
import { EngineProgress, PROGRESS_TEMPLATE, parseProgressLine } from "./progress";

const execFileAsync = promisify(execFile);

export interface SpawnedDownload {
  child: ChildProcess;
  /** Resolves on success, rejects with a friendly error. */
  done: Promise<void>;
}

/** Raw subset of yt-dlp's --dump-json output we rely on. */
interface RawInfo {
  id: string;
  title?: string;
  description?: string;
  thumbnail?: string;
  duration?: number;
  uploader?: string;
  channel?: string;
  uploader_url?: string;
  channel_url?: string;
  view_count?: number;
  like_count?: number;
  comment_count?: number;
  timestamp?: number;
  is_live?: boolean;
  formats?: Array<{ height?: number; vcodec?: string; acodec?: string }>;
  subtitles?: Record<string, Array<{ name?: string }>>;
  automatic_captions?: Record<string, Array<{ name?: string }>>;
}

const AUDIO_QUALITY_ARG: Record<AudioQuality, string> = {
  best: "0",
  high: "2",
  medium: "5",
  low: "7",
};

@Injectable()
export class YtdlpService {
  private readonly logger = new Logger(YtdlpService.name);

  constructor(
    private readonly binaries: BinariesService,
    private readonly config: AppConfigService,
  ) {}

  private baseArgs(): string[] {
    const args = ["--no-playlist", "--no-warnings", "--restrict-filenames"];
    const cookies = this.config.cookiesFile;
    if (cookies && fsSync.existsSync(cookies)) {
      args.push("--cookies", cookies);
    }
    if (this.binaries.ffmpegPath && this.binaries.ffmpegPath !== "ffmpeg") {
      args.push("--ffmpeg-location", this.binaries.ffmpegPath);
    }
    return args;
  }

  private async run(args: string[], timeoutMs = 60_000): Promise<string> {
    await this.binaries.ensureReady();
    try {
      const { stdout } = await execFileAsync(this.binaries.ytdlpPath, args, {
        timeout: timeoutMs,
        maxBuffer: 64 * 1024 * 1024,
        windowsHide: true,
      });
      return stdout;
    } catch (error) {
      throw new Error(friendlyYtdlpError(error));
    }
  }

  async getMediaInfo(url: string): Promise<MediaInfo> {
    const platform = detectPlatform(url);
    const stdout = await this.run([...this.baseArgs(), "--dump-json", "--no-download", url]);
    const raw = JSON.parse(stdout) as RawInfo;
    return this.normalizeInfo(raw, url, platform ?? "youtube");
  }

  async getPlaylistInfo(url: string, limit = 100): Promise<PlaylistInfo> {
    const stdout = await this.run(
      [
        "--dump-single-json",
        "--flat-playlist",
        "--no-download",
        "--playlist-items",
        `1:${limit}`,
        url,
      ],
      120_000,
    );
    const raw = JSON.parse(stdout) as {
      id?: string;
      title?: string;
      entries?: Array<{
        id?: string;
        title?: string;
        url?: string;
        thumbnails?: Array<{ url: string }>;
        duration?: number;
        uploader?: string;
      }>;
    };
    const entries = (raw.entries ?? []).map((e) => ({
      id: e.id ?? "",
      title: e.title ?? "Untitled",
      url: e.url ?? "",
      thumbnail: e.thumbnails?.at(-1)?.url ?? null,
      durationSeconds: e.duration ?? null,
      uploader: e.uploader ?? null,
    }));
    return {
      id: raw.id ?? "",
      title: raw.title ?? "Playlist",
      url,
      entryCount: entries.length,
      entries,
    };
  }

  /**
   * Builds args and spawns a yt-dlp download writing to `outputPath`.
   * Progress is delivered via the `onProgress` callback.
   */
  async spawnDownload(input: {
    url: string;
    request: CreateDownloadRequest;
    outputPath: string;
    onProgress: (p: EngineProgress) => void;
  }): Promise<SpawnedDownload> {
    await this.binaries.ensureReady();
    const args = this.buildDownloadArgs(input.url, input.request, input.outputPath);
    this.logger.debug(`yt-dlp ${args.join(" ")}`);

    const child = spawn(this.binaries.ytdlpPath, args, { windowsHide: true });

    const done = new Promise<void>((resolve, reject) => {
      let stderrTail = "";

      child.stdout?.on("data", (data: Buffer) => {
        for (const line of data.toString().split(/\r?\n/)) {
          const progress = parseProgressLine(line);
          if (progress) input.onProgress(progress);
        }
      });

      child.stderr?.on("data", (data: Buffer) => {
        stderrTail = (stderrTail + data.toString()).slice(-4000);
      });

      child.on("error", (err) => reject(new Error(friendlyYtdlpError(err))));

      child.on("close", (code, signal) => {
        if (signal === "SIGTERM" || signal === "SIGKILL") {
          reject(new CancelledError());
        } else if (code === 0) {
          resolve();
        } else {
          reject(new Error(friendlyYtdlpError(new Error(stderrTail || `exit code ${code}`))));
        }
      });
    });

    return { child, done };
  }

  private buildDownloadArgs(
    url: string,
    request: CreateDownloadRequest,
    outputPath: string,
  ): string[] {
    const args = [
      ...this.baseArgs(),
      "--newline",
      "--progress-template",
      PROGRESS_TEMPLATE,
      "--force-overwrites",
      "-o",
      outputPath,
    ];

    if (request.kind === "audio") {
      const format = (request.format as AudioFormat) ?? "mp3";
      const quality = (request.quality as AudioQuality) ?? "best";
      args.push(
        "-f",
        "bestaudio/best",
        "-x",
        "--audio-format",
        AUDIO_FORMATS.includes(format) ? format : "mp3",
        "--audio-quality",
        AUDIO_QUALITY_ARG[quality] ?? "0",
      );
      if (request.embedThumbnail) args.push("--embed-thumbnail", "--add-metadata");
    } else {
      const format = (request.format as VideoFormat) ?? "mp4";
      const quality = (request.quality as VideoQuality) ?? "highest";
      args.push(
        "-f",
        videoFormatSelector(quality),
        "--merge-output-format",
        VIDEO_FORMATS.includes(format) ? format : "mp4",
      );
      if (request.embedSubtitles) {
        args.push("--embed-subs", "--sub-langs", request.subtitleLang || "en.*,en");
      }
    }

    if (request.clipStart != null || request.clipEnd != null) {
      const start = formatClipTime(request.clipStart ?? 0);
      const end = request.clipEnd != null ? formatClipTime(request.clipEnd) : "inf";
      args.push("--download-sections", `*${start}-${end}`, "--force-keyframes-at-cuts");
    }

    args.push(url);
    return args;
  }

  private normalizeInfo(raw: RawInfo, url: string, platform: Platform): MediaInfo {
    const heights = new Set<number>();
    for (const f of raw.formats ?? []) {
      if (f.height && f.vcodec && f.vcodec !== "none") heights.add(f.height);
    }
    const videoQualities = [...heights]
      .sort((a, b) => b - a)
      .map((h) => `${h}p`)
      .filter((q): q is VideoQuality =>
        ["2160p", "1440p", "1080p", "720p", "480p", "360p", "240p", "144p"].includes(q),
      );

    const subtitles: SubtitleTrack[] = [];
    for (const [lang, tracks] of Object.entries(raw.subtitles ?? {})) {
      subtitles.push({ lang, name: tracks[0]?.name ?? lang, auto: false });
    }

    return {
      id: raw.id,
      platform,
      url,
      title: raw.title || `${platform} media`,
      description: raw.description ?? "",
      thumbnail: raw.thumbnail ?? null,
      durationSeconds: raw.duration ?? null,
      uploader: raw.uploader ?? raw.channel ?? null,
      uploaderUrl: raw.uploader_url ?? raw.channel_url ?? null,
      viewCount: raw.view_count ?? null,
      likeCount: raw.like_count ?? null,
      commentCount: raw.comment_count ?? null,
      uploadedAt: raw.timestamp ? new Date(raw.timestamp * 1000).toISOString() : null,
      isLive: Boolean(raw.is_live),
      qualities: {
        video: videoQualities.length
          ? (["highest", ...videoQualities, "lowest"] as VideoQuality[])
          : (["highest", "1080p", "720p", "480p", "360p", "lowest"] as VideoQuality[]),
        audio: [...AUDIO_QUALITIES],
      },
      formats: {
        video: [...VIDEO_FORMATS],
        audio: [...AUDIO_FORMATS],
      },
      subtitles,
    };
  }
}

export class CancelledError extends Error {
  constructor() {
    super("Download cancelled");
    this.name = "CancelledError";
  }
}

function videoFormatSelector(quality: VideoQuality): string {
  if (quality === "highest") return "bestvideo*+bestaudio/best";
  if (quality === "lowest") return "worstvideo*+worstaudio/worst";
  const height = parseInt(quality, 10);
  return `bestvideo[height<=${height}]+bestaudio/best[height<=${height}]/best`;
}

function formatClipTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${sec
    .toString()
    .padStart(2, "0")}`;
}

/** Maps raw yt-dlp stderr onto a human-readable message. */
export function friendlyYtdlpError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();

  if (lower.includes("unsupported url")) return "This URL is not supported.";
  if (lower.includes("video unavailable")) return "This video is unavailable or has been removed.";
  if (lower.includes("private video") || lower.includes("this video is private"))
    return "This video is private.";
  if (lower.includes("sign in to confirm your age") || lower.includes("age-restricted"))
    return "This video is age-restricted and cannot be downloaded.";
  if (lower.includes("requested format is not available"))
    return "The requested quality/format is not available for this media.";
  if (lower.includes("geo restricted") || lower.includes("not available in your country"))
    return "This media is geo-restricted.";
  if (lower.includes("timed out") || lower.includes("timeout"))
    return "The request to the platform timed out. Please try again.";
  if (lower.includes("login required") || lower.includes("rate-limit") || lower.includes("429"))
    return "The platform is rate-limiting requests right now. Please try again later.";
  if (lower.includes("live event") || lower.includes("is live"))
    return "Live streams cannot be downloaded until they finish.";

  const errLine = raw
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.startsWith("ERROR:"))
    .at(-1);
  if (errLine) return errLine.replace(/^ERROR:\s*(\[[^\]]+\]\s*)?/, "").trim() || "Download failed.";
  return "Download failed. Please check the URL and try again.";
}
