import { Injectable, Logger, OnModuleInit } from "@nestjs/common";
import { exec } from "child_process";
import extract from "extract-zip";
import { https } from "follow-redirects";
import * as fsSync from "fs";
import * as fs from "fs/promises";
import * as os from "os";
import * as path from "path";
import { promisify } from "util";
import { AppConfigService } from "../config/app-config.service";

const execAsync = promisify(exec);

const BINARY_URLS = {
  ytdlpWin64: "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe",
  ytdlpWin32: "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_x86.exe",
  ytdlpMacos: "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos",
  ytdlpLinux: "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp",
  ffmpegWin64:
    "https://github.com/iqbal-rashed/ytdlp-nodejs/releases/download/ffmpeg-release/ffmpeg-win64.zip",
  ffmpegWin32:
    "https://github.com/iqbal-rashed/ytdlp-nodejs/releases/download/ffmpeg-release/ffmpeg-win32.zip",
  ffmpegLinux:
    "https://github.com/iqbal-rashed/ytdlp-nodejs/releases/download/ffmpeg-release/ffmpeg-linux64.zip",
  ffmpegMacos:
    "https://github.com/iqbal-rashed/ytdlp-nodejs/releases/download/ffmpeg-release/ffmpeg-macos.zip",
};

/**
 * Ensures yt-dlp and ffmpeg binaries exist locally, downloading them on first
 * boot. Prefers system-installed ffmpeg when available.
 */
@Injectable()
export class BinariesService implements OnModuleInit {
  private readonly logger = new Logger(BinariesService.name);
  private _ytdlpPath = "";
  private _ffmpegPath = "";
  private ready: Promise<void> | null = null;

  constructor(private readonly config: AppConfigService) {}

  get ytdlpPath(): string {
    return this._ytdlpPath;
  }

  get ffmpegPath(): string {
    return this._ffmpegPath;
  }

  async onModuleInit(): Promise<void> {
    this.ready = this.setup().catch((err) => {
      this.logger.error(`Binary setup failed: ${err.message}`);
      throw err;
    });
    await this.ready;
  }

  /** Await this before spawning any process. */
  async ensureReady(): Promise<void> {
    if (this.ready) await this.ready;
  }

  async versions(): Promise<{ ytdlp: string | null; ffmpeg: boolean }> {
    let ytdlp: string | null = null;
    try {
      const { stdout } = await execAsync(`"${this._ytdlpPath}" --version`);
      ytdlp = stdout.trim();
    } catch {
      ytdlp = null;
    }
    return { ytdlp, ffmpeg: Boolean(this._ffmpegPath) };
  }

  /** Self-update yt-dlp (it ships its own -U updater). */
  async updateYtdlp(): Promise<string> {
    const { stdout } = await execAsync(`"${this._ytdlpPath}" -U`);
    return stdout.trim();
  }

  private async setup(): Promise<void> {
    const binDir = this.config.binDir;
    await fs.mkdir(binDir, { recursive: true });

    const platform = os.platform();
    const arch = os.arch();
    const ext = platform === "win32" ? ".exe" : "";
    this._ytdlpPath = path.join(binDir, `yt-dlp${ext}`);
    this._ffmpegPath = path.join(binDir, `ffmpeg${ext}`);

    const urls = this.resolveUrls(platform, arch);

    // yt-dlp
    if (!fsSync.existsSync(this._ytdlpPath)) {
      this.logger.log("Downloading yt-dlp…");
      await this.downloadFile(urls.ytdlp, this._ytdlpPath);
      if (platform !== "win32") await fs.chmod(this._ytdlpPath, 0o755);
      this.logger.log("yt-dlp ready");
    }

    // ffmpeg — prefer system install
    try {
      await execAsync("ffmpeg -version");
      this._ffmpegPath = "ffmpeg";
      this.logger.log("Using system ffmpeg");
    } catch {
      if (!fsSync.existsSync(this._ffmpegPath)) {
        this.logger.log("Downloading ffmpeg…");
        const zipPath = path.join(binDir, "ffmpeg.zip");
        await this.downloadFile(urls.ffmpeg, zipPath);
        await extract(zipPath, { dir: binDir });
        await fs.unlink(zipPath).catch(() => undefined);
        if (platform !== "win32") await fs.chmod(this._ffmpegPath, 0o755);
        this.logger.log("ffmpeg ready");
      }
    }
  }

  private resolveUrls(platform: NodeJS.Platform, arch: string): { ytdlp: string; ffmpeg: string } {
    if (platform === "win32") {
      return arch === "x64"
        ? { ytdlp: BINARY_URLS.ytdlpWin64, ffmpeg: BINARY_URLS.ffmpegWin64 }
        : { ytdlp: BINARY_URLS.ytdlpWin32, ffmpeg: BINARY_URLS.ffmpegWin32 };
    }
    if (platform === "darwin") {
      return { ytdlp: BINARY_URLS.ytdlpMacos, ffmpeg: BINARY_URLS.ffmpegMacos };
    }
    if (platform === "linux") {
      return { ytdlp: BINARY_URLS.ytdlpLinux, ffmpeg: BINARY_URLS.ffmpegLinux };
    }
    throw new Error(`Unsupported platform: ${platform} ${arch}`);
  }

  private downloadFile(fileUrl: string, savePath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const file = fsSync.createWriteStream(savePath);
      const cleanup = () => fsSync.existsSync(savePath) && fsSync.unlinkSync(savePath);

      https
        .get(fileUrl, (res) => {
          if (res.statusCode !== 200) {
            file.close();
            cleanup();
            reject(new Error(`Download failed with status ${res.statusCode}`));
            return;
          }
          res.pipe(file);
          res.on("error", (err) => {
            file.close();
            cleanup();
            reject(err);
          });
          file.on("finish", () => {
            file.close();
            resolve();
          });
          file.on("error", (err) => {
            cleanup();
            reject(err);
          });
        })
        .on("error", (err) => {
          file.close();
          cleanup();
          reject(err);
        });
    });
  }
}
