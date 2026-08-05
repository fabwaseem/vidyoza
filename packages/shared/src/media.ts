import type { Platform } from "./platforms";

/** Media kinds a job can produce. */
export type MediaKind = "video" | "audio";

export const VIDEO_QUALITIES = [
  "2160p",
  "1440p",
  "1080p",
  "720p",
  "480p",
  "360p",
  "240p",
  "144p",
  "highest",
  "lowest",
] as const;
export type VideoQuality = (typeof VIDEO_QUALITIES)[number];

export const AUDIO_QUALITIES = ["best", "high", "medium", "low"] as const;
export type AudioQuality = (typeof AUDIO_QUALITIES)[number];

export const VIDEO_FORMATS = ["mp4", "mkv", "webm"] as const;
export type VideoFormat = (typeof VIDEO_FORMATS)[number];

export const AUDIO_FORMATS = ["mp3", "m4a", "opus", "wav", "flac"] as const;
export type AudioFormat = (typeof AUDIO_FORMATS)[number];

export const VIDEO_QUALITY_LABELS: Record<VideoQuality, string> = {
  "2160p": "4K Ultra HD (2160p)",
  "1440p": "2K QHD (1440p)",
  "1080p": "Full HD (1080p)",
  "720p": "HD (720p)",
  "480p": "SD (480p)",
  "360p": "360p",
  "240p": "240p",
  "144p": "144p",
  highest: "Best available",
  lowest: "Smallest file",
};

export const AUDIO_QUALITY_LABELS: Record<AudioQuality, string> = {
  best: "Best (320 kbps)",
  high: "High (256 kbps)",
  medium: "Medium (192 kbps)",
  low: "Low (128 kbps)",
};

/** Normalized media info returned by GET /v2/media/info. */
export interface MediaInfo {
  id: string;
  platform: Platform;
  url: string;
  title: string;
  description: string;
  thumbnail: string | null;
  durationSeconds: number | null;
  uploader: string | null;
  uploaderUrl: string | null;
  viewCount: number | null;
  likeCount: number | null;
  commentCount: number | null;
  uploadedAt: string | null;
  isLive: boolean;
  qualities: {
    video: VideoQuality[];
    audio: AudioQuality[];
  };
  formats: {
    video: VideoFormat[];
    audio: AudioFormat[];
  };
  subtitles: SubtitleTrack[];
}

export interface SubtitleTrack {
  lang: string;
  name: string;
  auto: boolean;
}

export interface PlaylistEntry {
  id: string;
  title: string;
  url: string;
  thumbnail: string | null;
  durationSeconds: number | null;
  uploader: string | null;
}

export interface PlaylistInfo {
  id: string;
  title: string;
  url: string;
  entryCount: number;
  entries: PlaylistEntry[];
}
