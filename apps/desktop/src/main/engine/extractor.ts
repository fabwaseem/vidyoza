import { execFile } from "child_process";
import { promisify } from "util";
import type {
  ChannelTab,
  CollectionEntry,
  CollectionInfo,
  MediaInfo,
  Platform,
  SubtitleTrack,
  VideoQuality,
} from "@vidyoza/shared";
import {
  AUDIO_FORMATS,
  AUDIO_QUALITIES,
  VIDEO_FORMATS,
  VIDEO_QUALITIES,
  detectPlatform,
  detectUrlKind,
  normalizeCollectionUrl,
} from "@vidyoza/shared";
import { BinariesService } from "./binaries";
import { StorageService } from "../store/storage";

const execFileAsync = promisify(execFile);

interface RawFormat {
  format_id?: string;
  height?: number;
  ext?: string;
  vcodec?: string;
  acodec?: string;
}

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
  upload_date?: string;
  is_live?: boolean;
  formats?: RawFormat[];
  subtitles?: Record<string, Array<{ name?: string; ext?: string }>>;
  automatic_captions?: Record<string, Array<{ name?: string; ext?: string }>>;
  entries?: RawInfo[];
  _type?: string;
}

interface RawFlatEntry {
  id?: string;
  title?: string;
  url?: string;
  duration?: number;
  view_count?: number;
  thumbnails?: Array<{ url?: string }>;
  live_status?: string;
  availability?: string;
  channel?: string;
  uploader?: string;
}

interface RawFlatCollection {
  id?: string;
  title?: string;
  channel?: string;
  uploader?: string;
  channel_url?: string;
  uploader_url?: string;
  channel_follower_count?: number;
  playlist_count?: number;
  thumbnails?: Array<{ url?: string }>;
  entries?: RawFlatEntry[];
}

export class ExtractorService {
  private static instance: ExtractorService;

  public static getInstance(): ExtractorService {
    if (!ExtractorService.instance) {
      ExtractorService.instance = new ExtractorService();
    }
    return ExtractorService.instance;
  }

  private getBaseArgs(): string[] {
    const args = [
      "--no-warnings",
      "--no-check-certificates",
      "--prefer-free-formats",
      "--force-ipv4",
      "--extractor-args",
      "youtube:player_client=web,android",
      "--extractor-args",
      "youtubetab:approximate_date",
      "--user-agent",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
    ];

    const cookiesPath = StorageService.getInstance().getSettings().cookiesPath;
    if (cookiesPath) {
      args.push("--cookies", cookiesPath);
    }

    const ffmpegPath = BinariesService.getInstance().getFfmpegPath();
    if (ffmpegPath) {
      args.push("--ffmpeg-location", ffmpegPath);
    }

    return args;
  }

  public async getMediaInfo(url: string): Promise<MediaInfo> {
    const ytdlpPath = BinariesService.getInstance().getYtDlpPath();
    const platform = detectPlatform(url) || "youtube";

    const args = [
      ...this.getBaseArgs(),
      "--dump-json",
      "--no-playlist",
      url.trim(),
    ];

    try {
      const { stdout } = await execFileAsync(ytdlpPath, args, {
        maxBuffer: 50 * 1024 * 1024,
        env: process.env,
      });

      const raw = JSON.parse(stdout.trim()) as RawInfo;
      return this.normalizeMediaInfo(raw, url, platform);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("[Extractor] getMediaInfo failed:", msg);
      throw new Error(this.friendlyErrorMessage(msg));
    }
  }

