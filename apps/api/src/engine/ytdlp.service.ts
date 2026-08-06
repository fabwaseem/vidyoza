import { Injectable, Logger } from "@nestjs/common";
import type {
  AudioFormat,
  AudioQuality,
  ChannelTab,
  CollectionEntry,
  CollectionInfo,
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
import {
  EngineProgress,
  PROGRESS_TEMPLATE,
  ProgressAggregator,
  parseProgressLine,
} from "./progress";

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

interface RawThumb {
  url?: string;
  width?: number;
  height?: number;
  preference?: number;
}

/** Flat-playlist entry — a listing row, not a full extraction. */
interface RawEntry {
  id?: string;
  title?: string;
  url?: string;
  duration?: number;
  view_count?: number;
  thumbnails?: RawThumb[];
  live_status?: string;
  availability?: string;
  channel?: string;
  uploader?: string;
  ie_key?: string;
}

interface RawCollection {
  id?: string;
  title?: string;
  channel?: string;
  uploader?: string;
  channel_url?: string;
  uploader_url?: string;
  channel_follower_count?: number;
  playlist_count?: number;
  thumbnails?: RawThumb[];
  entries?: RawEntry[];
}

/** Largest thumbnail available; flat listings order them small to large. */
function bestThumbnail(thumbs: RawThumb[] | undefined): string | null {
  if (!thumbs?.length) return null;
  let best: RawThumb | null = null;
  for (const t of thumbs) {
    if (!t?.url) continue;
    if (!best || (t.width ?? 0) >= (best.width ?? 0)) best = t;
  }
  return best?.url ?? null;
}

/**
 * Titles like "[Private video]" are how YouTube reports entries it will not
 * serve. They stay in the list — a gap in a numbered playlist is more
 * confusing than a row that says why it cannot be downloaded.
 */
const UNAVAILABLE_TITLE = /^\[(private|deleted|unavailable)\s+video\]$/i;

function normalizeEntry(entry: RawEntry, parent: RawCollection): CollectionEntry {
  const id = entry.id ?? "";
  const title = entry.title?.trim() || "Untitled";
  const live = entry.live_status;
  const unavailable =
    UNAVAILABLE_TITLE.test(title) ||
    (entry.availability != null &&
      entry.availability !== "public" &&
      entry.availability !== "unlisted");

  return {
    id,
    title,
    url: entry.url ?? (id ? `https://www.youtube.com/watch?v=${id}` : ""),
    thumbnail:
      bestThumbnail(entry.thumbnails) ??
      (id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null),
    durationSeconds: typeof entry.duration === "number" ? entry.duration : null,
    viewCount: typeof entry.view_count === "number" ? entry.view_count : null,
    isLive: live === "is_live" || live === "is_upcoming",
    unavailable,
  };
}

const AUDIO_QUALITY_ARG: Record<AudioQuality, string> = {
  best: "0",
  high: "2",
  medium: "5",
  low: "7",
};

const INFO_CACHE_MAX = 500;

@Injectable()
export class YtdlpService {
  private readonly logger = new Logger(YtdlpService.name);

  /**
   * TTL cache for media info keyed by URL, storing promises so concurrent
   * requests share one extraction. Extraction costs seconds of subprocess
   * time; the paste → download flow alone hits it twice for the same URL.
   */
  private readonly infoCache = new Map<string, { promise: Promise<MediaInfo>; expires: number }>();

  constructor(
    private readonly binaries: BinariesService,
    private readonly config: AppConfigService,
  ) {}

  private baseArgs({ playlist = false }: { playlist?: boolean } = {}): string[] {
    const args = [
      playlist ? "--yes-playlist" : "--no-playlist",
      "--no-warnings",
      "--restrict-filenames",
      // Fail fast on dead sockets and retry transient network errors instead
      // of hanging — datacenter networks flake more than home connections.
      "--socket-timeout",
      "15",
      "--retries",
      "3",
      "--fragment-retries",
      "5",
    ];
    // Solves YouTube's `n` challenge. Without it YouTube returns storyboards
    // only and reports a bot check — see BinariesService.resolveJsRuntime.
    if (this.binaries.jsRuntime) {
      args.push("--js-runtimes", this.binaries.jsRuntime);
    }
    const cookies = this.binaries.cookiesPath;
    if (cookies && fsSync.existsSync(cookies)) {
      args.push("--cookies", cookies);
    }
    if (this.config.ytdlpProxy) {
      args.push("--proxy", this.config.ytdlpProxy);
    }
    if (this.config.ytdlpForceIpv4) {
      args.push("--force-ipv4");
    }
    if (this.binaries.ffmpegPath && this.binaries.ffmpegPath !== "ffmpeg") {
      args.push("--ffmpeg-location", this.binaries.ffmpegPath);
    }
    // Operator-tuned extras last so they can override our defaults
    // (e.g. --extractor-args "youtube:player_client=web_safari").
    args.push(...this.config.ytdlpExtraArgs);
    return args;
  }

  private async run(args: string[], timeoutMs = 60_000): Promise<string> {
    await this.binaries.ensureReady();
    const inv = this.binaries.ytdlp;
    try {
      const { stdout } = await execFileAsync(inv.command, [...inv.argsPrefix, ...args], {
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
    const ttl = this.config.mediaCacheTtlMs;
    if (ttl <= 0) return this.extractInfo(url);

    const now = Date.now();
    const hit = this.infoCache.get(url);
    if (hit && hit.expires > now) return hit.promise;

    const promise = this.extractInfo(url);
    // Never cache failures — transient platform errors must stay retryable.
    promise.catch(() => this.infoCache.delete(url));

    if (this.infoCache.size >= INFO_CACHE_MAX) {
      const oldest = this.infoCache.keys().next().value;
      if (oldest !== undefined) this.infoCache.delete(oldest);
    }
    this.infoCache.set(url, { promise, expires: now + ttl });
    return promise;
  }

  private async extractInfo(url: string): Promise<MediaInfo> {
    const platform = detectPlatform(url);
    const stdout = await this.run([...this.baseArgs(), "--dump-json", "--no-download", url]);
    const raw = JSON.parse(stdout) as RawInfo;
    return this.normalizeInfo(raw, url, platform ?? "youtube");
  }

  /**
   * Lists one page of a playlist or channel.
   *
   * `--flat-playlist` is the whole trick: yt-dlp returns the listing straight
   * from the tab's paging API, so 100 entries cost one process and ~2s instead
   * of 100 extractions. It still carries title, duration, view count and
   * thumbnails — everything the listing UI shows. Formats are resolved later,
   * per video, only for the ones actually downloaded.
   */
  async getCollectionInfo(input: {
    /** Already normalized: channels must name a tab. */
    url: string;
    sourceUrl: string;
    kind: "playlist" | "channel";
    tab: ChannelTab | null;
    offset: number;
    limit: number;
  }): Promise<CollectionInfo> {
    const { url, sourceUrl, kind, tab, offset, limit } = input;
    // Ask for one extra entry: if it comes back there is another page, which
    // saves a second request just to discover the list is exhausted.
    const end = offset + limit;
    const stdout = await this.run(
      [
        ...this.baseArgs({ playlist: true }),
        "--dump-single-json",
        "--flat-playlist",
        "--no-download",
        "--playlist-items",
        `${offset}:${end}`,
        url,
      ],
      180_000,
    );

    const raw = JSON.parse(stdout) as RawCollection;
    const all = raw.entries ?? [];
    const hasMore = all.length > limit;
    const page = hasMore ? all.slice(0, limit) : all;

    return {
      kind,
      id: raw.id ?? "",
      title: raw.title ?? (kind === "channel" ? "Channel" : "Playlist"),
      url,
      sourceUrl,
      uploader: raw.channel ?? raw.uploader ?? null,
      uploaderUrl: raw.channel_url ?? raw.uploader_url ?? null,
      thumbnail: bestThumbnail(raw.thumbnails) ?? null,
      followerCount: raw.channel_follower_count ?? null,
      totalCount: raw.playlist_count ?? null,
      tab,
      offset,
      limit,
      hasMore,
      entries: page.map((e) => normalizeEntry(e, raw)),
    };
  }

  async getPlaylistInfo(url: string, limit = 100): Promise<PlaylistInfo> {
    const stdout = await this.run(
      [
        // Playlists need the same cookies/proxy/JS-runtime hardening as single
        // videos — the bot check applies to playlist pages too.
        ...this.baseArgs({ playlist: true }),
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
    const inv = this.binaries.ytdlp;
    const args = this.buildDownloadArgs(input.url, input.request, input.outputPath);
    this.logger.debug(`yt-dlp ${args.join(" ")}`);

    const child = spawn(inv.command, [...inv.argsPrefix, ...args], { windowsHide: true });

    const done = new Promise<void>((resolve, reject) => {
      let stderrTail = "";
      // Video and audio arrive as separate passes; present them as one bar.
      const aggregate = new ProgressAggregator();

      child.stdout?.on("data", (data: Buffer) => {
        for (const line of data.toString().split(/\r?\n/)) {
          const progress = parseProgressLine(line);
          if (progress) input.onProgress(aggregate.push(progress));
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
      // Parallel fragment fetching — the single biggest download speed win
      // for HLS/DASH sources.
      "--concurrent-fragments",
      String(this.config.ytdlpConcurrentFragments),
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

  // A missing JS runtime produces both of these, and it is by far the more
  // common cause — check it before blaming the IP, so operators are not sent
  // hunting for cookies and proxies over a missing dependency.
  if (lower.includes("n challenge") || lower.includes("no supported javascript runtime"))
    return "The download engine is missing a JavaScript runtime, so the platform withheld every playable format. Install deno (or run the API on Node 22+) — see YTDLP_JS_RUNTIME.";
  if (lower.includes("not a bot") || lower.includes("sign in to confirm"))
    return "The platform is blocking automated access. This is usually a missing JavaScript runtime on the server (check /health → jsRuntime); if one is present, provide logged-in cookies (COOKIES_FILE / COOKIES_B64) or route through a residential proxy (YTDLP_PROXY).";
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
