import { PLATFORMS, PLATFORM_META } from "@vidyoza/shared";
import { PlatformIcon } from "@/components/ui/PlatformIcon";

interface MediaRailProps {
  onSelectExample?: (url: string) => void;
}

export function MediaRail({ onSelectExample }: MediaRailProps) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      {PLATFORMS.map((platform) => {
        const meta = PLATFORM_META[platform];
        return (
          <button
            key={platform}
            type="button"
            onClick={() => onSelectExample?.(meta.example)}
            className="group flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-xs font-medium text-muted hover:text-fg hover:border-line-strong hover:bg-surface-sunk transition-all duration-200 border border-line shadow-sm cursor-pointer"
          >
            <PlatformIcon platform={platform} size={16} />
            <span>{meta.name}</span>
          </button>
        );
      })}
    </div>
  );
}
