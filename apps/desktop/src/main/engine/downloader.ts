import { ChildProcess, spawn } from "child_process";
import * as fs from "fs";
import * as path from "path";
import type {
  AudioQuality,
  CreateDownloadRequest,
  DownloadJob,
  JobEvent,
  JobStatus,
  Platform,
  VideoQuality,
} from "@vidyoza/shared";
import { detectPlatform } from "@vidyoza/shared";
import { BinariesService } from "./binaries";
import { HistoryRecord, StorageService } from "../store/storage";

export interface ActiveProcess {
  child: ChildProcess;
  job: DownloadJob;
  outputPath?: string;
}

const AUDIO_BITRATES: Record<AudioQuality, string> = {
  best: "320k",
  high: "256k",
  medium: "192k",
  low: "128k",
};

export class DownloaderService {
  private static instance: DownloaderService;
  private activeJobs = new Map<string, ActiveProcess>();

  public static getInstance(): DownloaderService {
    if (!DownloaderService.instance) {
      DownloaderService.instance = new DownloaderService();
    }
    return DownloaderService.instance;
  }

  public getActiveJob(id: string): ActiveProcess | undefined {
    return this.activeJobs.get(id);
  }

  public getAllActiveJobs(): DownloadJob[] {
    return Array.from(this.activeJobs.values()).map((a) => a.job);
  }

