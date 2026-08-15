import { app } from "electron";
import { execFile } from "child_process";
import { https } from "follow-redirects";
import * as fs from "fs";
import * as path from "path";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

export interface BinaryStatus {
  ready: boolean;
  ytdlp: {
    available: boolean;
    version: string | null;
    path: string | null;
  };
  ffmpeg: {
    available: boolean;
    version: string | null;
    path: string | null;
  };
  lastChecked: string;
  error?: string | null;
}

const YTDLP_LATEST_RELEASE = "https://github.com/yt-dlp/yt-dlp/releases/latest/download";

async function findSystemBinary(name: string): Promise<string | null> {
  const isWindows = process.platform === "win32";
  const cmd = isWindows ? "where.exe" : "which";
  try {
    const { stdout } = await execFileAsync(cmd, [name], { env: process.env });
    const lines = stdout.trim().split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && fs.existsSync(trimmed)) {
        return trimmed;
      }
    }
  } catch {
    // not in system PATH
  }
  return null;
}

export class BinariesService {
  private static instance: BinariesService;
  private ytdlpPath: string | null = null;
  private ffmpegPath: string | null = null;
  private binDir: string;
  private cachedStatus: BinaryStatus = {
    ready: false,
    ytdlp: { available: false, version: null, path: null },
    ffmpeg: { available: false, version: null, path: null },
    lastChecked: new Date().toISOString(),
  };

  private constructor() {
    let userData = "";
    try {
      userData = app.getPath("userData");
    } catch {
      userData = path.resolve(process.cwd(), ".vidyoza-data");
    }
    this.binDir = path.join(userData, "bin");
    if (!fs.existsSync(this.binDir)) {
      fs.mkdirSync(this.binDir, { recursive: true });
    }
  }

  public static getInstance(): BinariesService {
    if (!BinariesService.instance) {
      BinariesService.instance = new BinariesService();
    }
    return BinariesService.instance;
  }

  public async initialize(): Promise<BinaryStatus> {
    await this.resolveBinaries();
    return this.getStatus();
  }

  public getStatus(): BinaryStatus {
    return { ...this.cachedStatus };
  }

  public getYtDlpPath(): string {
    if (!this.ytdlpPath) {
      throw new Error("Vidyoza Engine (yt-dlp) is not ready or not installed.");
    }
    return this.ytdlpPath;
  }

  public getFfmpegPath(): string | null {
    return this.ffmpegPath;
  }

  private async resolveBinaries(): Promise<void> {
    const isWindows = process.platform === "win32";
    const exeSuffix = isWindows ? ".exe" : "";

    // 1. Check potential yt-dlp paths in order of preference:
    const possibleYtdlpPaths: string[] = [
      // Check in user data bin
      path.join(this.binDir, `yt-dlp${exeSuffix}`),
      // Check in app resources (packaged app)
      ...(process.resourcesPath ? [path.join(process.resourcesPath, "bin", `yt-dlp${exeSuffix}`)] : []),
      // Check in monorepo apps/api/bin (dev environment)
      path.resolve(__dirname, "../../../../api/bin", `yt-dlp${exeSuffix}`),
      path.resolve(__dirname, "../../../api/bin", `yt-dlp${exeSuffix}`),
      path.resolve(process.cwd(), "apps/api/bin", `yt-dlp${exeSuffix}`),
      path.resolve(process.cwd(), "../api/bin", `yt-dlp${exeSuffix}`),
      path.resolve(process.cwd(), "bin", `yt-dlp${exeSuffix}`),
    ];

    const systemYtdlp = await findSystemBinary("yt-dlp");
    if (systemYtdlp) {
      possibleYtdlpPaths.push(systemYtdlp);
    }
    possibleYtdlpPaths.push("yt-dlp");

    let foundYtdlp: { path: string; version: string } | null = null;

    for (const cand of possibleYtdlpPaths) {
      if (cand !== "yt-dlp" && !fs.existsSync(cand)) {
        continue;
      }
      try {
        const { stdout } = await execFileAsync(cand, ["--version"], { env: process.env });
        const version = stdout.trim();
        if (version) {
          foundYtdlp = { path: cand, version };
          break;
        }
      } catch {
        // probe failed
      }
    }

    // 2. Check potential ffmpeg paths
    const possibleFfmpegPaths: string[] = [
      path.join(this.binDir, `ffmpeg${exeSuffix}`),
      ...(process.resourcesPath ? [path.join(process.resourcesPath, "bin", `ffmpeg${exeSuffix}`)] : []),
      path.resolve(__dirname, "../../../../api/bin", `ffmpeg${exeSuffix}`),
      path.resolve(__dirname, "../../../api/bin", `ffmpeg${exeSuffix}`),
      path.resolve(process.cwd(), "apps/api/bin", `ffmpeg${exeSuffix}`),
      path.resolve(process.cwd(), "../api/bin", `ffmpeg${exeSuffix}`),
      path.resolve(process.cwd(), "bin", `ffmpeg${exeSuffix}`),
    ];

    const systemFfmpeg = await findSystemBinary("ffmpeg");
    if (systemFfmpeg) {
      possibleFfmpegPaths.push(systemFfmpeg);
    }
    possibleFfmpegPaths.push("ffmpeg");

    let foundFfmpeg: { path: string; version: string } | null = null;

    for (const cand of possibleFfmpegPaths) {
      if (cand !== "ffmpeg" && !fs.existsSync(cand)) {
        continue;
      }
      try {
        const { stdout, stderr } = await execFileAsync(cand, ["-version"], { env: process.env });
        const out = stdout || stderr;
        const match = /ffmpeg version ([^\s]+)/i.exec(out);
        const version = match ? match[1] : "installed";
        foundFfmpeg = { path: cand, version };
        break;
      } catch {
        // probe failed
      }
    }

    if (foundYtdlp) {
      this.ytdlpPath = foundYtdlp.path;
      this.cachedStatus.ytdlp = {
        available: true,
        version: foundYtdlp.version,
        path: foundYtdlp.path,
      };
    } else {
      this.ytdlpPath = null;
      this.cachedStatus.ytdlp = { available: false, version: null, path: null };
    }

    if (foundFfmpeg) {
      this.ffmpegPath = foundFfmpeg.path;
      this.cachedStatus.ffmpeg = {
        available: true,
        version: foundFfmpeg.version,
        path: foundFfmpeg.path,
      };
    } else {
      this.ffmpegPath = null;
      this.cachedStatus.ffmpeg = { available: false, version: null, path: null };
    }

    this.cachedStatus.ready = !!foundYtdlp;
    this.cachedStatus.lastChecked = new Date().toISOString();
  }