  public async getCollection(params: {
    url: string;
    tab?: ChannelTab | null;
    offset?: number;
    limit?: number;
  }): Promise<CollectionInfo> {
    const ytdlpPath = BinariesService.getInstance().getYtDlpPath();
    const normalizedUrl = normalizeCollectionUrl(params.url, params.tab ?? "videos");
    const kind = detectUrlKind(params.url) === "channel" ? "channel" : "playlist";

    const args = [
      ...this.getBaseArgs(),
      "--flat-playlist",
      "--dump-single-json",
      "--yes-playlist",
      normalizedUrl,
    ];

    try {
      const { stdout } = await execFileAsync(ytdlpPath, args, {
        maxBuffer: 100 * 1024 * 1024,
        env: process.env,
      });

      const raw = JSON.parse(stdout.trim()) as RawFlatCollection;
      const allEntries = raw.entries || [];

      const entries: CollectionEntry[] = allEntries.map((e) => ({
        id: e.id || "",
        title: e.title || "Untitled",
        url: e.url || (e.id ? `https://www.youtube.com/watch?v=${e.id}` : ""),
        thumbnail: e.thumbnails?.[e.thumbnails.length - 1]?.url || null,
        durationSeconds: typeof e.duration === "number" ? Math.round(e.duration) : null,
        viewCount: typeof e.view_count === "number" ? e.view_count : null,
        isLive: e.live_status === "is_live",
        unavailable: e.availability === "private" || e.availability === "subscriber_only",
      }));

      return {
        kind,
        id: raw.id || "collection",
        title: raw.title || raw.channel || "Collection",
        url: normalizedUrl,
        sourceUrl: params.url,
        uploader: raw.uploader || raw.channel || null,
        uploaderUrl: raw.uploader_url || raw.channel_url || null,
        thumbnail: raw.thumbnails?.[raw.thumbnails.length - 1]?.url || null,
        followerCount: raw.channel_follower_count ?? null,
        totalCount: entries.length,
        tab: params.tab ?? null,
        entries,
        offset: 1,
        limit: entries.length,
        hasMore: false,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("[Extractor] getCollection failed:", msg);
      throw new Error(this.friendlyErrorMessage(msg));
    }
  }

  private normalizeMediaInfo(raw: RawInfo, originalUrl: string, platform: Platform): MediaInfo {
    const rawFormats = raw.formats || [];
    const heights = new Set<number>();

    for (const f of rawFormats) {
      if (typeof f.height === "number" && f.height > 0) {
        heights.add(f.height);
      }
    }

    const availableQualities: VideoQuality[] = [];
    const targetQualities: Array<{ height: number; quality: VideoQuality }> = [
      { height: 2160, quality: "2160p" },
      { height: 1440, quality: "1440p" },
      { height: 1080, quality: "1080p" },
      { height: 720, quality: "720p" },
      { height: 480, quality: "480p" },
      { height: 360, quality: "360p" },
      { height: 240, quality: "240p" },
      { height: 144, quality: "144p" },
    ];

    for (const item of targetQualities) {
      if (Array.from(heights).some((h) => h >= item.height - 10)) {
        availableQualities.push(item.quality);
      }
    }

    if (availableQualities.length === 0) {
      availableQualities.push("highest", "lowest");
    } else {
      availableQualities.unshift("highest");
    }

    // Subtitles
    const subtitles: SubtitleTrack[] = [];
    if (raw.subtitles) {
      for (const [lang, tracks] of Object.entries(raw.subtitles)) {
        const name = tracks?.[0]?.name || lang;
        subtitles.push({ lang, name, auto: false });
      }
    }
    if (raw.automatic_captions) {
      for (const [lang, tracks] of Object.entries(raw.automatic_captions)) {
        if (!subtitles.some((s) => s.lang === lang)) {
          const name = tracks?.[0]?.name || `${lang} (auto)`;
          subtitles.push({ lang, name, auto: true });
        }
      }
    }

    let uploadedAt: string | null = null;
    if (raw.timestamp) {
      uploadedAt = new Date(raw.timestamp * 1000).toISOString();
    } else if (raw.upload_date && /^\d{8}$/.test(raw.upload_date)) {
      const y = raw.upload_date.slice(0, 4);
      const m = raw.upload_date.slice(4, 6);
      const d = raw.upload_date.slice(6, 8);
      uploadedAt = `${y}-${m}-${d}T00:00:00.000Z`;
    }

    return {
      id: raw.id || "media",
      platform,
      url: originalUrl,
      title: raw.title || "Untitled",
      description: raw.description || "",
      thumbnail: raw.thumbnail || null,
      durationSeconds: typeof raw.duration === "number" ? Math.round(raw.duration) : null,
      uploader: raw.uploader || raw.channel || null,
      uploaderUrl: raw.uploader_url || raw.channel_url || null,
      viewCount: typeof raw.view_count === "number" ? raw.view_count : null,
      likeCount: typeof raw.like_count === "number" ? raw.like_count : null,
      commentCount: typeof raw.comment_count === "number" ? raw.comment_count : null,
      uploadedAt,
      isLive: !!raw.is_live,
      qualities: {
        video: availableQualities,
        audio: [...AUDIO_QUALITIES],
      },
      formats: {
        video: [...VIDEO_FORMATS],
        audio: [...AUDIO_FORMATS],
      },
      subtitles,
    };
  }

  private friendlyErrorMessage(raw: string): string {
    const lower = raw.toLowerCase();
    if (lower.includes("private video") || lower.includes("sign in")) {
      return "This video is private or age-restricted. You can configure a cookies.txt file in Settings to download restricted content.";
    }
    if (lower.includes("video unavailable") || lower.includes("not available")) {
      return "This video is unavailable or has been removed by the creator.";
    }
    if (lower.includes("copyright") || lower.includes("blocked")) {
      return "This video is blocked due to copyright or region restrictions.";
    }
    if (lower.includes("timed out") || lower.includes("network")) {
      return "Network connection timed out. Please check your internet connection.";
    }
    if (lower.includes("unsupported url")) {
      return "This URL format is not supported.";
    }
    return "Unable to extract media information from this URL. Please verify the link.";
  }
}