  public async startDownload(
    id: string,
    request: CreateDownloadRequest,
    onEvent: (event: JobEvent) => void,
  ): Promise<DownloadJob> {
    const ytdlpPath = BinariesService.getInstance().getYtDlpPath();
    const settings = StorageService.getInstance().getSettings();
    const platform = detectPlatform(request.url) || "youtube";
    const downloadDir = settings.downloadDir;

    if (!fs.existsSync(downloadDir)) {
      fs.mkdirSync(downloadDir, { recursive: true });
    }

    const job: DownloadJob = {
      id,
      platform,
      url: request.url,
      kind: request.kind,
      status: "QUEUED",
      title: null,
      thumbnail: null,
      quality: request.quality || (request.kind === "video" ? settings.defaultVideoQuality : settings.defaultAudioQuality),
      format: request.format || (request.kind === "video" ? settings.defaultVideoFormat : settings.defaultAudioFormat),
      filename: null,
      fileUrl: null,
      fileSizeBytes: null,
      error: null,
      progress: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      completedAt: null,
      expiresAt: null,
    };

    onEvent({ type: "status", status: "QUEUED" });

    const args: string[] = [
      "--no-warnings",
      "--no-check-certificates",
      "--no-playlist",
      "--force-ipv4",
      "--extractor-args",
      "youtube:player_client=web,android",
      "--extractor-args",
      "youtubetab:approximate_date",
      "--newline",
      "--progress-template",
      "VIDYOZA_PROG:%(progress._percent_str)s|%(progress._downloaded_bytes_str)s|%(progress._total_bytes_str)s|%(progress._speed_str)s|%(progress._eta_str)s",
      "--user-agent",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
    ];

    if (settings.cookiesPath && fs.existsSync(settings.cookiesPath)) {
      args.push("--cookies", settings.cookiesPath);
    }

    const ffmpegPath = BinariesService.getInstance().getFfmpegPath();
    if (ffmpegPath) {
      args.push("--ffmpeg-location", ffmpegPath);
    }

    // Output template
    const outTemplate = path.join(downloadDir, "%(title).180B [%(id)s].%(ext)s");
    args.push("-o", outTemplate);

    // Audio vs Video configuration
    if (request.kind === "audio") {
      args.push("-x");
      const audioFormat = request.format || settings.defaultAudioFormat;
      args.push("--audio-format", audioFormat);
      const quality = (request.quality as AudioQuality) || settings.defaultAudioQuality;
      const bitrate = AUDIO_BITRATES[quality as AudioQuality] || "320k";
      args.push("--audio-quality", bitrate);

      if (request.embedThumbnail !== false) {
        args.push("--embed-thumbnail");
      }
    } else {
      // Video
      const videoFormat = request.format || settings.defaultVideoFormat;
      const quality = (request.quality as VideoQuality) || settings.defaultVideoQuality;

      let formatSpec = "bestvideo+bestaudio/best";
      if (quality && quality !== "highest" && quality !== "lowest") {
        const heightMatch = /(\d+)p/.exec(quality);
        if (heightMatch) {
          const h = heightMatch[1];
          formatSpec = `bestvideo[height<=${h}]+bestaudio/best[height<=${h}]/best`;
        }
      } else if (quality === "lowest") {
        formatSpec = "worstvideo+worstaudio/worst";
      }

      args.push("-f", formatSpec);
      args.push("--merge-output-format", videoFormat);

      if (request.embedSubtitles) {
        args.push("--write-subs", "--embed-subs");
        if (request.subtitleLang) {
          args.push("--sub-langs", `${request.subtitleLang}.*`);
        }
      }

      if (request.embedThumbnail !== false) {
        args.push("--embed-thumbnail");
      }
    }

    // Embed rich metadata (ID3 / MP4 tags)
    if (request.embedMetadata !== false) {
      args.push("--embed-metadata");
    }

    // Embed chapters
    if (request.embedChapters !== false) {
      args.push("--embed-chapters");
    }

    // Sections clipping
    if (typeof request.clipStart === "number" || typeof request.clipEnd === "number") {
      const start = Math.max(0, request.clipStart ?? 0);
      const end = request.clipEnd !== undefined && request.clipEnd > start ? request.clipEnd : "inf";
      args.push("--download-sections", `*${start}-${end}`);
    }

    args.push(request.url.trim());

    return new Promise<DownloadJob>((resolve, reject) => {
      job.status = "DOWNLOADING";
      onEvent({ type: "status", status: "DOWNLOADING" });

      const child = spawn(ytdlpPath, args, {
        windowsHide: true,
        env: process.env,
      });

      let finalFilePath: string | null = null;
      let finalTitle: string | null = null;

      this.activeJobs.set(id, { child, job });

      child.stdout.on("data", (data: Buffer) => {
        const lines = data.toString().split(/\r?\n/);
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;

          // Parse Progress string: VIDYOZA_PROG:%|bytes|total|speed|eta
          if (trimmed.startsWith("VIDYOZA_PROG:")) {
            const parts = trimmed.slice("VIDYOZA_PROG:".length).split("|");
            if (parts.length >= 5) {
              const rawPct = parts[0].replace("%", "").trim();
              const pct = parseFloat(rawPct) || 0;
              const downloaded = this.parseBytes(parts[1]);
              const total = this.parseBytes(parts[2]);
              const speed = this.parseSpeed(parts[3]);
              const eta = this.parseEta(parts[4]);

              job.progress = pct;
              job.status = "DOWNLOADING";

              onEvent({
                type: "progress",
                status: "DOWNLOADING",
                percentage: pct,
                downloadedBytes: downloaded,
                totalBytes: total,
                speed,
                eta,
              });
            }
          } else if (trimmed.includes("[Merger]") || trimmed.includes("[ExtractAudio]") || trimmed.includes("[EmbedSubtitle]")) {
            job.status = "CONVERTING";
            onEvent({ type: "status", status: "CONVERTING" });
            const match = /into "(.*)"/i.exec(trimmed) || /Destination: (.*)/i.exec(trimmed);
            if (match && match[1]) {
              finalFilePath = match[1].trim();
            }
          } else if (trimmed.startsWith("[download] Destination:")) {
            const dest = trimmed.slice("[download] Destination:".length).trim();
            finalFilePath = dest;
          } else if (trimmed.startsWith("[download] ") && trimmed.includes("has already been downloaded")) {
            const dest = trimmed.slice("[download] ".length).replace("has already been downloaded", "").trim();
            finalFilePath = dest;
          }
        }
      });

      child.stderr.on("data", (data: Buffer) => {
        const text = data.toString();
        if (text.includes("ERROR:")) {
          job.error = text.trim();
        }
      });

      child.on("close", (code) => {
        this.activeJobs.delete(id);

        if (code === 0) {
          job.status = "COMPLETED";
          job.progress = 100;
          job.completedAt = new Date().toISOString();

          // Resolve final saved file path
          if (!finalFilePath || !fs.existsSync(finalFilePath) || /\.f\d+\./.test(finalFilePath) || finalFilePath.endsWith(".part")) {
            try {
              const files = fs.readdirSync(downloadDir);
              const videoIdMatch = request.url.match(/(?:v=|\/embed\/|\/shorts\/|youtu\.be\/|\/reel\/|\/p\/|\/video\/)([a-zA-Z0-9_-]+)/);
              const videoId = videoIdMatch ? videoIdMatch[1] : "";

              const candidates = files
                .filter((f) => !f.endsWith(".part") && !f.endsWith(".ytdl") && !/\.f\d+\./.test(f))
                .map((f) => path.join(downloadDir, f))
                .filter((p) => fs.existsSync(p));

              if (videoId) {
                const idMatch = candidates.find((p) => p.includes(`[${videoId}]`));
                if (idMatch) finalFilePath = idMatch;
              }

              if (!finalFilePath || !fs.existsSync(finalFilePath)) {
                candidates.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
                if (candidates[0]) {
                  finalFilePath = candidates[0];
                }
              }
            } catch {
              // ignore
            }
          }

          let filename = "";
          let fileSize = 0;
          if (finalFilePath && fs.existsSync(finalFilePath)) {
            filename = path.basename(finalFilePath);
            try {
              const stat = fs.statSync(finalFilePath);
              fileSize = stat.size;
            } catch {
              // ignore
            }
          }

          job.filename = filename || "download";
          job.fileSizeBytes = fileSize || null;
          job.fileUrl = finalFilePath;

          // Save to local history
          const historyRecord: HistoryRecord = {
            id: job.id,
            url: job.url,
            title: job.title || filename || "Media Download",
            thumbnail: job.thumbnail,
            platform: job.platform,
            kind: job.kind,
            quality: job.quality,
            format: job.format,
            filename: job.filename,
            filePath: finalFilePath || "",
            fileSizeBytes: fileSize || null,
            durationSeconds: null,
            status: "COMPLETED",
            completedAt: job.completedAt,
          };
          StorageService.getInstance().addHistory(historyRecord);

          onEvent({ type: "complete", job });
          resolve(job);
        } else {
          if (job.status === "CANCELLED") {
            const historyRecord: HistoryRecord = {
              id: job.id,
              url: job.url,
              title: job.title || "Cancelled Download",
              thumbnail: job.thumbnail,
              platform: job.platform,
              kind: job.kind,
              quality: job.quality,
              format: job.format,
              filename: "",
              filePath: "",
              fileSizeBytes: null,
              durationSeconds: null,
              status: "CANCELLED",
              completedAt: new Date().toISOString(),
            };
            StorageService.getInstance().addHistory(historyRecord);
            resolve(job);
          } else {
            job.status = "FAILED";
            const errMsg = job.error || `Download exited with code ${code}`;
            onEvent({ type: "error", message: errMsg });

            const historyRecord: HistoryRecord = {
              id: job.id,
              url: job.url,
              title: job.title || "Failed Download",
              thumbnail: job.thumbnail,
              platform: job.platform,
              kind: job.kind,
              quality: job.quality,
              format: job.format,
              filename: "",
              filePath: "",
              fileSizeBytes: null,
              durationSeconds: null,
              status: "FAILED",
              error: errMsg,
              completedAt: new Date().toISOString(),
            };
            StorageService.getInstance().addHistory(historyRecord);

            reject(new Error(errMsg));
          }
        }
      });

      child.on("error", (err) => {
        this.activeJobs.delete(id);
        job.status = "FAILED";
        job.error = err.message;
        onEvent({ type: "error", message: err.message });
        reject(err);
      });
    });
  }

  public cancelDownload(id: string): boolean {
    const active = this.activeJobs.get(id);
    if (!active) return false;

    active.job.status = "CANCELLED";

    const pid = active.child.pid;
    if (pid) {
      if (process.platform === "win32") {
        spawn("taskkill", ["/pid", String(pid), "/T", "/F"], { windowsHide: true });
      } else {
        try {
          process.kill(-pid, "SIGKILL");
        } catch {
          active.child.kill("SIGKILL");
        }
      }
    }

    this.activeJobs.delete(id);
    return true;
  }

  private parseBytes(str?: string): number {
    if (!str) return 0;
    const match = /^([\d.]+)\s*([A-Za-z]+)?$/i.exec(str.trim());
    if (!match) return 0;
    const num = parseFloat(match[1]) || 0;
    const unit = (match[2] || "").toUpperCase();
    const multipliers: Record<string, number> = {
      B: 1,
      KIB: 1024,
      KB: 1000,
      MIB: 1024 * 1024,
      MB: 1000 * 1000,
      GIB: 1024 * 1024 * 1024,
      GB: 1000 * 1000 * 1000,
    };
    return Math.round(num * (multipliers[unit] || 1));
  }

  private parseSpeed(str?: string): number {
    if (!str) return 0;
    return this.parseBytes(str.replace(/\/s$/i, ""));
  }

  private parseEta(str?: string): number {
    if (!str) return 0;
    const parts = str.trim().split(":").map((p) => parseInt(p, 10));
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
}
