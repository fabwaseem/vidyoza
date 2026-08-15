import { app } from "electron";
import * as fs from "fs";
import * as path from "path";
import type { Platform } from "@vidyoza/shared";

export interface AppSettings {
  downloadDir: string;
  defaultVideoQuality: string;
  defaultAudioQuality: string;
  defaultVideoFormat: string;
  defaultAudioFormat: string;
  maxConcurrent: number;
  cookiesPath: string | null;
  theme: "dark" | "light" | "system";
  autoCheckClipboard: boolean;
  enableNotifications: boolean;
}

export interface HistoryRecord {
  id: string;
  url: string;
  title: string;
  thumbnail: string | null;
  platform: Platform;
  kind: "video" | "audio";
  quality: string | null;
  format: string | null;
  filename: string;
  filePath: string;
  fileSizeBytes: number | null;
  durationSeconds: number | null;
  status: "COMPLETED" | "FAILED" | "CANCELLED";
  error?: string | null;
  completedAt: string;
}

interface DataStoreSchema {
  settings: AppSettings;
  history: HistoryRecord[];
}

const DEFAULT_SETTINGS: AppSettings = {
  downloadDir: "",
  defaultVideoQuality: "1080p",
  defaultAudioQuality: "best",
  defaultVideoFormat: "mp4",
  defaultAudioFormat: "mp3",
  maxConcurrent: 3,
  cookiesPath: null,
  theme: "dark",
  autoCheckClipboard: true,
  enableNotifications: true,
};

export class StorageService {
  private static instance: StorageService;
  private filePath: string;
  private data: DataStoreSchema;

  private constructor() {
    let userDataDir = "";
    try {
      userDataDir = app.getPath("userData");
    } catch {
      userDataDir = path.resolve(process.cwd(), ".vidyoza-data");
    }

    if (!fs.existsSync(userDataDir)) {
      fs.mkdirSync(userDataDir, { recursive: true });
    }

    this.filePath = path.join(userDataDir, "vidyoza-store.json");

    let defaultDownloadDir = "";
    try {
      defaultDownloadDir = path.join(app.getPath("downloads"), "Vidyoza");
    } catch {
      defaultDownloadDir = path.join(process.cwd(), "downloads");
    }

    this.data = {
      settings: {
        ...DEFAULT_SETTINGS,
        downloadDir: defaultDownloadDir,
      },
      history: [],
    };

    this.load();
    this.ensureDownloadDir();
  }

  public static getInstance(): StorageService {
    if (!StorageService.instance) {
      StorageService.instance = new StorageService();
    }
    return StorageService.instance;
  }

  private load(): void {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, "utf-8");
        const parsed = JSON.parse(raw) as Partial<DataStoreSchema>;
        if (parsed.settings) {
          this.data.settings = { ...this.data.settings, ...parsed.settings };
        }
        if (Array.isArray(parsed.history)) {
          this.data.history = parsed.history;
        }
      } else {
        this.save();
      }
    } catch (err) {
      console.error("[Storage] Failed to load store, initializing defaults:", err);
    }
  }

  private save(): void {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), "utf-8");
    } catch (err) {
      console.error("[Storage] Failed to save store:", err);
    }
  }

  private ensureDownloadDir(): void {
    try {
      const dir = this.data.settings.downloadDir;
      if (dir && !fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    } catch (err) {
      console.error("[Storage] Failed to create download dir:", err);
    }
  }

  public getSettings(): AppSettings {
    return { ...this.data.settings };
  }

  public updateSettings(partial: Partial<AppSettings>): AppSettings {
    this.data.settings = { ...this.data.settings, ...partial };
    this.ensureDownloadDir();
    this.save();
    return this.getSettings();
  }

  public getHistory(): HistoryRecord[] {
    return [...this.data.history].sort(
      (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime(),
    );
  }

  public addHistory(record: HistoryRecord): void {
    // Remove if already exists with same id
    this.data.history = this.data.history.filter((h) => h.id !== record.id);
    this.data.history.unshift(record);
    // Keep max 500 history items
    if (this.data.history.length > 500) {
      this.data.history = this.data.history.slice(0, 500);
    }
    this.save();
  }

  public removeHistory(id: string): void {
    this.data.history = this.data.history.filter((h) => h.id !== id);
    this.save();
  }

  public clearHistory(): void {
    this.data.history = [];
    this.save();
  }
}
