import {
  Home01Icon,
  Folder01Icon,
  Settings01Icon,
  HelpCircleIcon,
} from "hugeicons-react";
import { cn } from "@/lib/utils";

import { VidyozaLogo } from "@/components/ui/VidyozaLogo";

export type SidebarTab = "home" | "history" | "settings" | "help";

interface SidebarProps {
  activeTab: SidebarTab;
  onSelectTab: (tab: SidebarTab) => void;
  historyCount?: number;
}

export function Sidebar({ activeTab, onSelectTab, historyCount = 0 }: SidebarProps) {
  const downloadNavItems: Array<{ id: SidebarTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: "home", label: "Home", icon: <Home01Icon size={18} /> },
  ];

  const systemNavItems: Array<{ id: SidebarTab; label: string; icon: React.ReactNode; badge?: number }> = [
    {
      id: "history",
      label: "Library",
      icon: <Folder01Icon size={18} />,
      badge: historyCount > 0 ? historyCount : undefined,
    },
    { id: "settings", label: "Settings", icon: <Settings01Icon size={18} /> },
    { id: "help", label: "Help and Support", icon: <HelpCircleIcon size={18} /> },
  ];

  return (
    <aside className="w-56 shrink-0 bg-[var(--bg-sidebar)] border-r border-[var(--line)] flex flex-col justify-between p-3.5 select-none z-20">
      <div className="space-y-5">
        {/* Top Brand Emblem */}
        <div
          onClick={() => onSelectTab("home")}
          className="flex items-center gap-2.5 px-2 py-1 cursor-pointer group"
        >
          <VidyozaLogo size="sm" className="group-hover:scale-105 transition-transform" />
          <span className="font-display font-black text-lg text-[var(--fg)] tracking-tight">
            vidyoza
          </span>
        </div>

        {/* Section: Download */}
        <div className="space-y-0.5">
          <div className="px-2.5 pb-1 text-[11px] font-bold text-[var(--muted)] uppercase tracking-wider">
            Download
          </div>
          {downloadNavItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={cn(
                  "w-full flex items-center justify-between rounded-lg px-3 py-2 text-xs font-bold transition-all cursor-pointer",
                  active
                    ? "bg-[var(--accent)] text-white shadow-xs"
                    : "text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)]",
                )}
              >
                <div className="flex items-center gap-2.5">
                  <span className={active ? "text-white" : "text-[var(--muted)]"}>{item.icon}</span>
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span
                    className={cn(
                      "flex size-4 items-center justify-center rounded-md text-[9px] font-mono font-bold",
                      active ? "bg-white/25 text-white" : "bg-[var(--line-strong)] text-[var(--fg)]",
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Section: System */}
        <div className="space-y-0.5">
          <div className="px-2.5 pb-1 text-[11px] font-bold text-[var(--muted)] uppercase tracking-wider">
            System
          </div>
          {systemNavItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={cn(
                  "w-full flex items-center justify-between rounded-lg px-3 py-2 text-xs font-bold transition-all cursor-pointer",
                  active
                    ? "bg-[var(--accent)] text-white shadow-xs"
                    : "text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--surface-hover)]",
                )}
              >
                <div className="flex items-center gap-2.5">
                  <span className={active ? "text-white" : "text-[var(--muted)]"}>{item.icon}</span>
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span
                    className={cn(
                      "flex size-4 items-center justify-center rounded-md text-[9px] font-mono font-bold",
                      active ? "bg-white/25 text-white" : "bg-[var(--line-strong)] text-[var(--fg)]",
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer Version Tag */}
      <div className="px-2.5 py-2 text-[10px] font-mono text-[var(--muted)] border-t border-[var(--line)]">
        Vidyoza Studio v2.0
      </div>
    </aside>
  );
}
