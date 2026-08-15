import { useState, useEffect } from "react";
import {
  Folder01Icon,
  RefreshIcon,
  CheckmarkCircle02Icon,
  File01Icon,
  Shield01Icon,
  FlashIcon,
  HardDriveIcon,
  Notification01Icon,
  ClipboardIcon,
  Sun01Icon,
  Moon01Icon,
} from "hugeicons-react";
import { toast } from "sonner";
import {
  getSettings,
  updateSettings,
  selectDirectory,
  selectCookieFile,
  getBinaryStatus,
  updateYtDlp,
  openPath,
} from "@/lib/api";
import { cn } from "@/lib/utils";
import type { AppSettings } from "../../../../main/store/storage";
import type { BinaryStatus } from "../../../../main/engine/binaries";

interface SettingsViewProps {
  onThemeChange?: (theme: "dark" | "light") => void;
}

export function SettingsView({ onThemeChange }: SettingsViewProps) {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [binaryStatus, setBinaryStatus] = useState<BinaryStatus | null>(null);
  const [updatingYtdlp, setUpdatingYtdlp] = useState(false);

  useEffect(() => {
    getSettings().then(setSettings).catch(console.error);
    getBinaryStatus().then(setBinaryStatus).catch(console.error);
  }, []);

  const handleSelectFolder = async () => {
    const dir = await selectDirectory();
    if (dir && settings) {
      const updated = await updateSettings({ downloadDir: dir });
      setSettings(updated);
      toast.success("Download directory updated");
    }
  };

  const handleSelectCookie = async () => {
    const file = await selectCookieFile();
    if (file && settings) {
      const updated = await updateSettings({ cookiesPath: file });
      setSettings(updated);
      toast.success("Cookies file configured");
    }
  };

  const handleClearCookie = async () => {
    if (settings) {
      const updated = await updateSettings({ cookiesPath: null });
      setSettings(updated);
      toast.success("Cookies file cleared");
    }
  };

  const handleUpdateBinary = async () => {
    setUpdatingYtdlp(true);
    toast.info("Checking for Vidyoza Engine updates...");
    try {
      const version = await updateYtDlp();
      const status = await getBinaryStatus();
      setBinaryStatus(status);
      toast.success(`Vidyoza Engine updated to version ${version}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`Update check failed: ${msg}`);
    } finally {
      setUpdatingYtdlp(false);
    }
  };

  const handleSettingChange = async <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    if (!settings) return;
    const updated = await updateSettings({ [key]: value });
    setSettings(updated);
    if (key === "theme" && typeof value === "string") {
      onThemeChange?.(value as "dark" | "light");
    }
  };

  if (!settings) {
    return null;
  }

  return (
    <div className="space-y-3.5 max-w-4xl pb-6 select-none">
      {/* 1. Header Card */}
      <div className="app-card rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-lg text-[var(--fg)]">
            Vidyoza Engine Preferences
          </h1>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Manage storage destinations, visual themes, engine runtimes, and concurrency
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg bg-[var(--surface-sunk)] p-2 px-3 border border-[var(--line)]">
          <HardDriveIcon size={18} className="text-[var(--accent)]" />
          <div>
            <div className="text-[9px] font-bold uppercase tracking-wider text-[var(--muted)]">Status</div>
            <div className="font-mono text-xs font-bold text-emerald-500">Vidyoza Engine Active</div>
          </div>
        </div>
      </div>

      {/* 2. Appearance & Theme Selection */}
      <div className="app-card rounded-xl p-4 space-y-3">
        <div>
          <h3 className="font-display font-bold text-sm text-[var(--fg)] flex items-center gap-2">
            <Sun01Icon size={15} className="text-[var(--accent)]" />
            <span>Appearance & Theme</span>
          </h3>
          <p className="text-xs text-[var(--muted)]">Choose your preferred visual theme for the studio workspace</p>
        </div>

        <div className="grid grid-cols-2 gap-3 max-w-sm">
          <button
            type="button"
            onClick={() => handleSettingChange("theme", "dark")}
            className={cn(
              "flex items-center justify-center gap-2.5 p-3 rounded-xl border transition-all cursor-pointer",
              settings.theme === "dark"
                ? "bg-[var(--surface-sunk)] border-[var(--accent)] ring-2 ring-[var(--accent-glow)] text-[var(--fg)] font-bold shadow-xs"
                : "bg-[var(--surface-sunk)] border-[var(--line)] text-[var(--muted)] hover:text-[var(--fg)] hover:border-[var(--line-strong)]",
            )}
          >
            <Moon01Icon size={16} className={settings.theme === "dark" ? "text-[var(--accent)]" : ""} />
            <span className="text-xs">Dark Mode</span>
          </button>

          <button
            type="button"
            onClick={() => handleSettingChange("theme", "light")}
            className={cn(
              "flex items-center justify-center gap-2.5 p-3 rounded-xl border transition-all cursor-pointer",
              settings.theme === "light"
                ? "bg-[var(--surface-sunk)] border-[var(--accent)] ring-2 ring-[var(--accent-glow)] text-[var(--fg)] font-bold shadow-xs"
                : "bg-[var(--surface-sunk)] border-[var(--line)] text-[var(--muted)] hover:text-[var(--fg)] hover:border-[var(--line-strong)]",
            )}
          >
            <Sun01Icon size={16} className={settings.theme === "light" ? "text-[var(--accent)]" : ""} />
            <span className="text-xs">Light Mode</span>
          </button>
        </div>
      </div>

      {/* 3. Storage Location */}
      <div className="app-card rounded-xl p-4 space-y-2.5">
        <div>
          <h3 className="font-display font-bold text-sm text-[var(--fg)] flex items-center gap-2">
            <Folder01Icon size={15} className="text-[var(--accent)]" />
            <span>Download Destination</span>
          </h3>
          <p className="text-xs text-[var(--muted)]">Where downloaded audio and video files are written on disk</p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2">
          <div
            onClick={() => settings.downloadDir && openPath(settings.downloadDir)}
            title="Click to open in file manager"
            className="flex-1 w-full rounded-lg bg-[var(--surface-sunk)] p-2 px-3 font-mono text-xs text-[var(--fg)] border border-[var(--line)] truncate hover:border-[var(--line-strong)] cursor-pointer transition-colors"
          >
            {settings.downloadDir || "Default Downloads/Vidyoza"}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={handleSelectFolder}
              className="flex-1 sm:flex-initial rounded-lg bg-[var(--surface-sunk)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] border border-[var(--line)] transition-all cursor-pointer"
            >
              Browse Folder
            </button>
            {settings.downloadDir && (
              <button
                type="button"
                onClick={() => openPath(settings.downloadDir)}
                className="rounded-lg bg-[var(--surface-sunk)] px-3 py-2 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] border border-[var(--line)] cursor-pointer"
              >
                Open
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 4. Vidyoza Engine Runtimes */}
      <div className="app-card rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-sm text-[var(--fg)] flex items-center gap-2">
              <Shield01Icon size={15} className="text-[var(--accent)]" />
              <span>Vidyoza Engine Core</span>
            </h3>
            <p className="text-xs text-[var(--muted)]">Core binary extractors and media converters</p>
          </div>

          <button
            type="button"
            onClick={handleUpdateBinary}
            disabled={updatingYtdlp}
            className="flex items-center gap-1.5 rounded-lg bg-[var(--surface-sunk)] px-3 py-1.5 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] border border-[var(--line)] transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshIcon size={13} className={updatingYtdlp ? "animate-spin" : ""} />
            <span>{updatingYtdlp ? "Checking..." : "Check Engine Updates"}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* yt-dlp */}
          <div className="rounded-lg bg-[var(--surface-sunk)] p-3 border border-[var(--line)] space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-[var(--fg)]">Extractor Core</span>
              <span
                className={`flex items-center gap-1 text-[11px] font-mono font-bold ${
                  binaryStatus?.ytdlp.available ? "text-emerald-500" : "text-rose-500"
                }`}
              >
                <CheckmarkCircle02Icon size={12} />
                <span>{binaryStatus?.ytdlp.available ? "Active" : "Not Found"}</span>
              </span>
            </div>
            <div className="text-[11px] font-mono text-[var(--muted)] truncate">
              {binaryStatus?.ytdlp.version ? `v${binaryStatus.ytdlp.version}` : "bundled"}
            </div>
          </div>

          {/* ffmpeg */}
          <div className="rounded-lg bg-[var(--surface-sunk)] p-3 border border-[var(--line)] space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-[var(--fg)]">Converter Core (FFmpeg)</span>
              <span
                className={`flex items-center gap-1 text-[11px] font-mono font-bold ${
                  binaryStatus?.ffmpeg.available ? "text-emerald-500" : "text-amber-500"
                }`}
              >
                <CheckmarkCircle02Icon size={12} />
                <span>{binaryStatus?.ffmpeg.available ? "Active" : "Optional"}</span>
              </span>
            </div>
            <div className="text-[11px] font-mono text-[var(--muted)] truncate">
              {binaryStatus?.ffmpeg.version ? `v${binaryStatus.ffmpeg.version}` : "bundled"}
            </div>
          </div>
        </div>
      </div>

      {/* 5. Queue Concurrency */}
      <div className="app-card rounded-xl p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-sm text-[var(--fg)] flex items-center gap-2">
              <FlashIcon size={15} className="text-[var(--accent)]" />
              <span>Queue Concurrency</span>
            </h3>
            <p className="text-xs text-[var(--muted)]">Number of parallel downloads running simultaneously</p>
          </div>
          <span className="font-mono font-bold text-xs text-[var(--accent)] px-2.5 py-0.5 rounded-md bg-[var(--accent-soft)]">
            {settings.maxConcurrent} Parallel {settings.maxConcurrent === 1 ? "Job" : "Jobs"}
          </span>
        </div>

        <div className="pt-1">
          <input
            type="range"
            min={1}
            max={8}
            step={1}
            value={settings.maxConcurrent}
            onChange={(e) => handleSettingChange("maxConcurrent", Number(e.target.value))}
            className="w-full accent-[var(--accent)] h-1.5 bg-[var(--surface-sunk)] rounded-lg cursor-pointer"
          />
          <div className="flex justify-between text-[10px] font-mono text-[var(--muted)] mt-1 px-1">
            <span>1 (Conservative)</span>
            <span>4 (Balanced)</span>
            <span>8 (High Performance)</span>
          </div>
        </div>
      </div>

      {/* 6. Cookie Authentication */}
      <div className="app-card rounded-xl p-4 space-y-2.5">
        <div>
          <h3 className="font-display font-bold text-sm text-[var(--fg)] flex items-center gap-2">
            <File01Icon size={15} className="text-[var(--accent)]" />
            <span>Cookie Jar (Restricted Media)</span>
          </h3>
          <p className="text-xs text-[var(--muted)]">
            Upload a Netscape cookies.txt file to unlock age-restricted or members-only videos
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2">
          <div className="flex-1 w-full rounded-lg bg-[var(--surface-sunk)] p-2 px-3 font-mono text-xs text-[var(--muted)] border border-[var(--line)] truncate">
            {settings.cookiesPath || "No custom cookie jar loaded"}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={handleSelectCookie}
              className="flex-1 sm:flex-initial rounded-lg bg-[var(--surface-sunk)] px-3.5 py-2 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] border border-[var(--line)] transition-all cursor-pointer"
            >
              Select File
            </button>
            {settings.cookiesPath && (
              <button
                type="button"
                onClick={handleClearCookie}
                className="rounded-lg bg-[var(--surface-sunk)] px-3 py-2 text-xs font-bold text-rose-500 hover:bg-rose-500/10 border border-rose-500/20 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 7. Desktop Integration Toggles */}
      <div className="app-card rounded-xl p-4 space-y-2.5">
        <h3 className="font-display font-bold text-sm text-[var(--fg)]">
          Desktop Integrations
        </h3>

        <div className="space-y-1.5">
          {/* Clipboard Watcher Toggle */}
          <label className="flex items-center justify-between p-2.5 rounded-lg bg-[var(--surface-sunk)] border border-[var(--line)] hover:border-[var(--line-strong)] cursor-pointer transition-colors">
            <div className="flex items-center gap-2.5">
              <ClipboardIcon size={16} className="text-[var(--accent)]" />
              <div>
                <div className="font-bold text-xs text-[var(--fg)]">Clipboard Auto-Detection</div>
                <div className="text-[11px] text-[var(--muted)]">Surfaces a 1-click download banner when a URL is copied</div>
              </div>
            </div>

            <input
              type="checkbox"
              checked={settings.autoCheckClipboard}
              onChange={(e) => handleSettingChange("autoCheckClipboard", e.target.checked)}
              className="size-3.5 accent-[var(--accent)] rounded cursor-pointer"
            />
          </label>

          {/* Notifications Toggle */}
          <label className="flex items-center justify-between p-2.5 rounded-lg bg-[var(--surface-sunk)] border border-[var(--line)] hover:border-[var(--line-strong)] cursor-pointer transition-colors">
            <div className="flex items-center gap-2.5">
              <Notification01Icon size={16} className="text-emerald-500" />
              <div>
                <div className="font-bold text-xs text-[var(--fg)]">OS Notifications</div>
                <div className="text-[11px] text-[var(--muted)]">Send system notifications on completion or errors</div>
              </div>
            </div>

            <input
              type="checkbox"
              checked={settings.enableNotifications}
              onChange={(e) => handleSettingChange("enableNotifications", e.target.checked)}
              className="size-3.5 accent-[var(--accent)] rounded cursor-pointer"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
