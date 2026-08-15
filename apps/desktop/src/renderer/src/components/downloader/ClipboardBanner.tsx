import { motion } from "motion/react";
import { ClipboardIcon, ArrowRight01Icon, Cancel01Icon } from "hugeicons-react";
import { PlatformIcon } from "@/components/ui/PlatformIcon";
import type { Platform } from "@vidyoza/shared";

interface ClipboardBannerProps {
  url: string;
  platform: Platform | null;
  onAccept: (url: string) => void;
  onDismiss: () => void;
}

export function ClipboardBanner({
  url,
  platform,
  onAccept,
  onDismiss,
}: ClipboardBannerProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -20, scale: 0.96 }}
      className="fixed top-14 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 rounded-xl bg-[var(--surface)] p-2.5 px-3.5 shadow-xl border border-[var(--accent)]/30 backdrop-blur-lg select-none"
    >
      <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
        {platform ? <PlatformIcon platform={platform} size={16} /> : <ClipboardIcon size={16} />}
      </div>

      <div className="min-w-0 max-w-[280px] sm:max-w-[380px]">
        <p className="text-xs font-bold text-[var(--fg)]">Link detected in clipboard</p>
        <p className="truncate font-mono text-[11px] text-[var(--muted)]">{url}</p>
      </div>

      <button
        type="button"
        onClick={() => onAccept(url)}
        className="flex items-center gap-1.5 rounded-lg btn-primary px-3 py-1.5 text-xs font-bold shadow-2xs transition-opacity cursor-pointer shrink-0"
      >
        <span>Convert</span>
        <ArrowRight01Icon size={13} />
      </button>

      <button
        type="button"
        onClick={onDismiss}
        className="flex size-6 items-center justify-center rounded-md text-[var(--muted)] hover:text-[var(--fg)] transition-colors cursor-pointer shrink-0"
      >
        <Cancel01Icon size={14} />
      </button>
    </motion.div>
  );
}
