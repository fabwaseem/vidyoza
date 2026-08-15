import { useState, useEffect } from "react";
import { Toaster, toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import type { ChannelTab, CollectionInfo, MediaInfo } from "@vidyoza/shared";
import { detectPlatform, detectUrlKind } from "@vidyoza/shared";

// Layout & UI
import { Titlebar } from "@/components/layout/Titlebar";
import { Sidebar, type SidebarTab } from "@/components/layout/Sidebar";
import { VidyozaLogo } from "@/components/ui/VidyozaLogo";

// Downloader
import { UrlForm } from "@/components/downloader/UrlForm";
import { DownloadWorkbench } from "@/components/downloader/DownloadWorkbench";
import { CollectionWorkbench } from "@/components/downloader/CollectionWorkbench";
import { WorkbenchSkeleton } from "@/components/downloader/WorkbenchSkeleton";
import { ClipboardBanner } from "@/components/downloader/ClipboardBanner";
import { SupportedPlatformsBar } from "@/components/downloader/SupportedPlatformsBar";

// Views & Modals
import { HistoryView } from "@/components/history/HistoryView";
import { SettingsView } from "@/components/settings/SettingsView";
import { HelpView } from "@/components/help/HelpView";
import { MediaPreviewModal } from "@/components/preview/MediaPreviewModal";

// API
import {
  fetchMediaInfo,
  fetchCollection,
  getSettings,
  getHistory,
  readClipboard,
} from "@/lib/api";
import { cn } from "@/lib/utils";
import type { AppSettings, HistoryRecord } from "../../main/store/storage";

export function App() {
  const [tab, setTab] = useState<SidebarTab>("home");
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [history, setHistory] = useState<HistoryRecord[]>([]);

  // Analysis states
  const [analyzing, setAnalyzing] = useState(false);
  const [currentUrl, setCurrentUrl] = useState("");
  const [mediaInfo, setMediaInfo] = useState<MediaInfo | null>(null);
  const [collectionInfo, setCollectionInfo] = useState<CollectionInfo | null>(null);

  // Clipboard & Preview
  const [clipboardLink, setClipboardLink] = useState<{ url: string; platform: any } | null>(null);
  const [previewPath, setPreviewPath] = useState<string | null>(null);

  const loadHistoryData = () => {
    getHistory().then(setHistory).catch(console.error);
  };

  // Load initial settings & history
  useEffect(() => {
    getSettings()
      .then((s) => {
        setSettings(s);
        if (s.theme === "light") setTheme("light");
      })
      .catch(console.error);

    loadHistoryData();
  }, []);

  // Update theme class on root
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
      root.classList.remove("light");
      root.setAttribute("data-theme", "dark");
    } else {
      root.classList.remove("dark");
      root.classList.add("light");
      root.setAttribute("data-theme", "light");
    }
  }, [theme]);

  // Window Focus Clipboard Checker
  useEffect(() => {
    if (!settings?.autoCheckClipboard) return;

    let lastClipboard = "";

    const checkClipboard = async () => {
      try {
        const text = await readClipboard();
        const trimmed = text?.trim();
        if (
          trimmed &&
          trimmed !== lastClipboard &&
          (trimmed.startsWith("http://") || trimmed.startsWith("https://"))
        ) {
          const detected = detectPlatform(trimmed);
          if (trimmed !== currentUrl) {
            lastClipboard = trimmed;
            setClipboardLink({ url: trimmed, platform: detected });
          }
        }
      } catch {
        // ignore
      }
    };

    window.addEventListener("focus", checkClipboard);
    return () => window.removeEventListener("focus", checkClipboard);
  }, [settings?.autoCheckClipboard, currentUrl]);

  const handleAnalyze = async (url: string) => {
    setAnalyzing(true);
    setCurrentUrl(url);
    setMediaInfo(null);
    setCollectionInfo(null);
    setClipboardLink(null);
    setTab("home");

    const kind = detectUrlKind(url);

    try {
      if (kind === "channel" || kind === "playlist") {
        const col = await fetchCollection({ url });
        setCollectionInfo(col);
        toast.success(`Loaded ${col.kind}: ${col.title}`);
      } else {
        const info = await fetchMediaInfo(url);
        setMediaInfo(info);
        toast.success(`Loaded: ${info.title}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(msg);
    } finally {
      setAnalyzing(false);
      loadHistoryData();
    }
  };

  const handleChannelTabChange = async (channelTab: ChannelTab) => {
    if (!currentUrl) return;
    setAnalyzing(true);
    try {
      const col = await fetchCollection({ url: currentUrl, tab: channelTab });
      setCollectionInfo(col);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(msg);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleReset = () => {
    setCurrentUrl("");
    setMediaInfo(null);
    setCollectionInfo(null);
    loadHistoryData();
  };

  const hasActiveMedia = analyzing || mediaInfo !== null || collectionInfo !== null;

  return (
    <div className="h-screen w-screen bg-[var(--bg)] text-[var(--fg)] font-sans flex overflow-hidden select-none">
      {/* 1. Left Sidebar Navigation */}
      <Sidebar
        activeTab={tab}
        onSelectTab={setTab}
        historyCount={history.length}
      />

      {/* 2. Right Main Layout Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[var(--bg)]">
        {/* Simplified Frameless Topbar */}
        <Titlebar />

        {/* Floating Clipboard Notification Banner */}
        <AnimatePresence>
          {clipboardLink && (
            <ClipboardBanner
              url={clipboardLink.url}
              platform={clipboardLink.platform}
              onAccept={(url) => handleAnalyze(url)}
              onDismiss={() => setClipboardLink(null)}
            />
          )}
        </AnimatePresence>

        {/* Scrollable Main Content Workspace with Persistent Tabs */}
        <main className="flex-1 overflow-y-auto p-5 sm:p-7 max-w-5xl w-full">
          {/* Main Home / Universal Downloader View (Persistent) */}
          <div className={cn("w-full", tab !== "home" && "hidden")}>
            <AnimatePresence mode="wait">
              {!hasActiveMedia ? (
                /* Idle Centered Landing State */
                <motion.div
                  key="idle-home"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col items-center justify-center min-h-[calc(100vh-7.5rem)] max-w-2xl mx-auto text-center space-y-6 px-4 py-6"
                >
                  {/* Brand Header */}
                  <div className="space-y-3 flex flex-col items-center">
                    <VidyozaLogo size="xl" glow={true} className="shadow-xl" />
                    <h1 className="font-display font-black text-3xl sm:text-4xl text-[var(--fg)] tracking-tight">
                      Welcome to Vidyoza
                    </h1>
                    <p className="text-xs sm:text-sm text-[var(--muted)] max-w-md leading-relaxed">
                      The best free and fast converter in mp3 and mp4 formats, compatible with YouTube,
                      Instagram, TikTok, X, Facebook, and 1,000+ sites.
                    </p>
                  </div>

                  {/* Centered Universal Input Bar */}
                  <div className="w-full max-w-xl">
                    <UrlForm
                      initialUrl={currentUrl}
                      onSubmit={handleAnalyze}
                      loading={analyzing}
                    />
                  </div>

                  {/* Supported Social Media Platforms Strip */}
                  <SupportedPlatformsBar />
                </motion.div>
              ) : (
                /* Active Loaded Media State */
                <motion.div
                  key="active-home"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-5 max-w-4xl mx-auto"
                >
                  {/* Header & Quick Re-input Form */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 pb-3 border-b border-[var(--line)]">
                    <div>
                      <h2 className="font-display font-bold text-lg text-[var(--fg)]">
                        Vidyoza Downloader
                      </h2>
                      <p className="text-xs text-[var(--muted)]">Universal Stream Extractor & Converter</p>
                    </div>

                    <div className="w-full sm:w-80">
                      <UrlForm
                        initialUrl={currentUrl}
                        onSubmit={handleAnalyze}
                        loading={analyzing}
                        compact
                      />
                    </div>
                  </div>

                  {/* Loading Skeleton */}
                  {analyzing && <WorkbenchSkeleton />}

                  {/* Analyzed Media Card */}
                  {mediaInfo && !analyzing && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25 }}
                    >
                      <DownloadWorkbench
                        media={mediaInfo}
                        onReset={handleReset}
                        onPreview={(file) => setPreviewPath(file)}
                      />
                    </motion.div>
                  )}

                  {/* Analyzed Collection Workbench */}
                  {collectionInfo && !analyzing && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25 }}
                    >
                      <CollectionWorkbench
                        collection={collectionInfo}
                        onTabChange={handleChannelTabChange}
                        onReset={handleReset}
                      />
                    </motion.div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Library / History Tab (Persistent) */}
          <div className={cn("w-full", tab !== "history" && "hidden")}>
            <HistoryView isActive={tab === "history"} onPreview={(file) => setPreviewPath(file)} />
          </div>

          {/* Settings Tab (Persistent) */}
          <div className={cn("w-full", tab !== "settings" && "hidden")}>
            <SettingsView onThemeChange={(t) => setTheme(t)} />
          </div>

          {/* Help & Support Tab (Persistent) */}
          <div className={cn("w-full", tab !== "help" && "hidden")}>
            <HelpView />
          </div>
        </main>
      </div>

      {/* In-App Cinema Video/Audio Player Modal */}
      <MediaPreviewModal filePath={previewPath} onClose={() => setPreviewPath(null)} />

      {/* Global Toast Notifications */}
      <Toaster
        position="bottom-right"
        theme={theme}
        toastOptions={{
          className: "font-sans text-xs rounded-lg shadow-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--fg)]",
        }}
      />
    </div>
  );
}