  public async downloadYtDlp(onProgress?: (pct: number) => void): Promise<string> {
    const isWindows = process.platform === "win32";
    const isMac = process.platform === "darwin";
    const isArm = process.arch === "arm64";

    let binaryName = "yt-dlp";
    if (isWindows) {
      binaryName = "yt-dlp.exe";
    } else if (isMac) {
      binaryName = isArm ? "yt-dlp_macos" : "yt-dlp_macos";
    } else {
      binaryName = isArm ? "yt-dlp_linux_aarch64" : "yt-dlp_linux";
    }

    const downloadUrl = `${YTDLP_LATEST_RELEASE}/${binaryName}`;
    const targetFile = path.join(this.binDir, isWindows ? "yt-dlp.exe" : "yt-dlp");
    const tempFile = `${targetFile}.tmp-${Date.now()}`;

    await new Promise<void>((resolve, reject) => {
      https
        .get(downloadUrl, (res) => {
          if (res.statusCode && (res.statusCode < 200 || res.statusCode >= 300)) {
            reject(new Error(`Download failed with status ${res.statusCode}`));
            return;
          }

          const totalBytes = parseInt(res.headers["content-length"] || "0", 10);
          let receivedBytes = 0;
          const outStream = fs.createWriteStream(tempFile);

          res.on("data", (chunk: Buffer) => {
            receivedBytes += chunk.length;
            if (totalBytes > 0 && onProgress) {
              onProgress(Math.min(100, Math.round((receivedBytes / totalBytes) * 100)));
            }
          });

          res.pipe(outStream);

          outStream.on("finish", () => {
            outStream.close();
            resolve();
          });

          outStream.on("error", (err) => {
            fs.unlink(tempFile, () => {});
            reject(err);
          });
        })
        .on("error", (err) => {
          fs.unlink(tempFile, () => {});
          reject(err);
        });
    });

    if (fs.existsSync(targetFile)) {
      fs.unlinkSync(targetFile);
    }
    fs.renameSync(tempFile, targetFile);

    if (!isWindows) {
      fs.chmodSync(targetFile, 0o755);
    }

    await this.resolveBinaries();
    return targetFile;
  }

  public async updateYtDlp(): Promise<{ updated: boolean; version: string }> {
    const ytdlpPath = this.getYtDlpPath();

    try {
      const { stdout } = await execFileAsync(ytdlpPath, ["-U"], { env: process.env });
      await this.resolveBinaries();

      const newVer = this.cachedStatus.ytdlp.version || "latest";
      const updated = stdout.includes("Updated") || stdout.includes("Updating");
      return { updated, version: newVer };
    } catch {
      // If -U is not supported, download latest release
      await this.downloadYtDlp();
      return { updated: true, version: this.cachedStatus.ytdlp.version || "latest" };
    }
  }
}
