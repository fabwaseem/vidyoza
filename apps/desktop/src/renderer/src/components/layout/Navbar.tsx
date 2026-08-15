import {
  DownloadSimple,
  ClockCounterClockwise,
  GearSix,
  Moon,
  Sun,
  FolderOpen,
} from "@phosphor-icons/react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export type NavTab = "downloader" | "history" | "settings";

interface NavbarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  downloadDir?: string;
  onOpenFolder?: () => void;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  historyCount?: number;
}

export function Navbar({
  currentTab,
  onSelectTab,
  downloadDir,
  onOpenFolder,
  theme,
  onToggleTheme,
  historyCount = 0,
}: NavbarProps) {
  const tabs: Array<{ id: NavTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: "downloader", label: "Downloader", icon: <DownloadSimple size={18} /> },
    {
      id: "history",
      label: "Downloads",
      icon: <ClockCounterClockwise size={18} />,
      badge: historyCount > 0 ? historyCount : undefined,
    },
    { id: "settings", label: "Settings", icon: <GearSix size={18} /> },
  ];

  return (
    <nav className="flex items-center justify-between border-b border-line bg-surface/40 px-6 py-2.5 backdrop-blur-sm select-none">
      {/* Tabs */}
      <div className="flex items-center gap-1.5">
        {tabs.map((tab) => {
          const active = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={cn(
                "relative flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors cursor-pointer",
                active ? "text-accent-fg" : "text-muted hover:text-fg hover:bg-surface-sunk",
              )}
            >
              {active && (
                <motion.div
                  layoutId="active-nav-pill"
                  transition={{ type: "spring", stiffness: 450, damping: 35 }}
                  className="absolute inset-0 rounded-full bg-accent shadow-sm"
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                {tab.icon}
                {tab.label}
                {tab.badge !== undefined && (
                  <span
                    className={cn(
                      "flex size-4 items-center justify-center rounded-full text-[10px] font-bold",
                      active ? "bg-accent-fg/20 text-accent-fg" : "bg-line text-muted",
                    )}
                  >
                    {tab.badge}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Right: Folder quick action & Theme toggle */}
      <div className="flex items-center gap-2">
        {downloadDir && (
          <button
            type="button"
            onClick={onOpenFolder}
            title={`Open folder: ${downloadDir}`}
            className="flex items-center gap-1.5 rounded-full bg-surface-sunk px-3 py-1.5 text-xs font-medium text-muted hover:text-fg hover:bg-line/40 transition-colors border border-line cursor-pointer"
          >
            <FolderOpen size={16} />
            <span className="max-w-[160px] truncate font-mono text-[11px]">
              {downloadDir.split(/[\\/]/).pop() || "Downloads"}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleTheme}
          title={`Switch to ${theme === "dark" ? "Light" : "Dark"} mode`}
          className="flex size-9 items-center justify-center rounded-full bg-surface-sunk text-muted hover:text-fg hover:bg-line/40 transition-colors border border-line cursor-pointer"
        >
          {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
        </button>
      </div>
    </nav>
  );
}
